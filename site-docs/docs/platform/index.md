# The CortexJ platform

Runtime 1.0.3 and [Tensor and Autograd 1.0.4](tensor.md) have independent
release lines. Runtime inference works without the Tensor modules. On JDK 21+
you can opt into the stable F32 CPU and Vector contract. Lab, Data, Experiments,
Train and Research continue to evolve.

## The tracks

| Track | Modules today | Maturity |
|---|---|---|
| Runtime / inference | `cortexj-api` … `cortexj-server`, CLI | stable |
| Lab / Notebook | `cortexj-lab-api` (JShell session), `cortexj-notebook` (Jupyter kernel) | incubating |
| Data | `cortexj-data-api` + CSV / Parquet / JDBC / Tablesaw / Arrow / JSON / Tribuo adapters | incubating |
| Experiments | `cortexj-experiments-api`, `cortexj-experiments-local` | incubating |
| Training & PEFT | `cortexj-train-api`, `cortexj-train-peft` (LoRA), DJL/remote backends | incubating |
| PyTorch interop | `cortexj-convert-safetensors`, LoRA safetensors | incubating |
| Tensor | `cortexj-tensor-api`, CPU reference, Vector and shared TCK | **stable 1.0.4** |
| Autograd | `cortexj-autograd` (tape, gradients and hooks) | **stable 1.0.4** |
| Native and GPU research | LibTorch bridge and HAT proposal | experimental |
| NN modules | `cortexj-nn` (Linear, sharded linear, pipeline) | incubating |
| Distributed training | `cortexj-train-multinode` (collectives, data-parallel, topology planner) | incubating |
| Research ecosystem | `cortexj-research` (model/dataset cards, citations), benchmarks module | incubating |

## The reference chain

The tracks compose into one deterministic chain — the `cortexj-example-north-star`
demo runs it green on CPU-only machines:

```text
CSV dataset → typed Frame → fingerprint → batches/split
    → reproducible experiment (revision, dataset hash, seeds embedded)
    → LoRA adapter → merge (base untouched) → safetensors round-trip
    → provenance manifest → model lockfile → Runtime deployment
```

## Where to go

- [Lab & Notebook](lab.md) — interactive JVM sessions, Jupyter kernel.
- [Data](data.md) — `Frame`/`Dataset`, adapters, fingerprinting.
- [Experiments](experiments.md) — reproducible run capture.
- [Training & PEFT](training.md) — Trainer API, LoRA, distributed.
- [Tensor & Autograd](tensor.md) — engine-neutral tensors, gradients, NN modules.
- [Graduation roadmap](roadmap.md) — release criteria and remaining work.

The [Runtime](../index.md) documentation covers the production path these tracks
feed into.
