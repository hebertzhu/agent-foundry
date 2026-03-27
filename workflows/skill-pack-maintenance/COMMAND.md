# Skill Pack Maintenance

## Use when

- a public skill changed
- a pack manifest changed
- a skill description changed enough to affect routing or benchmark cases

## Recommended sequence

```bash
python scripts/maintenance_doctor.py --changed-skill planning-with-files
python scripts/benchmark_doctor.py
python scripts/release_doctor.py
```

Then manually review the linked surfaces:

- `catalog/skills-catalog.json`
- `catalog/packs.json`
- `docs/BENCHMARKS.md`
- `README.md`

## Output standard

Always call out:

- which downstream packs are affected
- whether benchmark suites or sample runs need refresh
- whether the README or comparison docs need wording updates
