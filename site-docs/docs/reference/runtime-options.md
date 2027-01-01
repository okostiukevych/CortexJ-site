# Runtime options

Runtime-specific options travel on the execution request and reach only the
runtime they name — no global flag surface, no cross-runtime leakage.

## Passing options

```java
RuntimeOptions options = RuntimeOptions.forRuntime("llamacpp")
        .put("gpuLayers", 0)
        .build();
ExecutionRequest request = ExecutionRequest.builder(ModelReference.ofFile("./model.gguf"))
        .runtimeOptions(options)
        .build();

try (ModelHandle model = platform.models().load(request)) {
    // the planner passes {"llamacpp": {"gpuLayers": 0}} to that runtime only
}
```

Use the provider ID shown by `runtimes`. Each provider interprets its own options.

## llamacpp

| Option | Type | Meaning |
|---|---|---|
| `gpuLayers` | int | `0` selects CPU. A positive layer count requires a detected accelerator and conflicts with a CPU-only request. |

Notes:

- The option is part of the shared-endpoint cache key — a CPU server and a GPU
    server are never mixed.
- Omitted means `auto` (llama-server decides).
- The binary is discovered via `CORTEXJ_LLAMACPP_SERVER`, `cortexj.llamacpp.server`
    or standard install paths (see [runtimes](../concepts/runtimes.md#llamacpp)).

## openai-remote

| Option | Type | Meaning |
|---|---|---|
| `model` | String | override the served model id (defaults to the artifact's `remoteModel` metadata, then the descriptor's canonical id) |
| `enableRerank` | boolean | enables `/v1/rerank` calls for reranking tasks (rejected with a remediation hint when a rerank request arrives without it) |

Credentials never travel as options: `CORTEXJ_REMOTE_API_KEY` /
`.remoteApiKey(...)` are delivered sealed — only the built-in remote runtime
sees them.

## onnx / djl

No user-facing options today — the providers derive everything (auxiliary
inputs, tokenizer) from the model directory. Embedding request caps are
platform-level, not runtime options: see
[capabilities](../concepts/capabilities.md#embeddings).

## Additional providers in 1.0.4

| Provider | Options |
|---|---|
| `ollama` | `model` overrides the served name, `numCtx` sets the context size and `keepAlive` controls how long the model stays loaded. |
| `triton` | `model` selects the served model. `inputName` defaults to `text_input`. |
| `mlx`, `openvino` | `model` overrides the model name. |
| `executorch` | `tokenizerPath` points to the tokenizer for the selected `.pte` model. |

See [runtime setup](../concepts/runtimes.md) for ONNX GenAI bindings,
LiteRT and ExecuTorch runners, and HTTP endpoint configuration.

## Related pages

- [The execution planner](../concepts/planner.md) — how options flow into the plan.
- [Error codes](error-codes.md) — the typed refusals above.
