# Training & PEFT

[Train and PEFT 1.0.4](https://github.com/okostiukevych/CortexJ/releases/tag/train-1.0.4)
is **stable for CPU F32 LoRA**. [ADR-036](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-036-train-peft-promotion.md)
covers scalar projection training, the DJL decoder, checkpoint recovery and
verified adapter export. The core API requires JDK 17+. The native decoder
was verified on JDK 21 with macOS arm64, DJL 0.39.0 and PyTorch CPU 2.7.1.

## Install from Maven

Use [CortexJ Maven](https://okostiukevych.github.io/CortexJ-maven/) and
import `io.cortexj:cortexj-bom:1.0.4-RC7` or pin each Train module at
`1.0.4`. The BOM manages Data, Experiments, Lab, Train, Tensor and Research at 1.0.4 and retains
Runtime dependencies at 1.0.4-RC1.

- Add `io.cortexj:cortexj-train-api` and `io.cortexj:cortexj-train-peft`.
- For DJL add `cortexj-train-djl`, the PyTorch engine and its native CPU
  library. For scalar projections through an explicit worker use
  `cortexj-train-remote` and `RemoteTrainingBackend.adapterWorker(uri)`.
- For step metrics add `cortexj-train-experiments`. Add
  `cortexj-experiments-local` when using `LocalExperimentStore`. The listener
  receives metrics during training and the stored record becomes visible
  when the experiment closes. For replay with Train 1.0.4, record the trained
  model ID from the result manifest before closing. See the
  [migration instructions](experiments.md#replay-and-migration).

## Choose an execution path

| Entry point | Supported workload | Output |
| --- | --- | --- |
| `TrainingJobs.fit(plan, listener)` | Rank-one update to a scalar CPU projection using DJL or an explicitly configured Remote worker | CJTENSOR optimizer state, per-step metrics and provenance |
| `TrainingJobs.start(request)` with `lmData` and `lora` | DJL CPU decoder training with AdamW and masked causal loss | Layer adapters, PEFT configuration and decoder checkpoint |
| `TrainingJobs.start(request)` with scalar data | Example outside the stable contract. Tiny DJL linear network with SGD and mean squared error | First layer delta and a block checkpoint |

The generic Remote URL advertises partial support. GPU, QLoRA and full
pretraining are outside these paths. CPU uses F32 projections. Strict
F16 and BF16 policies fail. Explicit fallback permits F32 for scalar plans.
The decoder requires F32. GRPO and DPO remain experimental.

## Build a rank-one plan

Use `io.cortexj:cortexj-train-api` with the matching Train version.
Supply the fingerprint of the actual data and a pinned base revision.
The following class is also compiled by the external Maven consumer.

```java
import io.cortexj.train.Device;
import io.cortexj.train.TrainingData;
import io.cortexj.train.TrainingPlan;
import io.cortexj.train.TrainingRequest;
import io.cortexj.train.TrainingStrategy;
import io.cortexj.train.standard.Loss;
import io.cortexj.train.standard.Standard;

class RatingPlan {
    static TrainingPlan create(String fingerprint, TrainingData data) {
        var request = TrainingRequest.builder()
                .model("mean-rating").dataset(fingerprint).data(data)
                .strategy(TrainingStrategy.LORA).epochs(5).learningRate(0.05)
                .parameter("adapterMode", "rank-one-v1")
                .parameter("revision", "unit-projection-v1")
                .parameter("seed", "42").build();
        return new TrainingPlan(request, Standard.adamW(request.learningRate()),
                Loss.meanSquaredError(), null, null, null, null, Device.CPU);
    }
}
```

Pass the plan to `new TrainingJobs(List.of(new DjlTrainingBackend())).start(plan)`
with the DJL PyTorch engine installed. Setting `resumeFrom` to the first
result’s checkpoint runs five **additional** epochs. With `fit`, an
`ExperimentTrainingListener` can record losses before training finishes.
The scalar path uses a checkpointable optimizer, fixed full-batch updates
and a final checkpoint. Supply native settings on the request for decoder
training. Arbitrary Java schedules, evaluation and retention policies
cannot be passed through to a native loop.

## LoRA (PEFT)

`cortexj-train-peft` implements LoRA with merge math that never touches the base
weights:

```java
// 1. declare the config: rank 2, alpha 4 (scaling 2.0), no dropout, one target
LoRAConfig config = new LoRAConfig(2, 4, 0.0, List.of("q_proj"));

// 2. hold the matrices: A is rank x input, B is output x rank
float[][] a = {{0.5f, -0.25f}, {1.0f, 0.0f}};
float[][] b = {{1.0f, 0.0f}, {0.25f, 0.5f}, {0.0f, 2.0f}};
LoRAAdapter adapter = new LoRAAdapter("q_proj", 2, 3, config, a, b);

// 3. merge: W' = W + (alpha/rank)·B·A — the base matrix stays untouched
float[][] baseWeights = {{1, 2}, {3, 4}, {5, 6}};
float[][] merged = adapter.merge(baseWeights);
```

- Shape mismatches fail typed — never silently broadcast.
- The merge is the exact adapter math; `merge` is pure and repeatable.

## Safetensors interop

```java
// ship it: standard container, readable by any compliant parser
LoRASafetensors.write(adapter, Path.of("adapter_model.safetensors"),
        Map.of("note", "my first adapter"));

// Read the CortexJ adapter and its configuration together.
LoRAAdapter read = LoRASafetensors.read(Path.of("adapter_model.safetensors"));
```

The CortexJ safetensors layout uses `adapter.A` and `adapter.B`. Export
`adapter_model.safetensors` together with `adapter_config.json`. The reader
checks the sidecar against the embedded configuration. Other tensor naming
schemes require conversion. For a scalar training result, call
`LoRASafetensors.exportRankOne(result, directory)` and pass its manifest
to `TrainingContracts.verifyArtifacts(manifest, directory)` before loading.

## Decoder recovery

Use a directory containing the base configuration and safetensors weights.
Keep the same token IDs, masks, targets, seed, split and optimizer settings.
Set `resumeFrom` to the saved `checkpoint-0` directory. The decoder saves
weights, both AdamW moments and global counters at epoch boundaries.
Each epoch flushes its final gradient group at its actual size.
Older weight-only checkpoints cannot resume an optimizer trajectory.
The [Train guide](https://github.com/okostiukevych/CortexJ/blob/main/train/README.md)
describes the tested environments. Keep the CPU thread count fixed when
resuming a run. On SmolLM2-135M, two epochs plus three matched five
uninterrupted epochs across 20 step losses and 61 exported files.

## Distributed training

Distributed training remains experimental and requires JDK 21 for multinode use.

`cortexj-train-multinode` implements data-parallel scale-out over ZeroMQ:

- **Collectives** — all-reduce and friends with the same semantics across nodes
    (`CollectivesTest`);
- **GradientWorker** — per-node gradient synchronization;
- **MultiNodeDataParallel** — the data-parallel driver (`MultiNodeDataParallelTest`);
- **TopologyPlanner** — plans the communication topology.

Tensor and pipeline parallelism are future scope on the roadmap.

## The full chain

The North Star example learns a scalar projection from review ratings,
resumes it and exports real weights, configuration and checksums. Its
integration test loads a graph containing the merged weight via ONNX
Runtime. The separate GGUF test needs a compatible local model and llama.cpp.

## Next steps

- [Experiments](experiments.md) — capture training runs reproducibly.
- [Tensor & Autograd](tensor.md) — the engine-neutral math underneath.
- [The Runtime](../index.md) — where trained adapters deploy.
