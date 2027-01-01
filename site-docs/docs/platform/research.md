# Research and NN

[Research and NN 1.0.4](https://github.com/okostiukevych/CortexJ/releases/tag/research-1.0.4)
is stable on JDK 21+. Use Research to share an experiment that another
application can verify and replay. Use NN to restore local model parameters
and run layers on [CPU or Vector](tensor.md).

## Install from Maven

Add these sections to a Maven project targeting Java 21 or later.
The [BOM](https://okostiukevych.github.io/CortexJ-maven/io/cortexj/cortexj-bom/1.0.4/cortexj-bom-1.0.4.pom)
selects Research, NN, Data, Tensor and Train 1.0.4 plus Experiments and Lab 1.0.5. You can omit the NN
and CPU dependencies for a cards-only application.

```xml
<repositories>
  <repository>
    <id>cortexj</id>
    <url>https://okostiukevych.github.io/CortexJ-maven/</url>
  </repository>
</repositories>
<dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>io.cortexj</groupId>
      <artifactId>cortexj-bom</artifactId>
      <version>1.0.4</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>
<dependencies>
  <dependency>
    <groupId>io.cortexj</groupId>
    <artifactId>cortexj-research</artifactId>
  </dependency>
  <dependency>
    <groupId>io.cortexj</groupId>
    <artifactId>cortexj-nn</artifactId>
  </dependency>
  <dependency>
    <groupId>io.cortexj</groupId>
    <artifactId>cortexj-tensor-cpu</artifactId>
  </dependency>
</dependencies>
```

## Read an experiment

This example reads the scalar benchmark archive. The recorded input
`input.txt` contains `2`. Recomputing the square should reproduce `4`.

```java
import io.cortexj.research.ExperimentBundleExporter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

public final class Replay {
    public static void main(String[] args) throws Exception {
        var path = Path.of(args[0]);
        if (!ExperimentBundleExporter.verify(path)) {
            throw new IllegalArgumentException("Archive integrity check failed");
        }
        var run = ExperimentBundleExporter.load(path);
        int x = Integer.parseInt(new String(run.artifact("input.txt"), StandardCharsets.UTF_8));
        String expected = run.experimentCard().metrics().get("result");
        if (!Integer.toString(Math.multiplyExact(x, x)).equals(expected)) {
            throw new IllegalStateException("Result differs from the recorded metric");
        }
        System.out.println(expected);
    }
}
```

For attribution, call `verify(path, trustedRecord)` with an independently
obtained `ExperimentRecord` before accepting a result. A successful
`verify(path)` checks internal integrity only. A v1 archive supports
integrity checks but cannot prove which run produced it. For new exports,
use `Cards.ExperimentBundle.recorded(record, modelCard, datasetCard)`.
The [workflow test](https://github.com/okostiukevych/CortexJ/blob/main/research/research/src/test/java/io/cortexj/research/ResearchWorkflowTest.java)
shows how to capture inputs, metrics and a run record together.

## Migrate cards and parameters

- Model, dataset and experiment cards use schema v1. Use nonblank model
  IDs. `FileCardStore` keeps the old filename readable until an encoded
  replacement exists. Back up the directory before switching writers.
  Older clients cannot see new encoded writes.
- For multiple state entries, allocate a distinct owning tensor with tracked
  mutations for each parameter. Views, repeated handles and untracked buffers
  are rejected. Keep tensors alive and prevent concurrent writes through
  snapshot and restore. Validation errors preserve weights and gradients.
- Use a provisioned container host for untrusted workloads. A checksum
  cannot make code safe to run. See the [worker setup and migration guide](https://github.com/okostiukevych/CortexJ/blob/main/research/README.md).

[ADR-039](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-039-research-promotion.md)
limits sharding to local computations. Distributed scheduling, GPU execution
and general PyTorch interchange remain separate work.
