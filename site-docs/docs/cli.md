# CLI reference

The shaded `cortexj-cli` jar runs unchanged on Java 8 through 25 and reports the
detected JVM. It covers the whole model lifecycle without an IDE.

```bash
curl -fLO https://okostiukevych.github.io/CortexJ-maven/io/cortexj/cortexj-cli/1.0.4/cortexj-cli-1.0.4.jar
java -jar cortexj-cli-1.0.4.jar doctor
```

Global behavior: configuration follows the standard priority chain
(builder > `cortexj.*` properties > `CORTEXJ_*` env); failures are typed
`CORTEXJ-*` codes with remediation printed to stderr; exit code is non-zero on
failure (3 = model not executable, 2 = operational failure).

## Environment

| Command | What it does |
|---|---|
| `doctor` | Environment sanity check: JVM, detected platform module, starters, hardware, runtime health with probe messages, recommendation |
| `runtimes` | List registered runtimes: id, version, tasks, formats, devices |
| `hardware` | Print the hardware profile + detection notes |

![Live output: cortexj doctor probing environment, hardware and runtime health](img/screenshot-doctor.png)

*`cortexj doctor` on a real machine: environment, platform module, hardware, and honest per-runtime probe results.*

## Models and plans

| Command | What it does |
|---|---|
| `inspect <model>` | Resolve and describe: revision, artifacts, viability; prints recommendations; exit 3 when not executable |
| `plan <model>` | Print the explainable execution plan: selected runtime, device, memory estimate, reasons, fallback chain |
| `pull <model>` | Download the planned artifacts into the cache (prints each planned download) |

`<model>` is a Hugging Face id (`Qwen/Qwen3-8B-GGUF`), a local file
(`./model.gguf`) or a directory with `cortexj-model.json` (a bundle).

Plan/pull/run options:

| Option | Effect |
|---|---|
| `--runtime <id>` | require exactly this runtime (fallback disabled; impossible → `CORTEXJ-PLAN-4002`) |
| `--prefer-runtime <id>` | strong (+3.0) scoring preference — overrides the degraded-health penalty |
| `--offline` | forbid network access; uncached artifacts fail with `CORTEXJ-MODEL-1003` |
| `--limit-mb <n>` | hard memory limit in MiB (planner + load-time re-check) |
| `--lockfile <path>` | enforce the pinned plan (`PINNED_PLAN`) |
| `--lockfile-out <path>` | write the lockfile (`plan` only) |

## Execution

```bash
java -jar cortexj-cli-1.0.4.jar run <model> --prompt "Explain MVCC"
```

`run` resolves, plans, pulls if needed and executes. Generation parameters are
[runtime options](reference/runtime-options.md) on the API side.

## Reproducible deployments

```bash
# lockfiles: reproducible plans
java -jar cortexj-cli-1.0.4.jar plan Qwen/Qwen3-8B-GGUF --lockfile-out release.lock
java -jar cortexj-cli-1.0.4.jar run Qwen/Qwen3-8B-GGUF --lockfile release.lock

# air-gap bundles
java -jar cortexj-cli-1.0.4.jar bundle create <model> --out ./bundle
java -jar cortexj-cli-1.0.4.jar bundle verify ./bundle
```

Bundle options: `bundle create` accepts `--offline` (cache-only) — see
[Production](production.md#air-gap-bundles) for what a bundle contains and how
verification fails.

## Cache management

```bash
java -jar cortexj-cli-1.0.4.jar cache list     # size + key per artifact, total
java -jar cortexj-cli-1.0.4.jar cache clean    # remove everything evictable
```

The cache lives in `~/.cortexj/cache`; pinned (in-use) entries survive `clean`
(see [Models & repositories](concepts/models.md#the-cache)).

## Conversion

```bash
java -jar cortexj-cli-1.0.4.jar convert ./model.gguf --to f16 --out ./converted
```

`--to` is `f16` or `f32`; provenance (output sha256, converted tensor counts)
prints on success. Sources with no convertible tensors are refused with
`CORTEXJ-CONV-7002` — see [Converters](converters.md#gguf-f32-f16) for the
exact semantics.

## Evaluation

```bash
java -jar cortexj-cli-1.0.4.jar eval suite.yaml --model "$MODEL" --store ./runs
java -jar cortexj-cli-1.0.4.jar eval suite.yaml --model "$CANDIDATE" --store ./runs --baseline "$RUN_ID"
```

Use JDK 17+ and a text generation model. The [evaluation guide](platform/guardrails-eval-protocols.md#evaluation)
includes a suite, dataset and exit codes. JSONL works with the standard CLI.
For Parquet, add `cortexj-cli-parquet-1.0.4.jar` to the classpath alongside
`cortexj-cli-1.0.4.jar`. Keep both versions identical. See the
[download and launch commands](migration.md#2-check-the-cli-and-device-selection).

## Training

```bash
java -jar cortexj-cli-1.0.4.jar train <modelPath> --dataset <jsonl> [--format sft|text|chat] [--chatTemplate qwen|llama3] [--rank 8] [--out ./adapter]
```

Runs LoRA fine-tuning via the `TrainingJobs` API. Requires **Java 17+**; invoking
`train` on a Java 8 or 11 JVM exits cleanly with code `2` and an actionable message.

## Serving

```bash
java -jar cortexj-cli-1.0.4.jar server <model> [--port 8080] [--bind 0.0.0.0] [--auth <token>]
```

OpenAI-compatible server over one loaded model: `/v1/models`,
`/v1/chat/completions` (blocking + SSE), `/v1/embeddings`. Binds loopback by
default; a non-loopback `--bind` requires auth or an explicit insecure-bind
acknowledgment; `--auth` warns that the token is visible in `ps` (prefer
`CORTEXJ_SERVER_AUTH`). Capacity and hardening knobs in
[Production](production.md#embedded-server). Ctrl+C drains gracefully.

## Every other knob

All settings (pools, timeouts, caps, policies) are listed in the
[configuration reference](reference/configuration-properties.md); typed failures
in the [error code reference](reference/error-codes.md).
