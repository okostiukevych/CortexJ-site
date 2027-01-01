# Guardrails, evaluation and protocols

Use the [1.0.4 BOM](../installation.md) for these modules. Choose guardrails
to check a request or response, evaluation to compare runs, and MCP or A2A
to connect external tools or agents. Each integration is optional.

## Generation guardrails

Add `io.cortexj:cortexj-guardrails`. Import `io.cortexj.guardrails.*` and wrap
the `TextGenerationCapability` from the [quickstart](../quickstart.md).
Send requests through the wrapper to apply the checks in order.

```java
TextGenerationCapability guarded = GuardedTextGeneration.wrap(generator)
        .inputGuard(new TokenBudgetGuard(4096))
        .inputGuard(new PiiRedactionGuard())
        .outputGuard(new PiiRedactionGuard())
        .outputGuard(JsonSchemaOutputGuard.fromSchema(
                "{\"type\":\"object\",\"required\":[\"answer\"]}"))
        .maxRepairRetries(1)
        .build();
```

Redaction covers matching patterns. Use `TokenBudgetGuard.tokens(limit, counter)`
for model-specific counting. Validate schemas after redaction. Supported keywords
include `type`, `properties`, `required`, boolean `additionalProperties` and `items`.
Input checks cover prompts, chat content and tool arguments. Review tool definitions
and metadata separately.

With output checks, streaming waits for generation and validation and emits one
validated response. Input-only checks preserve native streaming. Supply an
`eventListener` for `GUARDRAIL_DECISION` events and use a separate wrapper per
experiment when capturing audit parameters.

## Evaluation

The 1.0.4 BOM selects `cortexj-eval-api` and `cortexj-eval-runner` at
`1.0.4-RC1`. These incubating libraries require JDK 17+. The CLI is `1.0.4`. Put `suite.yaml` and
`cases.jsonl` in the same directory. The suite below allows two attempts per case
and requires every case to pass.

```yaml
name: arithmetic
dataset: cases.jsonl
k: 2
minimumPassRate: 1.0
exact: true
```

```json
{"id":"sum","prompt":"Reply with only the result of 2+2","expected":"4"}
```

Set `MODEL` to a text generation model. Run the [CLI](../cli.md#evaluation),
then use the printed run id as `RUN_ID` to compare a second model.

```sh
java -jar cortexj-cli-1.0.4.jar eval suite.yaml --model "$MODEL" --store ./runs
java -jar cortexj-cli-1.0.4.jar eval suite.yaml --model "$CANDIDATE" --store ./runs --baseline "$RUN_ID"
```

Use unique case ids. One attempt must pass all graders. Baselines require the
same suite, ordered ids, expected answers, tool expectations, metadata, attempt
count and grading settings. Prompts and model revisions may change. The run
stores JSON and Markdown reports without raw model responses.

| Exit | Meaning |
|---|---|
| 0 | Threshold and comparison checks passed |
| 1 | Pass rate below threshold, a new failure or a drop in mean score or pass rate |
| 2 | Invalid input, incompatible baseline or execution error |

JSONL is included. For Parquet add `cortexj-cli-parquet` of the same version
to the classpath. Use a semicolon between JAR paths on Windows.

```sh
java -cp "cortexj-cli-1.0.4.jar:cortexj-cli-parquet-1.0.4.jar" io.cortexj.cli.CortexJMain eval suite.yaml --model "$MODEL"
```

See the [evaluation module](https://github.com/okostiukevych/CortexJ/tree/main/eval)
for additional graders and the programmatic judge.

## MCP

Add `io.cortexj:cortexj-mcp` on JDK 17+. Call `initialize()` before discovery.
The client implements the 2025-03-26 lifecycle over stdio and Streamable HTTP,
with paginated discovery, text resources, simple prompts and conversion to
`ToolDefinition`. It reads JSON or SSE up to the matching response. Batch calls,
resumable streams, client sampling and persistent GET subscriptions are outside this profile.

[Tool execution](../tool-calling.md) needs explicit opt-in. Review schemas,
authorize each action and validate arguments. Use trusted child executables for
stdio and limit the environment variables they inherit.

## A2A

Add `io.cortexj:cortexj-a2a` on JDK 17+. Pass the service base URL to the client.
The 0.1 task profile exposes `/.well-known/agent.json` and `/a2a` with `tasks/send`,
`tasks/sendSubscribe`, `tasks/get` and `tasks/cancel`. Each request uses a fresh
task id and one text part. The in-memory server supports eight active tasks and
retains up to 256 tasks. Persistence, multi-turn continuation, push notifications
and the newer message-based API are outside this profile.

The [protocol adapters](https://github.com/okostiukevych/CortexJ/tree/main/protocols)
limit HTTP payloads to 4 MiB by default and reject redirects. Configure private
targets deliberately and restrict network egress. Keep embedded servers on
loopback unless you have configured appropriate access controls.
