# API stability

CortexJ follows semantic versioning. The Runtime contract surface is split into four tiers,
with the boundary between them enforced by JPMS module boundaries and the `jpms`
build profile (multi-release module-info jars).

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
1.0.3. Tensor has its own published baseline, 1.0.4. All six Tensor artifacts
participate in the binary check, including the experimental LibTorch bridge.
The provider guarantees above apply to CPU and Vector.

```sh
mvn -B -Pcompat verify -pl api,spi,model,planner,tensor/autograd,tensor/tensor-vector,tensor/tensor-libtorch,tck/tensor -am \
  -Dcortexj.compat.skip=false -Dcortexj.api.baseline=1.0.3
```

CI also removes `Tensor.isView()` from a disposable copy and requires
japicmp to report `METHOD_REMOVED`.

## What may change

- Internal packages and implementation details (module-info exports keep them
    encapsulated).
- Experimental SPI until promoted.
- Anything behind JDK profiles (platform modules) as long as the shared contract and
    the `PlatformModule` SPI stay stable.
