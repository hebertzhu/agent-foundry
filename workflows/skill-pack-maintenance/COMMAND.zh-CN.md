# Skill Pack Maintenance

## 什么时候用

- 某个 public skill 被修改了
- 某个 pack manifest 被修改了
- skill 描述变化已经足以影响路由或 benchmark cases

## 推荐流程

```bash
python scripts/maintenance_doctor.py --changed-skill planning-with-files
python scripts/benchmark_doctor.py
python scripts/release_doctor.py
```

然后手动检查这些关联面：

- `catalog/skills-catalog.json`
- `catalog/packs.json`
- `docs/BENCHMARKS.md`
- `README.md`

## 输出标准

至少要说明：

- 受影响的下游 packs 有哪些
- benchmark suites 或 sample runs 是否需要刷新
- README 或 comparison docs 是否需要同步改口径
