# Compatibility matrix

The [API stability tiers](api-stability.md) guarantee what does **not** break.
This page tracks what the runtime **does today**, and it is the source of the
Product KPI: "planner valid-plan rate on curated compatibility matrix: ≥ 99%".

## How the number is produced

The matrix is a versioned artifact in the repository
(`planner/src/test/resources/compatibility/matrix.csv`), and the KPI harness
(`CuratedCompatibilityMatrixTest`) runs it on **every CI lane**:

- every combination the platform lists as viable must produce a plan whose
  selected runtime is one of those viable providers;
- a combination with no viable runtime (or no published artifact) must fail
  loudly — never a silent plan with an ill-fitting candidate;
- the handled rate must be ≥ 0.99, else CI fails.

Expectations are lane-aware: JInfer requires Java 25+, the LibTorch backend
requires Java 21+, so the same row yields a plan of `llamacpp` on a JDK 8 lane
and a loud failure from `libtorch` on a JDK 8 lane where nothing can serve a
safetensors artifact. The measured numbers below are **printed by CI**, not
hand-reported.

## Matrix scope today

```text
families:     Qwen3 (0.6B/8B, incl. vision), Mistral-7B, LLaMA 3.2 1B,
              BGE-M3, Nomic-Embed, Phi3-Vision, StarCoder2, Codestral,
              GPT-OSS / DeepSeek (remote), Qwen3/LLaMA 3.1 safetensors
runtimes:     llama.cpp (GGUF), ONNX (onnx), JInfer (GGUF, JDK 25+),
              remote-openai (remote), libtorch (safetensors, JDK 21+)
combinations: 20 curated rows (release-gated)
measured:     valid-plan rate ≥ 0.99 enforced by CI on all lanes
```

The matrix grows only via the repository file — a new model family or runtime
means a new row with declared viable providers, and the KPI harness settles
whether the planner agrees. If you find a real-world combination the planner
handles badly, the fix starts with adding the row to the matrix.

## Lab and Notebook 1.0.5

[Lab](../platform/lab.md) requires a full JDK 17 or later. Import BOM
`1.0.4` for both artifacts. Python is optional for Java execution.

| Workflow | Verified configuration |
| --- | --- |
| JShell session and Maven export | JDK 17, 21 and 25 on macOS |
| Java wire conformance, cancellation and exported Maven test | Linux, macOS and Windows on JDK 25 |
| Independent Jupyter client | `jupyter_client` 8.10.0 with the Java kernel |
| Environment and experiment capture | Schema 1 manifests and Experiments 1.0.5 |

## Experiments 1.0.5

[Experiments](../platform/experiments.md) requires JDK 17+ and a local
filesystem with atomic directory moves. The Java consumer runs on JDK 17,
21 and 25 with BOM 1.0.4. Both modules use japicmp baseline 1.0.5.

| Input | Reader and replay behavior |
| --- | --- |
| Unmarked or explicit v1 | Read-only. Replay refuses an ambiguous zero seed. |
| V2 | Validates the saved artifact inventory and SHA-256. Explicit zero and named seeds are supported. |
| Train 1.0.4 | Supply the completed model ID for replay. Old records remain readable. |
| Runtime 1.0.4 | Loaded API and lock versions are captured separately. |
| Runtime 1.0.4-RC1 | Strict capture requires a verified provider version in the lock. |

## Data 1.0.4

| Modules | Minimum JDK | Contract |
| --- | --- | --- |
| API, CSV, JSONL, JDBC and Parquet | 17 | Ordered frames, seeded splits and logical fingerprints v2 |
| Arrow and DuckDB | 17 | IPC files and streams, embedded queries and local file reads. DuckDB requires native support. |
| Tablesaw and Tribuo | 17 | Import tables and sparse examples with the documented missing-value rules |

[Installation and migration](../platform/data.md) cover all eight adapters,
including the Arrow JVM options and changes from RC1.

## Tensor and Autograd 1.0.4

| Provider | Minimum JDK | Contract |
| --- | --- | --- |
| CPU | 21 | Stable F32, dense row-major |
| Vector | 21 | Stable F32, enable `--add-modules jdk.incubator.vector` |
| LibTorch | 25 | Experimental, separate native shim |

HAT is an experimental proposal. [Tensor setup and examples](../platform/tensor.md).

## Train and PEFT 1.0.4

| Path | Environment | Verified behavior |
| --- | --- | --- |
| Scalar CPU LoRA | JDK 17+ | DJL or explicit Remote projection worker, CJTENSOR resume and verified export |
| DJL decoder | JDK 21, macOS arm64, DJL 0.39.0, PyTorch CPU 2.7.1 | F32 AdamW, decoder.v2 recovery, SmolLM2-135M V/O adapters and Q8_0 deployment |

Exact replay requires the same execution settings and inputs. This scope
excludes GPU, QLoRA, native half precision, general remote job submission
and distributed training. See the [Train guide](../platform/training.md).

## Related

- [Measured performance](performance.md) — the live-runtime KPI numbers.
- [API stability](api-stability.md) — what the 0.x/1.0 labels promise.
- [Platform tracks](../platform/index.md) — the maturity of each optional track.

## Research and NN 1.0.4

| Path | Environment | Verified behavior |
| --- | --- | --- |
| Card store and replay | JDK 21 and 25 | Read v1 cards, export v2 archives, verify against an independent record and replay the measured result |
| Local NN | CPU or Vector on JDK 21+ | Round-trip parameter state, reject invalid writes and compare gradients with reference values |
| Isolated workers | Provisioned Docker host | Run the offline fixture with network access disabled and reject a missing image |

See the [Research guide](../platform/research.md) for dependencies and migration.
