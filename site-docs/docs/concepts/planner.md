# The execution planner

Loading a model produces an **execution plan** before anything is downloaded or
started. The plan is deterministic — same inputs, same plan — and it is explainable,
down to reason codes.

```text
Your code → CORTEXJ PLANNER → Runtime SPI (ServiceLoader) → CPU / GPU / NPU
```

The planner collects candidates (runtimes × artifacts × devices), filters them through
hard constraints, scores the survivors, and produces a plan that reports both the
chosen path and every rejected candidate — verbatim, with reasons.

## Hard constraints

Hard constraints cannot be bypassed by scores or policies:

- **JVM version** — the runtime must support the running Java feature version;
- **Memory** — the estimated footprint must fit;
- **Task support** — the runtime must support at least one task the model offers
    (`TASK_UNSUPPORTED` otherwise; an embedding-only runtime never wins a
    text-generation model);
- **Offline rules** — offline mode removes remote repositories and remote runtimes;
- **Required runtime** — an explicitly requested runtime (`--runtime llamacpp`)
    removes everything else from the candidate set.

## Soft scoring

Surviving candidates are scored with defined tie-breaks. The result is deterministic:
provider registration order never decides. Rejections are always reported with a
`PlanReason` — for example `FORMAT_UNSUPPORTED` for a GGUF-only model on the ONNX
runtime.

### Probe health

A runtime that probes `AVAILABLE` beats an otherwise identical `DEGRADED` one (a
dead remote endpoint, a thinning native install score −2.0). The degraded candidate
stays viable as a fallback and remains explicitly selectable — `--runtime` still
forces it, and `--prefer-runtime` (+3.0) overrides the penalty. When the selected
winner is itself degraded, the plan says so with a warning naming the probe
message; when no candidate is viable, the failure carries the runtime health lines
(`runtimeHealth`) and prefers the actionable infrastructure cause (unavailable /
misconfigured / memory) over whichever format mismatch happened to sort first.

## Explanations

Every plan states why it is what it is: the chosen runtime and device, the memory
estimate, the quality trade-offs, and the reason each rejected candidate lost. There
are no mystery paths.

## Fallback

If the first choice cannot run — a missing `llama-server`, an oversized artifact, a
dead remote — the planner walks the fallback chain and reports every step. Fallback
is never hidden, and no error is lost: when every candidate fails, the first
(root-cause) failure is thrown as the primary error and every later candidate's
failure is attached as a suppressed exception — a dead local runtime no longer
hides behind a remote's 404.

## Quality profiles

```java
ExecutionRequest request = ExecutionRequest.builder(ModelReference.ofFile("./model.gguf"))
        .qualityProfile(QualityProfile.MEMORY_FIRST)
        .build();
```

Quality profiles map to built-in scoring rules (`QualityProfileRule`); the chosen
quantization is visible in the plan explanation and never hidden.

## Execution policies

Policies customize soft scoring and rejection without touching the planner. A policy
is a pure function of a candidate and its planning context:

```java
public final class PrivacyPolicy implements ExecutionPolicy {

    @Override
    public String policyId() { return "privacy-no-remote"; }

    @Override
    public PolicyDecision evaluate(ExecutionCandidate candidate, PlanningContext context) {
        if (candidate.device() == DeviceType.REMOTE) {
            return PolicyDecision.reject(ReasonCode.USER_REQUIREMENT_CONFLICT,
                    "remote execution is forbidden by the privacy policy");
        }
        return PolicyDecision.allow();
    }
}
```

Register programmatically:

```java
CortexJ platform = CortexJ.builder()
        .executionPolicy(new PrivacyPolicy())
        .build();
```

`PolicyDecision` options:

- `allow()` — no opinion;
- `reject(reasonCode, message)` — the candidate is removed and reported with the reason;
- `adjust(delta, reasonCode, message)` — a soft scoring shift.

!!! warning "Scores never override hard constraints"
    A score adjustment can reorder candidates but can never make a memory-oversized
    or task-unsupported candidate viable.

`PolicyDecision.allow()` is exposed as the example above; a candidate must be
allowed by every registered policy. For organization-wide rules without code see
[enterprise runtime policy](../production.md#enterprise-runtime-policy) — a
centrally supplied properties file applied to every plan.

## Benchmark hints

Besides policies, the planner consults a locally supplied benchmark file —
`benchmarks.properties` in the platform working directory (or
`-Dcortexj.benchmarks.file=<path>`):

```properties
bench.llamacpp,qwen3,*,cpu,throughputTokensPerSecond=85
bench.onnx,qwen3,*,cpu,throughputTokensPerSecond=40
```

The runtime/family/quantization segments may be `*` (the family matches as a
lowercase substring of the model reference). Scoring is a bounded, deterministic
function of the file alone — no learning: the same file always produces the same
plan, and applied adjustments appear in the explanation
(`benchmark:throughput 85.0 t/s (+15)`). Malformed entries are ignored with a
WARNING. See [benchmark hints](../production.md#benchmark-hints).

## Lockfile enforcement

A lockfile pins a plan (`PINNED_PLAN`) and the model revision (`PINNED_MODEL`):

```bash
java -jar cortexj-cli-1.0.4.jar plan Qwen/Qwen3-8B-GGUF --lockfile-out release.lock
java -jar cortexj-cli-1.0.4.jar run Qwen/Qwen3-8B-GGUF --lockfile release.lock
```

Running with `--lockfile` must reproduce the locked runtime and artifact, or fail
with `CORTEXJ-PLAN-4002` and a full explanation. Revision drift is detected
separately. When the lockfile pins an artifact sha256, the resolved artifact's
checksum must match — a swapped binary under the same file name is rejected. See
[Production](../production.md#lockfiles).

## Ask first

```bash
java -jar cortexj-cli-1.0.4.jar plan Qwen/Qwen3-8B-GGUF --offline
```

`plan` answers what will happen — runtime, device, memory, reasons — before model weights are downloaded.
Offline planning needs a locally resolvable model.

## Next steps

- [Runtimes](runtimes.md) — what the planner chooses between.
- [Hardware & memory](hardware.md) — where the estimates come from.
- [Provider SPI](../providers.md) — write your own policy.
