# Installation

CortexJ ships as a Maven BOM plus one starter per supported LTS line. The starter
matches your JVM at bootstrap: using a starter built for a newer JVM fails fast with
an actionable diagnostic, and the business code stays identical across all five.

## Requirements

- JDK 8, 11, 17, 21 or 25 — any supported distribution.
- For local GGUF execution you need [llama.cpp](concepts/runtimes.md#llamacpp)
    (`llama-server` binary).
- For ONNX embeddings the bundled ONNX Runtime (CPU execution provider) is enough —
    nothing extra to install.

## 1. Add the CortexJ repository

CortexJ artifacts are published to the CortexJ Maven repository (GitHub Pages).
Until the platform reaches Maven Central the coordinates stay `io.cortexj` — you
only need the repository block:

```xml
<repositories>
    <repository>
        <id>cortexj</id>
        <url>https://okostiukevych.github.io/CortexJ-maven/</url>
    </repository>
</repositories>
```

Read the [1.0.4 release notes](release-notes.md) and [migration guide](migration.md).
The BOM selects Experiments and Lab 1.0.5. Eval remains at 1.0.4-RC1.

!!! tip "JitPack alternative"
    The same tag is built by JitPack under the `com.github.okostiukevych.CortexJ`
    group id. There the BOM does not apply (JitPack rewrites the modules'
    coordinates but not the BOM's managed entries), so the version is named
    explicitly:

    ```xml
    <repository>
        <id>jitpack.io</id>
        <url>https://jitpack.io</url>
    </repository>
    <dependency>
        <groupId>com.github.okostiukevych.CortexJ</groupId>
        <artifactId>cortexj-starter-java21</artifactId>
        <version>1.0.4</version>
    </dependency>
    ```

## 2. Add the BOM

```xml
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
```

## 3. Pick your starter

| Starter | JVM |
|---|---|
| `cortexj-starter-java8` | 8 |
| `cortexj-starter-java11` | 11 |
| `cortexj-starter-java17` | 17 |
| `cortexj-starter-java21` | 21 |
| `cortexj-starter-java25` | 25 |

```xml
<dependency>
    <groupId>io.cortexj</groupId>
    <artifactId>cortexj-starter-java21</artifactId>
</dependency>
```

!!! warning "Starter/JVM mismatches fail fast"
    Running, for example, the Java 25 starter on a Java 8 JVM fails with
    `CORTEXJ-CONF-0002` and the exact remediation: *replace with
    `cortexj-starter-java8`*.

## What each LTS line changes

The shared modules (`cortexj-api`, `cortexj-core`, planner, repositories, providers)
compile to Java 8 bytecode, so the full platform boots on a real JDK 8. Everything
LTS-specific lives behind the `PlatformModule` SPI:

- **Java 8** — the complete core: model resolution, cache, planner, lockfiles,
    air-gap bundles, ONNX embeddings, OpenAI-compatible remote runtimes, streaming.
- **Java 21+** — the platform module uses virtual threads for I/O orchestration
    (downloads, remote calls) behind the same API.
- **Java 11+** — add `cortexj-streaming-flow` for `Flow.Publisher`.
- **Java 17+** — Spring AI, Spring Boot, LangChain4j, evaluation and protocol
    adapters are separate modules. Check the [platform overview](platform/index.md)
    for the JDK requirements of each track.

## The CLI jar

The shaded `cortexj-cli` jar runs unchanged on Java 8 through 25 and reports the
detected JVM:

```bash
curl -fLO https://okostiukevych.github.io/CortexJ-maven/io/cortexj/cortexj-cli/1.0.4/cortexj-cli-1.0.4.jar
java -jar cortexj-cli-1.0.4.jar doctor
```

See the [CLI reference](cli.md) for the full command set.

## Next steps

- [Quickstart](quickstart.md) — run your first generation.
- [Configuration](concepts/configuration.md) — builder, system properties,
    environment variables.
