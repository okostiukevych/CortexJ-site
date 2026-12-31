# Data 1.0.4

Build an ordered, typed dataset on JDK 17+ and check that a second reader
sees the same schema and values. [Data 1.0.4](https://github.com/okostiukevych/CortexJ/releases/tag/data-1.0.4)
is stable for materialized frames, seeded row transformations and the eight
adapters described below. [ADR-040](https://github.com/okostiukevych/CortexJ/blob/main/docs/adr/ADR-040-data-promotion.md)
defines the contract and the v2 fingerprint format.

## Read a CSV and split the rows

Add [CortexJ Maven](https://okostiukevych.github.io/CortexJ-maven/) to your
project. Import the BOM once and select the adapters you need. Each adapter
brings in `cortexj-data-api`. For a single dependency you can also pin
`io.cortexj:cortexj-data-csv:1.0.4` directly.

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
      <version>1.0.4-RC6</version>
      <type>pom</type>
      <scope>import</scope>
    </dependency>
  </dependencies>
</dependencyManagement>
<dependencies>
  <dependency>
    <groupId>io.cortexj</groupId>
    <artifactId>cortexj-data-csv</artifactId>
  </dependency>
</dependencies>
```

Save this example as `Ratings.java`. It writes three ratings to a temporary
file, reads them as a frame and makes a repeatable train/test split.

```java
import io.cortexj.data.Fingerprint;
import io.cortexj.data.FrameDataset;
import io.cortexj.data.csv.CsvFrame;
import java.nio.file.Files;

public class Ratings {
    public static void main(String[] args) throws Exception {
        var path = Files.createTempFile("ratings", ".csv");
        try {
            Files.writeString(path, "id,stars,note\n1,5,helpful\n2,4,\n3,3,\"\"\n");
            var frame = CsvFrame.read(path);
            var split = new FrameDataset(frame).split(0.67, 42L);
            System.out.println(frame.schema().types());
            System.out.println(split.train().count() + " / " + split.test().count());
            System.out.println(Fingerprint.ofFrame(frame));
        } finally {
            Files.deleteIfExists(path);
        }
    }
}
```

The first two lines are `[LONG, LONG, STRING]` and `2 / 1`. The third is
the frame fingerprint. The second rating has a missing note. The third has
an empty string. You can inspect either cell with `frame.column("note").get(i)`
using a zero-based index.

## Choose an adapter

| Artifact | What to expect |
| --- | --- |
| `cortexj-data-csv` | Comma-separated UTF-8 with a header. Quoted empty text differs from a bare empty field. |
| `cortexj-data-json` | One flat JSON object per line. Use `JsonLinesFrame.readText` for padded identifiers. Nested objects and arrays are unsupported. |
| `cortexj-data-jdbc` | Parameterized queries and result sets. Order the rows explicitly. DECIMAL and NUMERIC preserve scale as text, binary data uses hex and BIT uses digit text. |
| `cortexj-data-parquet` | Flat primitive fields. DECIMAL reads as exact text. Unsupported logical annotations, nested and repeated fields fail on read. |
| `cortexj-data-arrow` | IPC files and streams. Read dictionary values per batch, widen Float16 to DOUBLE and preserve UInt64 as unsigned decimal text. Writers emit plain vectors. |
| `cortexj-data-duckdb` | Local CSV, JSONL, Parquet, trusted SQL and native Arrow callbacks. Keep the input file unchanged until the read or callback completes. |
| `cortexj-data-tablesaw` | Import tables or CSV. Tablesaw treats empty text as missing. |
| `cortexj-data-tribuo` | Import a dataset as numeric features and a final output column. Absent sparse features stay missing. |

For Arrow on the classpath, use `--add-opens=java.base/java.nio=ALL-UNNAMED`
when required. DuckDB needs native support. On recent JDKs, allow native
access for trusted dependencies as appropriate for your deployment.
Consume borrowed readers inside the callback. Materializing a frame copies
its values. Exact recovery from a text file can require another scan and
additional memory for the frame and IPC stream.

## Compare runs and migrate from RC1

The v2 fingerprint covers ordered column names and types, row count and
ordered cell values. Files with different bytes can describe the same
frame. Compare the inferred schema before comparing fingerprints. Use
`Frame.select` to set column order and an explicit SQL `ORDER BY` for rows.
Dropping every column still preserves the number of rows.

- Reimport affected RC1 sources, including Arrow dictionaries and Float16
  values. Recompute v2 fingerprints from the original data and schema.
  Preserve historical records with their algorithm version. Both formats
  use 64 hex digits.
- Use `BigDecimal` on the exact decimal strings when you need arithmetic.
  CSV and JSONL keep signed integral columns as LONG when possible.
  Mixed numeric columns that would become DOUBLE stay text when a
  magnitude reaches 2⁵³. DuckDB recovers only affected floating columns.
- Keep the ordered inputs and seed with each [experiment](experiments.md).
  `FrameDataset.batches(n)` and seeded splits preserve the schema. A
  `DataSource<T>` returns a `Dataset<T>` from `read()`. For custom row
  sources, wrap a typed frame in `FrameDataset`.

The [Data guide](https://github.com/okostiukevych/CortexJ/blob/main/data/README.md)
lists migration details and memory costs. General streaming interfaces and
distributed execution are outside this release.

![A typed table, chart and dataset fingerprint in a Lab session](../img/screenshot-data-lab.png)

Continue with [training](training.md) or [Lab notebooks](lab.md).
