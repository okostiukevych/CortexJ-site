# API stability

CortexJ follows semantic versioning. The Runtime contract surface is split into four tiers,
with the boundary between them enforced by JPMS module boundaries and the `jpms`
build profile (multi-release module-info jars).

## Lab and Notebook 1.0.5

[ADR-042](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-042-lab-notebook-promotion.md) stabilizes the following public types on a full JDK 17+.

| Package | Stable types |
| --- | --- |
| `io.cortexj.lab` | `LabSession`, `SnippetResult`, `EnvironmentDescriptor`, `EnvironmentManifest`, `Displayable`, `ChartRenderer` |
| `io.cortexj.notebook` | `JupyterKernel`, `WireMessage` |

The optional kernel owns its session. The host owns the connection file.
The Jupyter 5.3 profile covers execution, completion, rich displays,
cooperative interruption and shutdown. Schema 1 manifests and Java 17
export follow the [documented limits](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-042-lab-notebook-promotion.md#stable-contract).
Both artifacts use the 1.0.5 japicmp baseline.

## Experiments 1.0.5

[ADR-041](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-041-experiments-promotion.md) covers the public `io.cortexj.experiments` API,
the `ExperimentStore` SPI and `io.cortexj.experiments.local.LocalExperimentStore`
on JDK 17+. The contract includes run lifecycle, immutable snapshots,
retention, strict capture and replay descriptors. V1 runs remain readable.
V2 adds verified local copies. Replay requires consistent evidence for each
input. External tracker adapters remain follow-ups.

## Data 1.0.4

[ADR-040](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-040-data-promotion.md)
covers the public Java signatures of `cortexj-data-api` and eight adapters
on JDK 17+. The `io.cortexj.data` contract includes materialized
`DataSource`, `Dataset`, `Frame`, `Schema` and `Column`, seeded row
transforms and ordered frame identity v2. The [adapter guide](../platform/data.md)
defines conversions and missing-value limits. General streaming interfaces
and distributed execution remain outside this contract.

## Train and PEFT 1.0.4

[ADR-036](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-036-train-peft-promotion.md) defines the stable CPU F32 contract.
The core API requires JDK 17+. The DJL decoder was verified on JDK 21
with macOS arm64 and the PyTorch CPU engine.

| Surface | Stable contract |
| --- | --- |
| `io.cortexj.train` and `io.cortexj.train.standard` | Trainer interface, plan construction, TrainingJobs, checkpointable AdamW, precision negotiation, memory estimates, listeners and provenance verification |
| `TrainingBackend` and `AdapterTraining.Provider` | Support reporting, early rejection and scalar projections. DJL and the Remote projection worker pass `io.cortexj.train.tck.TrainingBackendContract`. |
| `io.cortexj.train.peft` | LoRA factors, scaling, merge and CortexJ safetensors with the configuration sidecar |
| DJL CPU decoder | Masked loss and LoRA, epoch-boundary decoder.v2 recovery, input identity and verified per-layer export |

Exact replay requires matching inputs, policies, engine and thread settings.
General remote job submission, native half precision, GPU, distributed
training, alignment and arbitrary PyTorch interchange are outside this scope.

## Tensor and Autograd on JDK 21+

[ADR-035](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-035-tensor-autograd-promotion.md)
defines the stable 1.0.4 contract independently of Runtime.

| Surface | Guarantee |
| --- | --- |
| Tensor API and backend SPI | Dense row-major F32 CPU tensors, checked shapes, broadcasting, independent view lifetimes and CJTENSOR v1 persistence |
| CPU and Vector | Shared provider TCK and numerical tolerances. Vector requires `--add-modules jdk.incubator.vector`. |
| Autograd | Gradient accumulation, hooks, replay and detection of changes to saved values |

LibTorch and HAT remain experimental. The contract excludes `TensorStorage`,
raw native handles, F64 and GPU execution. NN belongs to Research.

## Research and NN on JDK 21+

[Research and NN 1.0.4](../platform/research.md) follows
[ADR-039](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-039-research-promotion.md).

| Surface | Stable contract |
| --- | --- |
| `io.cortexj.research` | Model, dataset and experiment cards v1, UTF-8 rendering, supported citation fields, v2 export and record verification |
| `CardStore` SPI | Case-sensitive IDs in three namespaces. `FileCardStore` passes the shared contract. Legacy providers can reject experiment operations. |
| `io.cortexj.nn` | Local layers and gradients on CPU and Vector, parameter registration, validated snapshots and restore |

An archive alone cannot establish authorship. The caller supplies a trusted
record. Distributed scheduling, shared parameter storage, GPU execution and
general PyTorch interoperability are outside this scope.

## Runtime stability tiers

| Tier | Packages | Stability guarantee |
|---|---|---|
| **Public API** | `io.cortexj`, `io.cortexj.model`, `io.cortexj.runtime`, `io.cortexj.planner`, `io.cortexj.hardware`, `io.cortexj.stream`, `io.cortexj.diagnostics`, `io.cortexj.error` | Broken only in major releases; Java 8 bytecode baseline; no records in shared signatures |
| **Stable SPI** | `io.cortexj.spi.runtime`, `io.cortexj.spi.repository`, `io.cortexj.spi.policy`, `io.cortexj.spi.platform`, `io.cortexj.spi.artifact` | Additive evolution; existing provider contracts keep compiling (TCK-verified) |
| **Experimental SPI** | `io.cortexj.spi.conversion` | May evolve during 1.0.x; converter `evaluate()` is format-based by design |
| **Internal** | `io.cortexj.*.internal`, `io.cortexj.core.*` internals, everything not exported in module-info | No guarantee whatsoever; not on the module path exports |

Experimental packages are explicitly marked: `io.cortexj.spi.conversion` is the only
tier-3 surface and will be promoted to Stable SPI with the first production release
that ships its converter set.

## Java 8/11 consumer protection

- Shared modules compile to Java 8 bytecode (`--release 8`), verified in CI on real
    JDK 8 (ubuntu/macos/windows).
- The public API uses only Java 8 types: `CompletionStage` for async, the own
    `TokenStream` contract for streaming, classes instead of records.
- `Flow.Publisher` / `Flux` adapters live in Java 11+/17+ modules
    (`cortexj-streaming-flow`, `cortexj-spring-ai`, `cortexj-langchain4j`) and never
    leak into shared signatures.

## Binary compatibility checks in CI

The JDK 25 `compat` job compares Runtime API, SPI, model and planner with
1.0.4. Experiments and Lab use 1.0.5. All nine Data modules use 1.0.4. Tensor has its own published baseline, 1.0.4. All six Tensor artifacts
participate in the binary check, including the experimental LibTorch bridge.
Train uses a separate published 1.0.4 baseline for all ten modules, including
the TCK. The binary checks include experimental components. The guarantees
above apply only to the specified surfaces.

```sh
mvn -B -Pcompat verify -pl api,spi,model,planner,lab/lab-api,lab/notebook,experiments/experiments-api,experiments/experiments-local,data/data-api,data/data-csv,data/data-json,data/data-jdbc,data/data-parquet,data/data-arrow,data/data-duckdb,data/data-tribuo,data/data-tablesaw,tensor/autograd,tensor/tensor-vector,tensor/tensor-libtorch,tck/tensor,tck/train,train/train-djl,train/train-remote,train/train-experiments,train/train-multinode,research/nn,research/research -am \
  -Dcortexj.compat.skip=false -Dcortexj.api.baseline=1.0.4
```

Both Research modules use the published 1.0.4 baseline. CI removes
`Token.index()`, `LabSession.isClosed()`, `JupyterKernel.controlPort()`,
`RetentionPolicy.keepLast(int)`, `LocalExperimentStore.root()`,
`Fingerprint.sha256Hex(String)`, `ArrowFrame.readStream(InputStream)`,
`TrainingPlan.evaluation()`, `Tensor.isView()`, `ExperimentBundle.checksumPresent()`
and `ShardedLinear.shards()` in separate copies and requires japicmp to
report `METHOD_REMOVED` for each.

## What may change

- Internal packages and implementation details (module-info exports keep them
    encapsulated).
- Experimental SPI until promoted.
- Platform features outside the published Runtime, Data, Experiments, Lab, Tensor, Train and Research contracts.
