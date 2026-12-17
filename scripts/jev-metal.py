#!/usr/bin/env python3
"""jevos on the GPU: the jevos-v5 GGUF through llama.cpp (Metal), answering in jev serve's format.

  jev-metal.py [--host 127.0.0.1] [--port 8017] [--model FILE] [--q8 FILE] [--parallel 8] [--gpu-layers -1]

Same request and answer as jev serve: POST /v1/systemone, GET /health. The prompts are built as jev
builds them (src/server.cpp, src/prompt.hpp, src/wire.cpp of github.com/feder-cr/jev), and P(yes) is
read from the logits of the tokens "1" and "0" after "Answer:", as jev reads them.
"""
import argparse, ctypes, json, math, os, sys, threading, time, hashlib
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from ll import *  # ctypes bindings for libllama

TOK0, TOK1 = 37, 38  # "0" and "1"
CHOICE_PHRASING = "Among the candidates, is it this one?"
SCORE_PHRASING = "Is the answer at the following level or higher?"

def render_state(state):
    if isinstance(state, str) and "</evidence>" not in state.lower():
        body = state.strip()
    else:
        body = json.dumps(state, ensure_ascii=False, indent=1)
    return "<evidence>\n" + body + "\n</evidence>"

def text_of(v):
    if isinstance(v, str):
        return v.strip()
    return json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))

def blank(v):
    return v is None or (isinstance(v, str) and v == "")

def binary_prompt(state_text, instruction):
    return "<s>" + state_text + "\n\nQuestion: " + instruction + "\nAnswer:"

def choice_instructions(instructions, options, i):
    return instructions + "\nCandidates:" + "".join("\n- " + o for o in options) + "\n" + CHOICE_PHRASING + "\nCandidate: " + options[i]

def score_instructions(instructions, levels, k):
    return instructions + "\nScale from lowest to highest: " + " < ".join(levels) + "\n" + SCORE_PHRASING + "\nLevel: " + levels[k]

def plan(body):
    """Returns (state_text, questions, prompts) where prompts are (question index, instruction)."""
    state = body.get("state")
    qs = body.get("questions")
    if state is None or not isinstance(qs, dict):
        raise ValueError("state and questions are needed")
    out = []
    prompts = []
    for k, (qid, q) in enumerate(qs.items()):
        t = q.get("type")
        ins = text_of(q["instructions"]) if q.get("instructions") else ""
        crit = q.get("criteria")
        n = {"id": qid, "type": t}
        if t == "noul":
            n["ins"] = ins or "Is this true?"
            prompts.append((k, n["ins"]))
        elif t == "choice":
            n["ins"] = ins or "Which option fits the evidence best?"
            n["options"] = list(crit.keys())
            desc = [key if blank(d) else key + ": " + text_of(d) for key, d in crit.items()]
            for i in range(len(desc)):
                prompts.append((k, choice_instructions(n["ins"], desc, i)))
        elif t == "score":
            n["ins"] = ins or "Which level fits the evidence best?"
            n["levels"] = [text_of(x) for x in crit]
            n["legend"] = [json.dumps(x, ensure_ascii=False) for x in crit]
            for i in range(1, len(n["levels"])):
                prompts.append((k, score_instructions(n["ins"], n["levels"], i)))
        else:
            raise ValueError("unknown question type")
        out.append(n)
    return render_state(state), out, prompts

def choose(ps):
    n = len(ps)
    s = sum(ps)
    p = [x / s if s > 0 else 1.0 / n for x in ps]
    best = 0
    for i in range(1, n):
        if p[i] > p[best]:
            best = i
    u = 1.0 / n
    return best, p, min(1.0, max(0.0, (p[best] - u) / (1.0 - u)))

def rate(ps, n):
    ge = []  # pool adjacent violators, non-increasing
    pools = []
    for v in ps:
        pools.append([v, 1])
        while len(pools) > 1 and pools[-2][0] * pools[-1][1] < pools[-1][0] * pools[-2][1]:
            last = pools.pop()
            pools[-1][0] = (pools[-1][0] * pools[-1][1] + last[0] * last[1]) / (pools[-1][1] + last[1])
            pools[-1][1] += last[1]
    for v, c in pools:
        ge += [min(1.0, max(0.0, v))] * c
    t = n - 1
    p = [max(0.0, (1.0 if i == 0 else ge[i - 1]) - (0.0 if i == t else ge[i])) for i in range(n)]
    score = sum(i * p[i] for i in range(n))
    mode = max(range(n), key=lambda i: p[i])
    spread = sum(abs(i - mode) * p[i] for i in range(n))
    uniform = sum(abs(i - t / 2.0) for i in range(n)) / n
    conf = min(1.0, max(0.0, 1.0 - spread / uniform)) if uniform > 0 else 1.0
    return score, p, conf

