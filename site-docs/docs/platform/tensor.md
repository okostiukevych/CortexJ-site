# Tensor & Autograd

[Tensor and Autograd 1.0.4](https://github.com/okostiukevych/CortexJ/releases/tag/tensor-1.0.4)
is stable for dense row-major F32 tensors on CPU with JDK 21 or newer.
[ADR-035](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-035-tensor-autograd-promotion.md)
records the scope and verification results.

## Maven setup

Use the [CortexJ Maven repository](https://okostiukevych.github.io/CortexJ-maven/).
Pin `io.cortexj:cortexj-tensor-cpu:1.0.4` and `io.cortexj:cortexj-autograd:1.0.4`.
Both bring in `cortexj-tensor-api`. The optional `cortexj-bom:1.0.4-RC7`
selects Data, Experiments, Lab, Tensor, Train and Research 1.0.4 alongside the unchanged 1.0.4-RC1 tracks.

## Differentiate a square

For a scalar input of 2, the derivative of its square is 4.

```java
import io.cortexj.autograd.Autograd;
import io.cortexj.tensor.Shape;
import io.cortexj.tensor.cpu.CpuBackend;

class Square {
    public static void main(String[] args) {
        var ag = new Autograd(new CpuBackend());
        var x = ag.variable(new double[]{2}, Shape.of(1));
        try (var input = x.data()) {
            var loss = ag.mul(x, x);
            try (var output = loss.data()) {
                ag.backward(loss);
                System.out.println(x.grad()[0]); // 4.0
                ag.clearTape();
            }
        }
    }
}
```

Repeated backward passes accumulate leaf gradients. Call `x.zeroGrad()` to
start a fresh accumulation window. Keep saved tensors open and unchanged
until the last pass. A write through a view can invalidate the graph.
Autograd reports `CORTEXJ-TENSOR-0006` before changing gradients.
Recompute the forward pass after updating the weights.

## Backends and ownership

| Backend | Status | Setup |
| --- | --- | --- |
| CPU | Stable | Pure Java reference implementation |
| Vector | Stable | Add `io.cortexj:cortexj-tensor-vector:1.0.4`, use `io.cortexj.tensor.vector.VectorBackend` and pass `--add-modules jdk.incubator.vector` to the compiler and JVM |
| LibTorch | Experimental | Native bridge, [qualification pending](https://github.com/okostiukevych/CortexJ/issues/288) |
| HAT | Experimental | [GPU research proposal](https://github.com/okostiukevych/CortexJ/issues/273) |

CPU and Vector implement the same `TensorBackend` contract. Vector uses
SIMD for matrix multiplication and sum. The shared test suite is available
as `io.cortexj:cortexj-tensor-tck:1.0.4` in test scope.

Close every ordinary result. Slices, reshapes and same-device transfers
share storage with independent lifetimes. A detached variable borrows the
original handle. Use `toArray()` to get a copy.
See the [ownership guide and numerical tolerances](https://github.com/okostiukevych/CortexJ/blob/main/tensor/README.md)
for details on broadcasting, saved values and CJTENSOR v1.

## NN modules

The [Research and NN 1.0.4](research.md) module `cortexj-nn` provides the module API — parameter registration, reusable layers,
state-dict round-trip, train/eval mode:

- `Linear` — the dense layer with weight and bias parameters.
- **sharded linear** — local column and row sharding checks.
- **pipeline** — composition only. Distributed scheduling is outside the contract.
- **authoring custom modules in user code** — `ModuleAuthoringTest` implements a
    custom attention-style scoring module with parameters, state-dict
    round-trip and train/eval mode *without any framework changes*.

## Next steps

- [Training & PEFT](training.md) — what this math stack serves.
- [Data](data.md) — batching before the math.
- [The Runtime](../index.md) — where trained adapters deploy.
