# Release Evidence Check

## Use when

- a public repo change is about to be called “ready”
- a pack install path changed
- release notes need fresh proof instead of stale claims

## Recommended sequence

```bash
python scripts/release_doctor.py
python scripts/benchmark_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --dry-run
python scripts/install_pack.py --host cursor --pack product-design --target . --dry-run
python scripts/install_pack.py --host gemini-cli --pack skill-authoring --target . --dry-run
```

## Output standard

Always summarize:

- release doctor status
- benchmark doctor status
- host install or export dry-run status
- whether benchmark reports were refreshed in the same change set