class Engine:
    def __init__(self, path, parallel, gpu_layers, ctx_per_seq=4096):
        lib.llama_backend_init()
        mp = lib.llama_model_default_params()
        mp.n_gpu_layers = gpu_layers
        self.model = lib.llama_model_load_from_file(path.encode(), mp)
        if not self.model:
            raise RuntimeError("cannot load " + path)
        self.vocab = lib.llama_model_get_vocab(self.model)
        cp = lib.llama_context_default_params()
        self.parallel = parallel
        cp.n_seq_max = parallel
        cp.n_ctx = ctx_per_seq * parallel
        cp.n_batch = max(2048, 512 * parallel)
        cp.n_ubatch = 1024
        cp.kv_unified = False
        nth = int(os.environ.get("JEV_METAL_THREADS", "6"))
        cp.n_threads = nth
        cp.n_threads_batch = nth
        self.ctx = lib.llama_init_from_model(self.model, cp)
        if not self.ctx:
            raise RuntimeError("cannot start the context")
        self.batch = lib.llama_batch_init(cp.n_batch, 0, 1)
        self.lock = threading.Lock()
        self.n_vocab = lib.llama_vocab_n_tokens(self.vocab)

    def tok(self, s):
        b = s.encode("utf-8")
        n = -lib.llama_tokenize(self.vocab, b, len(b), None, 0, False, True)
        arr = (ctypes.c_int32 * n)()
        n = lib.llama_tokenize(self.vocab, b, len(b), arr, n, False, True)
        return list(arr[:n])

    def p_yes(self, token_lists):
        """P(yes) for each prompt, a few sequences at a time."""
        res = [0.0] * len(token_lists)
        with self.lock:
            i = 0
            while i < len(token_lists):
                group = []
                total = 0
                while i < len(token_lists) and len(group) < self.parallel and (not group or total + len(token_lists[i]) <= self.batch_cap()):
                    group.append(i)
                    total += len(token_lists[i])
                    i += 1
                b = self.batch
                at = 0
                last = []
                for s, gi in enumerate(group):
                    t = token_lists[gi]
                    for j, x in enumerate(t):
                        b.token[at] = x
                        b.pos[at] = j
                        b.n_seq_id[at] = 1
                        b.seq_id[at][0] = s
                        b.logits[at] = 1 if j == len(t) - 1 else 0
                        if j == len(t) - 1:
                            last.append(at)
                        at += 1
                b.n_tokens = at
                lib.llama_memory_clear(lib.llama_get_memory(self.ctx), True)
                rc = lib.llama_decode(self.ctx, b)
                if rc != 0:
                    raise RuntimeError("decode failed: %d" % rc)
                for s, gi in enumerate(group):
                    lg = lib.llama_get_logits_ith(self.ctx, last[s])
                    res[gi] = 1.0 / (1.0 + math.exp(-(lg[TOK1] - lg[TOK0])))
        return res

    def batch_cap(self):
        return self.batch_n

    def answer(self, body):
        state_text, qs, prompts = plan(body)
        toks = [self.tok(binary_prompt(state_text, ins)) for _, ins in prompts]
        ps = self.p_yes(toks) if toks else []
        answers = {}
        by_q = {}
        for (k, _), p in zip(prompts, ps):
            by_q.setdefault(k, []).append(p)
        for k, n in enumerate(qs):
            got = by_q.get(k, [])
            if n["type"] == "noul":
                answers[n["id"]] = {"type": "noul", "noul": got[0]}
            elif n["type"] == "choice":
                best, p, conf = choose(got)
                answers[n["id"]] = {"type": "choice", "choice": n["options"][best], "probabilities": {o: p[i] for i, o in enumerate(n["options"])}, "confidence": conf}
            else:
                score, p, conf = rate(got, len(n["levels"]))
                answers[n["id"]] = {"type": "score", "score": score, "legend": {str(i): n["legend"][i] for i in range(len(p))}, "probabilities": {str(i): p[i] for i in range(len(p))}, "confidence": conf}
        return {"model": "jevos-v5", "answers": answers, "usage": {"input_tokens": sum(len(t) for t in toks), "output_tokens": 0}}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8017)
    ap.add_argument("--model", required=True)
    ap.add_argument("--parallel", type=int, default=8)
    ap.add_argument("--gpu-layers", type=int, default=-1)
    a = ap.parse_args()
    t0 = time.time()
    eng = Engine(a.model, a.parallel, a.gpu_layers)
    eng.batch_n = eng.batch.n_tokens if eng.batch.n_tokens else 0
    # capacity of the batch buffer
    cp_batch = max(2048, 512 * a.parallel)
    eng.batch_n = cp_batch
    eng.p_yes([eng.tok("<s>hello")])
    print("jev-metal: ready in %.1f s, %d sequences at a time, %s" % (time.time() - t0, a.parallel, a.model), flush=True)

    class H(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        def log_message(self, *args):
            pass
        def send(self, code, obj):
            data = json.dumps(obj, ensure_ascii=False).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        def do_GET(self):
            if self.path == "/health":
                self.send(200, {"status": "ready", "model": "jevos-v5", "engine": {"runtime": "llama.cpp", "device": "metal" if a.gpu_layers != 0 else "cpu", "model": os.path.basename(a.model), "parallel": a.parallel}})
            else:
                self.send(404, {"error": "not found"})
        def do_POST(self):
            if self.path.rstrip("/") != "/v1/systemone":
                return self.send(404, {"error": "not found"})
            try:
                n = int(self.headers.get("Content-Length", "0"))
                body = json.loads(self.rfile.read(n))
                self.send(200, eng.answer(body))
            except Exception as e:
                self.send(400, {"error": str(e)})
    ThreadingHTTPServer.allow_reuse_address = True
    srv = ThreadingHTTPServer((a.host, a.port), H)
    srv.daemon_threads = True
    print("jev-metal: listening on http://%s:%d" % (a.host, a.port), flush=True)
    srv.serve_forever()

if __name__ == "__main__":
    main()
