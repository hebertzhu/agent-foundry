"""Check both Flash paths, keeping mid-round verification separate from retries."""
from collections import Counter
from pathlib import Path
import json
import re
import runpy
from statistics import median

HERE = Path(__file__).resolve().parent
# Load the sibling audit by path. No external package named xarray is required.
audit = runpy.run_path(str(HERE / "xarray.py"))
ROUTES = ("regular", "early")


def verify(task, run):
    first = run["attempts"][0]
    assert run["route"] in ROUTES
    assert not run.get("newFiles") and not any(c.get("rejection") for c in run["checks"])
    checks = run["checks"]
    probe = run.get("earlyResult")
    extra = [c for c in checks if c.get("early")]
    if probe:
        assert run["route"] == "early" and len(extra) == 1
        assert checks[1] == extra[0] and extra[0]["kind"] == "check" and extra[0]["round"] == 1
        assert 5 <= probe["turns"] < 32 and re.fullmatch(r"[a-f0-9]{64}", probe["hash"])
        _, failed, _ = audit["counts"](extra[0], task)
        if probe["status"] == "passed":
            assert not failed and not first["early"] and len(checks) == 2
            assert first["status"] == "passed" and first["hash"] == probe["hash"] == run["verified"]
        else:
            assert failed and probe["status"] == "failed"
            assert len(checks) >= 3 and checks[2]["round"] == 1 and not checks[2].get("early")
            checks = [checks[0], *checks[2:]]
    else:
        assert not extra
    # Both arms use exactly the same baseline and reasoning settings.
    audit["verify"](task, dict(run, route="flash-reproduce", checks=checks))


def main():
    digest, tasks = audit["source"]()
    data = json.loads((HERE / "xarray-early.json").read_bytes())
    assert data["manifestSHA256"] == digest and data["revision"] == "b70d396"
    planned = [(task, name) for i, task in enumerate(tasks) for name in (ROUTES[::-1] if i % 2 else ROUTES)]
    records = data["records"]
    for (task, name), run in zip(planned, records, strict=True):
        assert run["route"] == name
        verify(task, run)

    print("route n first passed probes directPass laterPass tools medianMs totalMs input cached output")
    passed = {}
    groups = {}
    for name in ROUTES:
        group = groups[name] = {v["row"]: v for v in records if v["route"] == name}
        results = list(group.values())
        passed[name] = {q["row"] for q in results if q["status"] == "passed"}
        triggered = [q for q in results if q.get("earlyResult")]
        ok = {q["row"] for q in triggered if q["earlyResult"]["status"] == "passed"}
        left = {q["row"] for q in triggered} - ok
        print(name, len(results), sum(q["attempts"][0]["status"] == "passed" for q in results),
              len(passed[name]), len(triggered), sorted(ok), sorted(left & passed[name]),
              sum(q["tools"] for q in results), median(q["ms"] for q in results),
              sum(q["ms"] for q in results), *(sum(v["usage"][k] for v in results) for k in audit["USAGE"]))
    for name, other in (ROUTES, ROUTES[::-1]):
        print(name, "only", sorted(passed[name] - passed[other]))
    print("shared passes", len(passed["regular"] & passed["early"]),
          "neither passed", len(tasks) - len(passed["regular"] | passed["early"]))
    print("row regular early probe turn regularMs earlyMs samePatch")
    for task in tasks:
        a, b = (groups[name][task["row"]] for name in ROUTES)
        event = b.get("earlyResult", {})
        print(task["row"], a["status"], b["status"], event.get("status", "-"), event.get("turns", "-"),
              a["ms"], b["ms"], bool(a.get("files")) and a["patch"] == b["patch"])
    attempts = [h for v in records for h in v["attempts"]]
    print(len(records), "runs,", len(attempts), "attempts,", sum(len(v["checks"]) for v in records),
          "checks,", dict(Counter(h["stop"] for h in attempts if h["early"])), "interruptions,",
          sum(bool(h.get("usageUnknown")) for h in attempts), "unknown usage")


if __name__ == "__main__":
    main()
