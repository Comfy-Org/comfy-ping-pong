import ctypes, os
L = os.environ.get('LLAMA_LIB_DIR') or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'var', 'jev', 'llama', 'latest', 'llama-b13417')
for d in ['libggml-base.dylib','libggml-cpu.dylib','libggml-blas.dylib','libggml-metal.dylib','libggml.dylib']:
    ctypes.CDLL(os.path.join(L, d), mode=ctypes.RTLD_GLOBAL)
lib = ctypes.CDLL(os.path.join(L, 'libllama.dylib'), mode=ctypes.RTLD_GLOBAL)
VP = ctypes.c_void_p
class ModelParams(ctypes.Structure):
    _fields_ = [('devices', VP), ('tensor_buft_overrides', VP),
        ('n_gpu_layers', ctypes.c_int32), ('split_mode', ctypes.c_int), ('load_mode', ctypes.c_int), ('lazy_mode', ctypes.c_int),
        ('main_gpu', ctypes.c_int32), ('tensor_split', VP), ('progress_callback', VP), ('progress_callback_user_data', VP),
        ('kv_overrides', VP),
        ('vocab_only', ctypes.c_bool), ('check_tensors', ctypes.c_bool), ('use_extra_bufts', ctypes.c_bool), ('no_host', ctypes.c_bool),
        ('no_alloc', ctypes.c_bool), ('load_mtp', ctypes.c_bool)]
class CtxParams(ctypes.Structure):
    _fields_ = [('n_ctx', ctypes.c_uint32), ('n_batch', ctypes.c_uint32), ('n_ubatch', ctypes.c_uint32), ('n_seq_max', ctypes.c_uint32),
        ('n_rs_seq', ctypes.c_uint32), ('n_outputs_max', ctypes.c_uint32), ('n_outputs_max_per_seq', ctypes.c_uint32),
        ('n_threads', ctypes.c_int32), ('n_threads_batch', ctypes.c_int32),
        ('ctx_type', ctypes.c_int), ('rope_scaling_type', ctypes.c_int), ('pooling_type', ctypes.c_int), ('attention_type', ctypes.c_int), ('flash_attn_type', ctypes.c_int),
        ('rope_freq_base', ctypes.c_float), ('rope_freq_scale', ctypes.c_float), ('yarn_ext_factor', ctypes.c_float), ('yarn_attn_factor', ctypes.c_float),
        ('yarn_beta_fast', ctypes.c_float), ('yarn_beta_slow', ctypes.c_float), ('yarn_orig_ctx', ctypes.c_uint32),
        ('cb_eval', VP), ('cb_eval_user_data', VP), ('type_k', ctypes.c_int), ('type_v', ctypes.c_int),
        ('moe_cache_size', ctypes.c_size_t), ('moe_cache_cpu_share', ctypes.c_float),
        ('abort_callback', VP), ('abort_callback_data', VP),
        ('embeddings', ctypes.c_bool), ('offload_kqv', ctypes.c_bool), ('no_perf', ctypes.c_bool), ('op_offload', ctypes.c_bool),
        ('swa_full', ctypes.c_bool), ('kv_unified', ctypes.c_bool),
        ('samplers', VP), ('n_samplers', ctypes.c_size_t), ('ctx_other', VP)]
class Batch(ctypes.Structure):
    _fields_ = [('n_tokens', ctypes.c_int32), ('token', ctypes.POINTER(ctypes.c_int32)), ('embd', VP), ('pos', ctypes.POINTER(ctypes.c_int32)),
        ('n_seq_id', ctypes.POINTER(ctypes.c_int32)), ('seq_id', ctypes.POINTER(ctypes.POINTER(ctypes.c_int32))), ('logits', ctypes.POINTER(ctypes.c_int8))]
lib.llama_backend_init.restype = None
lib.llama_model_default_params.restype = ModelParams
lib.llama_context_default_params.restype = CtxParams
lib.llama_model_load_from_file.restype = VP
lib.llama_model_load_from_file.argtypes = [ctypes.c_char_p, ModelParams]
lib.llama_model_get_vocab.restype = VP
lib.llama_model_get_vocab.argtypes = [VP]
lib.llama_init_from_model.restype = VP
lib.llama_init_from_model.argtypes = [VP, CtxParams]
lib.llama_batch_init.restype = Batch
lib.llama_batch_init.argtypes = [ctypes.c_int32, ctypes.c_int32, ctypes.c_int32]
lib.llama_decode.restype = ctypes.c_int32
lib.llama_decode.argtypes = [VP, Batch]
lib.llama_get_logits_ith.restype = ctypes.POINTER(ctypes.c_float)
lib.llama_get_logits_ith.argtypes = [VP, ctypes.c_int32]
lib.llama_tokenize.restype = ctypes.c_int32
lib.llama_tokenize.argtypes = [VP, ctypes.c_char_p, ctypes.c_int32, ctypes.POINTER(ctypes.c_int32), ctypes.c_int32, ctypes.c_bool, ctypes.c_bool]
lib.llama_get_memory.restype = VP
lib.llama_get_memory.argtypes = [VP]
lib.llama_memory_clear.restype = None
lib.llama_memory_clear.argtypes = [VP, ctypes.c_bool]
lib.llama_vocab_n_tokens.restype = ctypes.c_int32
lib.llama_vocab_n_tokens.argtypes = [VP]
