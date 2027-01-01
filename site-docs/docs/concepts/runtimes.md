# Runtimes

CortexJ 1.0.4 discovers runtimes through `ServiceLoader`. The five Java starters
each include ten providers. The CLI also includes DJL, bringing its total to
eleven. The isolated worker and Java 25+ JInfer provider are optional.
You can also [implement a provider](../providers.md#runtime-provider-spi).

```sh
java -jar cortexj-cli-1.0.4.jar runtimes
java -jar cortexj-cli-1.0.4.jar doctor
```

`runtimes` lists the providers on the classpath. `doctor` probes their
prerequisites. The planner checks the artifact, requested task, device and
execution policy before choosing a provider.

## Built-in runtimes at a glance

| Runtime | Formats | Devices | Tasks | Streaming |
|---|---|---|---|---|
| `onnx` | ONNX | CPU | EMBEDDING, CLASSIFICATION | no |
| `llamacpp` | GGUF | CPU / GPU | TEXT_GENERATION, EMBEDDING | yes (SSE) |
| `openai-remote` | REMOTE | REMOTE | TEXT_GENERATION, EMBEDDING, RERANKING | yes (SSE) |
| `djl` | ONNX | CPU | EMBEDDING | no |
| `isolated` | wraps another runtime | same as wrapped | same as wrapped | same as wrapped |
| `jinfer` | JInfer model container (GGUF loading) | CPU | TEXT_GENERATION, EMBEDDING, RERANKING | yes |
| `ollama` | REMOTE | REMOTE | TEXT_GENERATION, EMBEDDING | yes (NDJSON) |
| `triton` | REMOTE (KServe V2 / Open Inference Protocol v2) | REMOTE | TEXT_GENERATION, EMBEDDING, CLASSIFICATION | yes (SSE) |
| `mlx` | SAFETENSORS, RUNTIME_NATIVE | GPU / CPU (Apple Silicon) | TEXT_GENERATION | yes (SSE) |
| `openvino` | OPENVINO_IR, REMOTE | REMOTE | TEXT_GENERATION, EMBEDDING | yes (SSE) |
| `onnx-genai` | ONNX | CPU / GPU / NPU | TEXT_GENERATION | yes |
| `litert` | LITERT (`.litertlm`, `.tflite`, `.task`) | CPU / GPU / NPU | TEXT_GENERATION | yes |
| `executorch` | EXECUTORCH (`.pte`) | CPU / GPU / NPU | TEXT_GENERATION | yes |

The device column lists descriptor capabilities. The default LiteRT-LM runner
uses CPU. For HTTP providers the server determines the execution device.
The builder allows remote runtimes by default. This includes Ollama, Triton, OVMS
and OpenAI-compatible endpoints, even on localhost. Use `.allowRemoteRuntime(false)`
to exclude them while allowing model downloads. Offline mode also excludes them.
Models must already be available on the server.

## ONNX Runtime

The `onnx` provider executes ONNX embedding models locally through the bundled ONNX
Runtime (CPU execution provider) with a real Hugging Face tokenizer.

The planner picks it only when the resolved model offers an ONNX artifact and the
task is embedding or classification. GGUF-only models are rejected with `FORMAT_UNSUPPORTED` reasons.

```java
try (ModelHandle model = platform.models().load(
        ModelReference.of("sentence-transformers/all-MiniLM-L6-v2"))) {
    EmbeddingCapability embedder = model.capability(EmbeddingCapability.class);
    EmbeddingResponse response = embedder.embed(
            EmbeddingRequest.texts(java.util.Arrays.asList("hello", "world")));
    float[] vector = response.vectors().get(0);
}
```

The shared `HfTokenizer` reads `tokenizer.json` next to the model and supports
WordPiece (BERT-style, with CLS/SEP wrapping), byte-level BPE (GPT-style), Unigram, and
a whitespace fallback when `tokenizer.json` is missing or unreadable.

The platform **auto-stages** the resolved `tokenizer.json` next to the cached
weight on every load (self-healing after eviction). A sidecar that declares a
checksum is verified — a mismatch fails the load instead of silently degrading
into the hash fallback. When no sidecar is available, the model handle carries a
`degradedTokenizerNote` naming the cause, so an inference-time tokenizer problem
traces back to the load-time warning. Tokenizer vocab ids are validated at load
(out-of-range ids fail the tokenizer, not every inference).

Requirements: the model needs an `input_ids` (or equivalently named) int64 input. Mean
pooling over the token dimension is applied automatically.

!!! warning "Honest limitations"
    The bundled runtime ships the CPU execution provider only; GPU EP builds are a
    packaging concern. For text generation, install the separate
    [ONNX Runtime GenAI](#onnx-runtime-genai) bindings.

## llama.cpp

The `llamacpp` provider plans GGUF models and executes them locally through a
**managed `llama-server` process**: the provider starts `llama-server` with the
resolved artifact, polls its health endpoint, then serves blocking generation and SSE
token streaming through its OpenAI-compatible API. The process is shut down when the
model handle closes. The bridge is `STATELESS` — llama-server is a concurrent HTTP
server, so concurrent generations on one `ModelHandle` overlap instead of
serializing. The spawned child receives an allowlisted environment (no secrets from
the parent JVM) and streaming tokens support cancellation with bounded idle timeouts.

The probe finds the binary via `CORTEXJ_LLAMACPP_SERVER` /
`cortexj.llamacpp.server` (or standard install prefixes) and also checks
`CORTEXJ_LLAMACPP_LIB` for the (future) JNI bridge.

```bash
export CORTEXJ_LLAMACPP_SERVER=/opt/homebrew/bin/llama-server
java -jar cortexj-cli-1.0.4.jar run ./Qwen3-8B-Q4_K_M.gguf --prompt "hi"
```

To use an existing OpenAI-compatible server, set `CORTEXJ_REMOTE_BASE_URL`
to its base URL and require `openai-remote`. Use a model id the server accepts.
The HTTP guard blocks loopback and private addresses by default. For local
inference, prefer the managed command above. For a trusted intranet endpoint
review the [private-host setting](../reference/configuration-properties.md)
and the credentials available to the process before allowing private hosts.

```bash
java -jar cortexj-cli-1.0.4.jar run "$MODEL" --runtime openai-remote --prompt "hi"
```

To force CPU execution, set `gpuLayers` to zero or use
`requiredDevice(DevicePreference.CPU)`. A positive layer count requires an
accelerator and conflicts with an explicit CPU request.

Planning behavior: GGUF formats on CPU/GPU; quantization is read from the filename
when the header is absent; memory estimation uses real GGUF header block counts and
sizes with an uncertainty margin. If GGUF is not viable, the planner reports every
rejected candidate with a reason.

## OpenAI-compatible remote

The `openai-remote` provider targets any OpenAI-compatible endpoint — vLLM,
`llama-server`, gateways. To prevent remote execution on a platform that can still download models, use

```java
CortexJ platform = CortexJ.builder()
        .allowRemoteRuntime(false)
        .build();
```

Configuration: `CORTEXJ_REMOTE_BASE_URL` plus `CORTEXJ_REMOTE_API_KEY` (or
`cortexj.remote.base.url`). The provider covers vendor endpoints and is excluded
entirely in [offline mode](../production.md#offline-mode).

## DJL

The `djl` provider probes the DJL engine honestly — the engine artifacts stay
optional. When they are added, the provider serves ONNX embeddings through the shared
`HfTokenizer` pipeline.

## Isolated native worker

Native runtimes can crash the JVM. Worker mode hosts a runtime inside a child JVM
and proxies it over an NDJSON stdio protocol — crash isolation without changing the
public model API:

```java
CortexJ platform = CortexJ.builder()
        .runtimeProvider(new IsolatedRuntimeProvider("onnx"))
        .build();
```

The provider (module `cortexj-runtime-isolated`) spawns
`io.cortexj.worker.WorkerHost` (`cortexj-worker`) lazily, verifies the handshake,
and translates probe/open/load/execute/stream across the pipe. A dead child surfaces
as typed errors and respawns on the next probe; no orphaned processes (destroy
ladder), and cancellation propagates to the child generation — cancellation wins
the race against a concurrently completing stream, so a cancelled subscriber never
receives a late terminal. The child's operation pool widens with the CPU
(`max(4, min(16, NCPU))`, override `cortexj.worker.opThreads`). See
[Production](../production.md#isolated-native-worker) and `docs/isolated-worker.md`
in the repository.

## Ollama

The `ollama` provider (`cortexj-runtime-ollama`) speaks Ollama's native REST API
(`/api/tags`, `/api/chat` with NDJSON streaming, `/api/embed`). Its `probe()` checks
`http://127.0.0.1:11434` by default (override via `CORTEXJ_OLLAMA_HOST`, `OLLAMA_HOST`,
or `ollama.baseUrl`) and reports the number of locally installed models. Non-loopback
endpoints are enforced by `HttpGuards`.

## Triton / KServe V2

Set `CORTEXJ_TRITON_URL` for `cortexj-runtime-triton` and optionally
`CORTEXJ_TRITON_API_KEY`. The provider probes `/v2/health/ready` and uses
the V2 `/infer` endpoint for tensor requests. Embeddings require a BYTES
input and a dense two-dimensional output. Text generation requires the
Triton `/generate` extension and `/generate_stream` for SSE streaming.
Check which endpoints your deployment exposes.

## Apple MLX

Install `mlx_lm.server` on Apple Silicon and set `CORTEXJ_MLX_SERVER` to its
executable. The `cortexj-runtime-mlx` provider launches a local server for
the supplied model bundle. You can also inject an `MlxServerLauncher`.

## Intel OpenVINO GenAI / OVMS

Deploy the model on OpenVINO Model Server. Set `CORTEXJ_OPENVINO_URL` and,
if required, `CORTEXJ_OPENVINO_API_KEY`. The `cortexj-runtime-openvino`
provider uses `/v3/chat/completions` for generation and SSE streaming and
`/v3/embeddings` for embeddings. Configure the device on the server.

## ONNX Runtime GenAI

The `cortexj-runtime-onnx-genai` provider generates text in process.
Supply Microsoft's `ai.onnxruntime.genai` Java bindings (0.20 API),
matching native libraries and a complete model directory with the ONNX
file and configuration. The probe checks Java signatures. Test a model
load to verify the native setup. A custom `OnnxGenAiBackend` is supported.

## Google LiteRT / LiteRT-LM

Set `CORTEXJ_LITERT_BIN` to `litert_lm_main` for CPU text generation with
`cortexj-runtime-litert`. Check that your runner supports the model bundle.
Use a custom `LiteRtRunner` for other model types or command protocols.

## Meta ExecuTorch

Set `CORTEXJ_EXECUTORCH_BIN` to a compatible `llama_main` executable for
`cortexj-runtime-executorch`. Supply a local `.pte` file and the matching
tokenizer via the `tokenizerPath` [runtime option](../reference/runtime-options.md).
A custom `ExecuTorchRunner` can implement another command protocol.

!!! note "Prompt handling"
    Use preformatted text with the default ONNX GenAI, LiteRT and ExecuTorch
    adapters. The LiteRT and ExecuTorch command-line runners pass prompts as
    process arguments. For sensitive inputs use an in-process implementation.

## GraalVM / native image

- The **llama.cpp bridge is pure Java** (process + HTTP, no JNI) — the most
    native-image-friendly execution path. The `llama-server` binary must be present
    at runtime; verify with the probe.
- **ONNX** binds to the bundled runtime via JNI; native-image builds need the ONNX
    Runtime native-image configuration.
- Probe before claiming support in your own native-image builds.

## Next steps

- [Capabilities](capabilities.md) — what you call on a loaded model.
- [CLI reference](../cli.md) — `runtimes` and `doctor` probe everything above.
- [Provider SPI](../providers.md) — add your own runtime.
