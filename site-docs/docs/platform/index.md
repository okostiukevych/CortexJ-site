# The CortexJ platform

Runtime 1.0.4 and [Tensor and Autograd 1.0.4](tensor.md) have independent
release lines. Runtime inference works without the Tensor modules. On JDK 21+
you can opt into the stable F32 CPU and Vector contract. [Train and PEFT 1.0.4](training.md)
supports CPU F32 LoRA with recovery and verified export. The JDK 17 core
can use a scalar projection worker. DJL decoder tests run on JDK 21.
[Research and NN 1.0.4](research.md) adds verifiable experiments and local NN state on JDK 21+.

[Data 1.0.4](data.md) supports typed frames, eight adapters and reproducible splits on JDK 17+.

[Experiments 1.0.5](experiments.md) preserves run inputs, metrics and verified local copies on JDK 17+.

[Lab and Notebook 1.0.5](lab.md) runs JShell on JDK 17+ with an optional Jupyter kernel.

[Guardrails, evaluation and protocols](guardrails-eval-protocols.md) are optional modules with their own requirements and limits.

## The tracks

| Track | Modules today | Maturity |
|---|---|---|
| Runtime / inference | `cortexj-api` … `cortexj-server`, CLI | stable |
| [Lab / Notebook](lab.md) | `cortexj-lab-api` (JShell session), `cortexj-notebook` (Jupyter kernel) | **stable 1.0.5** |
| [Data](data.md) | `cortexj-data-api` + CSV, JSONL, JDBC, Parquet, Arrow, DuckDB, Tablesaw and Tribuo | **stable 1.0.4** |
| [Experiments](experiments.md) | `cortexj-experiments-api`, `cortexj-experiments-local` | **stable 1.0.5** |
| [Training & PEFT](training.md) | CPU F32 LoRA, DJL decoder, Remote scalar projections | **stable 1.0.4** |
| PyTorch interop | `cortexj-convert-safetensors`, LoRA safetensors | incubating |
| Tensor | `cortexj-tensor-api`, CPU reference, Vector and shared TCK | **stable 1.0.4** |
| Autograd | `cortexj-autograd` (tape, gradients and hooks) | **stable 1.0.4** |
| Native and GPU research | LibTorch bridge and HAT proposal | experimental |
| [NN modules](research.md) | `cortexj-nn` (local layers, gradients and parameter state) | stable 1.0.4 |
| Distributed training | `cortexj-train-multinode` (collectives, data-parallel, topology planner) | incubating |
| [Research](research.md) | `cortexj-research` (cards, citations, storage and experiment replay) | stable 1.0.4 |

## The reference chain

The North Star example exercises the scalar CPU training path. Its
integration test checks inference against an uninterrupted control.

```text
CSV ratings → fingerprint → experiment → rank-one training → checkpoint
    → resume → safetensors and configuration → lockfile → ONNX Runtime test
```

## Where to go

- [Lab & Notebook](lab.md) — interactive JVM sessions, Jupyter kernel.
- [Data 1.0.4](data.md) — import ratings from CSV, split rows and compare typed frames.
- [Experiments](experiments.md) — save a run and verify its inputs before replay.
- [Training & PEFT](training.md) — Trainer API, LoRA, distributed.
- [Tensor & Autograd](tensor.md) — engine-neutral tensors and gradients.
- [Research & NN](research.md) — publish and replay experiments, restore local layer state.
- [Graduation roadmap](roadmap.md) — release criteria and remaining work.

The [Runtime](../index.md) documentation covers the production path these tracks
feed into.
