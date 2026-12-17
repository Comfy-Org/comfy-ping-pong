/**
 * The decision model, asked in TypeSafe Jev's request format:
 *
 *   POST {JEV_URL}/v1/systemone
 *   { "model": "jev-latest",
 *     "state": { … the text being asked about … },
 *     "questions": { "<name>": { "type": "noul" | "choice" | "score", "instructions": "…", "criteria": … } } }
 *
 *   → { "model": "…", "answers": { "<name>": { "type": "noul", "noul": 0.97 }
 *                                           | { "type": "choice", "choice": "…", "probabilities": { … }, "confidence": 0.89 }
 *                                           | { "type": "score", "score": 1.2, "probabilities": { … }, "confidence": 0.4 } },
 *       "usage": { … } }
 *
 * A `noul` is a yes/no question: its answer is P(yes). Where it is asked of is config.mjs's JEV_URL
 * and nowhere else, so jevos on this laptop and hosted Jev are the same code.
 */
import { JEV } from './config.mjs';

export class JevError extends Error {}

const unit = (p) => (Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : NaN);

/** An answer, as the rest of the service reads it. A yes/no answer's confidence is how far it is from a coin. */
function read(question, a) {
  if (!a || a.type !== question.type) throw new JevError(`the model's answer isn't a ${question.type}`);
  if (question.type === 'noul') {
    const p = unit(a.noul);
    if (Number.isNaN(p)) throw new JevError('a yes/no answer with no probability');
    return { type: 'noul', p, confidence: Math.abs(p - 0.5) * 2 };
  }
  const probabilities = a.probabilities && typeof a.probabilities === 'object' ? a.probabilities : {};
  const confidence = unit(a.confidence);
  if (question.type === 'choice') {
    if (typeof a.choice !== 'string' || !(a.choice in question.criteria)) throw new JevError('a choice that was not one of the options');
    return { type: 'choice', choice: a.choice, p: unit(probabilities[a.choice]) || 0, probabilities, confidence: Number.isNaN(confidence) ? 0 : confidence };
  }
  return { type: 'score', score: Number(a.score), probabilities, confidence: Number.isNaN(confidence) ? 0 : confidence };
}

/**
 * Asks `questions` about `state` (a string, or an object of named texts). Resolves
 * { model, answers: { name: answer }, usage }; rejects with a JevError if the model can't be
 * reached, is slow, or answers something else.
 */
export async function decide(state, questions, jev = JEV) {
  let res;
  try {
    res = await fetch(`${String(jev.url).replace(/\/+$/, '')}/v1/systemone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(jev.key ? { Authorization: `Bearer ${jev.key}` } : {}) },
      body: JSON.stringify({ model: jev.model, state, questions }),
      signal: AbortSignal.timeout(jev.timeout ?? 10000),
    });
  } catch (e) {
    throw new JevError(`the decision model isn't answering at ${jev.url} (${e?.name === 'TimeoutError' ? 'too slow' : (e?.cause?.code ?? e?.message)})`);
  }
  if (!res.ok) throw new JevError(`the decision model said ${res.status}`);
  const body = await res.json().catch(() => null);
  if (!body?.answers) throw new JevError("the decision model's answer couldn't be read");
  const answers = {};
  for (const [name, q] of Object.entries(questions)) answers[name] = read(q, body.answers[name]);
  return { model: String(body.model ?? ''), answers, usage: body.usage ?? null };
}

/** Is it there? { ok, model }. (jev serve: GET /health. A server without that page is taken to be there if it answers at all.) */
export async function health(jev = JEV) {
  try {
    const res = await fetch(`${String(jev.url).replace(/\/+$/, '')}/health`, { signal: AbortSignal.timeout(3000) });
    const body = res.ok ? await res.json().catch(() => null) : null;
    return { ok: res.ok ? body?.status === undefined || body.status === 'ready' : res.status === 404, model: String(body?.model ?? '') };
  } catch {
    return { ok: false, model: '' };
  }
}
