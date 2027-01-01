# CortexJ

**CortexJ Runtime — portable AI execution for the JVM.**

One JVM API — compatible models — the best available runtime. Production AI from
legacy Java 8 applications to modern Java 25 systems, across interchangeable
local and remote runtimes, without mandatory Python.

The platform answers the infrastructure questions itself: where the model lives, which
revision to use, which artifacts are compatible, which runtimes are installed, what
hardware is available, whether memory suffices, what the fallback is — and *why* the
chosen execution path was selected.

!!! note "CortexJ 1.0.4"
    Install from the [CortexJ Maven repository](installation.md#1-add-the-cortexj-repository).
    See the [release notes](release-notes.md) and [migration guide](migration.md)
    for the version of each track and the upgrade steps.

## Why CortexJ

- **Model portability** — one API for any compatible model. Local filesystem,
    Hugging Face and plain HTTP repositories, all resolved to immutable revisions.
- **The execution planner** — deterministic scoring, hard constraints, fallback
    chains, and a full explanation for every plan. Provider order never decides.
- **Java 8 → 25** — starters for every LTS line. The same business code, a
    fail-fast starter/JVM validation, virtual threads from Java 21+.
- **[Runtime providers](concepts/runtimes.md)** — the starters include ONNX Runtime,
    llama.cpp, OpenAI-compatible endpoints, Ollama, Triton, OpenVINO Model Server,
    MLX, ONNX Runtime GenAI, LiteRT and ExecuTorch. The CLI adds DJL.
    JInfer and isolated execution are optional.
- **[Guardrails, evaluation and protocols](platform/guardrails-eval-protocols.md)** —
    check generated content, compare model runs and connect MCP tools or A2A tasks.
- **Integrations** — Spring AI, LangChain4j and OpenTelemetry adapters.
- **Production-ready** — model lockfiles, verified air-gap bundles, offline
    deployment, trust policies and observability metrics.
- **[Tensor and Autograd 1.0.4](platform/tensor.md)** — stable F32 CPU and
    Vector operations, gradients and checkpoints on JDK 21+.
- **[Train and PEFT 1.0.4](platform/training.md)** — stable CPU F32 LoRA,
    checkpoint recovery and verified adapter export.
- **[Research and NN 1.0.4](platform/research.md)** — publish measured runs,
    replay archives and restore local model parameters on JDK 21+.
- **[Data 1.0.4](platform/data.md)** — typed frames, eight adapters,
    seeded splits and v2 fingerprints on JDK 17+.
- **[Experiments 1.0.5](platform/experiments.md)** — capture replay inputs,
    metrics and verified local artifacts on JDK 17+.
- **[Lab and Notebook 1.0.5](platform/lab.md)** — run Java cells in JShell or Jupyter and export a Maven project.

## Where to go next

- [Installation](installation.md) — add the BOM and the starter for your JVM.
- [Quickstart](quickstart.md) — from a dependency to your first generated token.
- [The execution planner](concepts/planner.md) — how CortexJ decides *why* a plan
    is what it is.

If you operate models rather than write Java, start with the
[CLI reference](cli.md) — `doctor`, `plan`, `pull` and `run` cover the whole
lifecycle without an IDE. Experimenting beyond inference? The
[platform tracks](platform/index.md) cover the interactive and training stack.
