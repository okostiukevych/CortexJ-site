# Lab & Notebook

Lab is **incubating**. A full JDK 17 or later runs Java cells in JShell.
The optional Notebook adapter connects a Jupyter frontend to that session.
The kernel and renderers run entirely on the JVM.

## Choose the dependencies

Configure [CortexJ Maven](https://okostiukevych.github.io/CortexJ-maven/)
and import the [platform BOM](data.md#read-a-csv-and-split-the-rows).
For the published RC6 BOM, Lab and Notebook resolve to 1.0.4-RC1.
The corrections tracked in [#207](https://github.com/okostiukevych/CortexJ/issues/207)
are under development. Use a source build to test them.

- For JShell evaluation and display, add `io.cortexj:cortexj-lab-api`.
- For the kernel, add `io.cortexj:cortexj-notebook`. It includes Lab API.
- To create the Runtime platform in a cell, also add
  `io.cortexj:cortexj-starter-java17`. Select a provider and a model
  supported on your machine for generation.
- For local experiment storage, add `io.cortexj:cortexj-experiments-local`.

## Run Java in a session

The session inherits the host classpath. The example below requires Lab API
and the Java 17 starter. It checks whether Runtime is available without
downloading a model.

```java
import io.cortexj.lab.LabSession;

try (var lab = LabSession.create()) {
    var result = lab.eval("try (var platform = io.cortexj.CortexJ.builder()"
            + ".offlineMode(true).build()) { System.out.println(platform.models() != null); }");
    if (result.hasErrors()) throw new IllegalStateException(result.errors().toString());
    System.out.println(result.stdout());
}
```

Use `SnippetResult.value()` for the final expression, `stdout()` and
`stderr()` for captured output, and `errors()` for diagnostics. Release
model handles and the platform when you finish using them.

## Display data and charts

In a Java cell, pass a [Frame](data.md) to
`io.cortexj.lab.Displayable.table(frame).toWireToken()`.
The source build includes an escaped HTML table and a plain text fallback.
The following standalone cell renders a matrix as SVG.

```java
io.cortexj.lab.ChartRenderer.matrixHeatmapSvg("Weights", new double[][]{{0.1, 0.9}}).toWireToken()
```

The host can queue a completed run's metrics with
`lab.display(ChartRenderer.experimentChartSvg(record))` before execution.
Use numeric samples. The source build limits inline display content to
1 MiB. Only run trusted notebooks and render trusted raw HTML or SVG.

## Capture and export

`lab.describeEnvironment()` describes the host at session creation.
Use `lab.captureManifest().toJson()` for the versioned record. With an
open [Experiments](experiments.md) run, `LabSession.create(run)` attaches
`environment-manifest.json` to the run. Close the session before the run.

```java
try (var lab = io.cortexj.lab.LabSession.create()) {
    var result = lab.eval("int count = 21; count * 2");
    if (result.hasErrors()) throw new IllegalStateException(result.errors().toString());
    lab.exportProjectSkeleton(java.nio.file.Path.of("demo"), "demo");
}
```

Review the files, configure the CortexJ Maven repository for the generated
project or install the matching source build, then run
`mvn -f demo/pom.xml test`. The test executes the exported program.
Use a fresh directory and an explicit Java cell list for snippets that
depend on excluded cells, JShell temporaries or custom dependencies.

## Connect a frontend

Start `JupyterKernel` with the session, a nonempty private UTF-8 key and
loopback ports. Use `-1` for ephemeral ports. Call `start()`, then
`writeConnectionFile(privateDirectory)`. Connect an existing Jupyter
client with that file and remove it after use. Closing the kernel also
closes its session. The host owns the connection file and directory.

The [kernel profile](https://github.com/okostiukevych/CortexJ/blob/main/lab/README.md)
covers Jupyter 5.3 execution, completion, output, cooperative interrupt
and shutdown. Native calls may need process isolation. Interactive stdin
and automatic frontend installation remain outside this profile.
