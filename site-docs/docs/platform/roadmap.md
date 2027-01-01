# Track graduation roadmap

[Tensor and Autograd 1.0.4](tensor.md) is stable for CPU and Vector.
[Train and PEFT 1.0.4](training.md) is stable for CPU F32 LoRA.
[Research and NN 1.0.4](research.md) covers experiment replay and local NN state.
[Data 1.0.4](data.md) covers eight adapters and ordered frame identity.
[Experiments 1.0.5](experiments.md) covers local capture, replay inputs and retention.
[Lab and Notebook 1.0.5](lab.md) covers JShell, the Jupyter 5.3 profile and Maven export.
Each track has independent release criteria and versioning.
[#189](https://github.com/okostiukevych/CortexJ/issues/189) records the
campaign. Maturity labels change after publication and artifact verification.

## Status today

| Track | Maturity | Graduation scope |
|---|---|---|
| Runtime / inference | stable 1.0.4 | independent Runtime release line |
| Data | **stable 1.0.4** | materialized frames, eight adapters, seeded transforms and v2 fingerprints |
| Experiments | **stable 1.0.5** | local store, versioned provenance, replay inputs and explicit retention |
| Lab / Notebook | **stable 1.0.5** | JShell, Jupyter 5.3 profile, renderers, manifests and Maven export |
| Tensor / Autograd | **stable 1.0.4** | CPU, Vector, gradients and CJTENSOR v1 |
| Train / PEFT | **stable 1.0.4** | CPU LoRA, checkpoint recovery, precision and provenance |
| Research / NN | **stable 1.0.4** | cards, citations, storage, verified replay and local NN state |

See the [platform overview](index.md) for what each track contains today and the
[API stability tiers](../reference/api-stability.md) for the guarantees of each release.

## What "graduation" means — the promotion gate

Removing the incubating label is a statement about the **contract**, not about
feature parity. Every promotion issue must close all eight gates of the campaign
contract:

1. No `experimental.*` packages remain in the track's public contracts
   (promoted or moved; recorded in the [API stability](../reference/api-stability.md) doc).
2. A TCK contract exists for every public SPI of the track and runs against all
   registered providers in CI.
3. The track publishes a stable version independently of the reactor root.
4. Binary compatibility is enforced per track (japicmp baseline): a
   breaking change fails CI without a major bump.
5. A smoke/demo is green in CI for the track.
6. All documentation and site labels are updated (track page, maturity table,
   API stability, README, landing page).
7. A promotion ADR is published: what is frozen, what remains follow-up — with
   issue numbers.
8. A scope-gate report confirms no claim exceeds what tests prove.

## Original campaign plan

| Phase | Work | Key gate closed | Issues |
|---|---|---|---|
| G0 — infrastructure | per-track versions, TCK runner for track SPIs, per-track japicmp profile, graduation runbook, Research Definition of Done written down | graduation becomes mechanically possible for any track | [#190](https://github.com/okostiukevych/CortexJ/issues/190)–[#194](https://github.com/okostiukevych/CortexJ/issues/194) |
| Data (pilot) | all 8 adapters through `DataSourceContract`; cross-adapter fingerprint determinism | released as Data 1.0.4 following Tensor, Train and Research | [#195](https://github.com/okostiukevych/CortexJ/issues/195)–[#197](https://github.com/okostiukevych/CortexJ/issues/197) |
| Experiments | store TCK, provenance schema versioning, retention policy | released as Experiments 1.0.4 | [#198](https://github.com/okostiukevych/CortexJ/issues/198)–[#201](https://github.com/okostiukevych/CortexJ/issues/201) |
| Lab / Notebook | chart/image renderers, cancellation & cleanup tests, Jupyter wire-protocol conformance, env manifest + export smoke, 3-OS CI matrix | released as Lab and Notebook 1.0.4 | [#202](https://github.com/okostiukevych/CortexJ/issues/202)–[#207](https://github.com/okostiukevych/CortexJ/issues/207) |
| Tensor / Autograd | golden fixtures ≥25 ops, CPU + Vector backend conformance, shape/broadcast property tests, gradient suite, memory lifecycle, serialization, MLP demo | CPU, Vector and Autograd released in 1.0.4 | [#208](https://github.com/okostiukevych/CortexJ/issues/208)–[#217](https://github.com/okostiukevych/CortexJ/issues/217) |
| Train / PEFT | backend TCK (DJL + remote), E2E checkpoint/resume determinism, memory planner fail-early, explicit mixed-precision semantics, full provenance capture, fail-fast combos | maturity gate point-by-point | [#218](https://github.com/okostiukevych/CortexJ/issues/218)–[#224](https://github.com/okostiukevych/CortexJ/issues/224) |
| Research | card schema + store SPI + TCK, citations & rendering, benchmark-harness demo | ratified DoD of its own | [#225](https://github.com/okostiukevych/CortexJ/issues/225)–[#227](https://github.com/okostiukevych/CortexJ/issues/227) |

NN depends on the stable Tensor and Autograd 1.0.4 contract.

## Per-track work in the campaign

- **Data** — [ADR-040](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-040-data-promotion.md)
  covers materialized frames, seeded transforms and eight adapter suites.
  The v2 fingerprint requires the same ordered schema and logical rows.
  Tablesaw maps empty text to missing. General streaming APIs remain future work.
- **Experiments** — [ADR-041](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-041-experiments-promotion.md) covers the store SPI, local provider, v1 reads and v2 writes.
  Retention is unlimited by default. External trackers remain follow-ups.
- **Lab** — [ADR-042](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-042-lab-notebook-promotion.md) covers JShell sessions, the Jupyter 5.3 profile,
  rich displays, cooperative cancellation, environment manifests and Maven export.
  Follow-ups include more chart types,
  alternative kernels, dependency bootstrap, table paging, streaming output,
  live training metrics and audio. See the [complete list](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-042-lab-notebook-promotion.md#follow-ups).
- **Tensor / Autograd** — CPU and Vector pass the shared suite. [ADR-035](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-035-tensor-autograd-promotion.md)
  defines ownership, serialization and gradient behavior. LibTorch and HAT
  remain experimental.
- **Train** — [ADR-036](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-036-train-peft-promotion.md)
  records exact recovery for fixed CPU settings and deployment through Runtime.
  Distributed training, generic remote jobs and wider PyTorch interchange
  remain separate work.
- **Research** — [ADR-039](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-039-research-promotion.md)
  covers record-bound exports, store conformance and CPU/Vector gradients.
  Distributed execution and general PyTorch interchange remain separate.

## How progress is tracked

- The umbrella issue
  [#189](https://github.com/okostiukevych/CortexJ/issues/189) carries the
  gate-checklist of record; every promotion issue is a child of that checklist.
- AFK-labelled issues can be picked up and merged without human interaction; the
  `hitl`-labelled issues (six promotions plus two infrastructure decisions)
  require maintainer sign-off.
- This page is updated as phases land; the landing-page maturity labels change
  only at release time.

!!! info "Honesty policy"
    Graduation claims may not exceed what tests prove. Anything closed partially
    stays listed as follow-up in the promotion ADR and never enters the 1.0
    contract silently.
