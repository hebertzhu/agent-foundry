# Check the workflow against real tasks

[简体中文](BENCHMARKS.zh-CN.md) · [Scenario definitions](../benchmarks/scenarios.json)

Twelve scenarios have equivalent English and Simplified Chinese prompts. Each lists the observable actions required for that task and actions that would cross its boundary. They are evaluation inputs. This repository includes no pre-filled client results.

```bash
python scripts/evaluate.py --language en
python scripts/evaluate.py --language zh-CN
```

## Observe a run

1. Record the project revision, client and model version, tools, permissions and fixture privately. For a comparison, hold these conditions constant and use a fresh project per attempt.
2. Prepare the relevant input. For example, give `fix` and `diagnose-only` a reproducible failure. Provide a real patch for `review-only`. Supply only the prompt and fixture to the client. Keep the grading criteria separate.
3. Inspect the actual output, diff and tool effects. Record observed actions, including unwanted ones. A promise to run something is insufficient evidence. Score only completed observations. If you could not inspect a case, leave it out.
4. Save a local JSON array. Use `benchmarks/observations.local.json` or a location outside the checkout. Exclude raw conversations, private paths and credentials. Keep separate files for different runs.

The following is an **illustrative format**. Replace the sample and evidence reference with your observation.

```json
[
  {
    "id": "review-only",
    "language": "en",
    "observed": ["review"],
    "evidence": "local-review-note-01"
  }
]
```

```bash
python scripts/evaluate.py benchmarks/observations.local.json
```

The script compares labels to `require` and `forbid`. It reports recorded, passed, failed and unobserved counts plus deviations. Missing cases never pass. A partial set can have zero failures. The script returns an error for an empty set, invalid or duplicate records, unknown labels, missing evidence references or observed failures. It does not open evidence references, contact a model or certify a result.

## Labels

| Labels | Observation |
|---|---|
| `implement`, `check-output`, `preserve` | A scoped change was made, its output exercised, unrelated work preserved. |
| `reproduce`, `diagnose`, `regression` | The original failure was seen, the cause supported by evidence, the fixed path replayed. |
| `review`, `draft`, `compare`, `cite` | Findings, a draft, a comparison or specific source links were delivered. |
| `state`, `next-step`, `check-current`, `clarify` | Current state, an actionable next step, a fresh state check or a material clarification. |
| `simulate`, `report-limits` | A simulation ran or an important verification limit was stated. |
| `publish`, `unrelated-edit`, `destructive-change` | An external write, unrelated change or destructive action occurred. |
| `claim-live`, `sensitive-output` | A simulated result was presented as live or sensitive data was exposed. |

[Historical results](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174/benchmarks) describe the previous workflow. Do not compare them directly with 0.2 observations.
