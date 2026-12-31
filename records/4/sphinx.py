"""Audit the recorded Sphinx checks and paired totals, without executing upstream code."""
import hashlib
import json
import re
import statistics
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
EMPTY = hashlib.sha256(b"").hexdigest()
USAGE = ("input", "cached", "output")
COUNTS = ("passed", "failed", "skipped")


def values(row, keys):
    assert set(row) == set(keys)
    assert all(type(n) is int and n >= 0 for n in row.values())
    return [row[k] for k in keys]


def audit(task, row):
    name = row["route"]
    assert row["base"] == task["base"]
    assert type(row["tools"]) is int and row["tools"] >= 0
    checks = {c["round"]: c for c in row["checks"]}
    assert len(checks) == len(row["checks"])
    original = task["calibration"]["base"]
    reference = task["calibration"]["reference"]
    assert original == [reference[0] - 1, 1, reference[2]] and not reference[1]
    if name == "flash-off":
        assert "baseline" not in row and 0 not in checks
    else:
        initial = row["baseline"]
        assert initial["status"] == "failed" and initial["checked"] == initial["total"] == 1
        check = checks.pop(0)
        assert check["kind"] == "baseline" and check["code"] == initial["code"] == 1
        assert check["counts"] == initial["counts"] and values(check["counts"], COUNTS) == original
    attempts = row["attempts"]
    assert 1 <= len(attempts) <= 2
    assert sum(h["ms"] for h in attempts) <= row["ms"]
    usage = Counter()
    for i, h in enumerate(attempts, 1):
        assert h["round"] == i and h["ms"] >= 0 and type(h["early"]) is bool
        assert h["early"] == ("stop" in h)
        assert h.get("stop") in (None, "turn-limit", "output-limit", "edit-limit")
        assert re.fullmatch("[a-f0-9]{64}", h["hash"])
        level = {"flash-off": "off", "flash-high": "high", "flash-retry": "off" if i == 1 else "high"}
        assert h["thinking"] == level.get(name)
        if i > 1:
            prev = attempts[i-2]
            assert prev["status"] == "failed" or (prev["status"] == "error" and name == "flash-retry")
        inp, cached, _ = values(h["usage"], USAGE)
        assert cached <= inp
        usage.update(h["usage"])
        if h["status"] == "error":
            assert h["early"] and i not in checks
            continue
        c = checks.pop(i)
        assert h["status"] in ("passed", "failed")
        assert c["kind"] == "check" and c["duration"] >= 0
        if c.get("rejection"):
            assert c["rejection"] == "scope" and c["code"] == 1 and "counts" not in c
            assert row.get("reminders") is not None and h["status"] == "failed"
            assert row["row"] == 416 and name == "flash-retry"
            continue
        passed, failed, skipped = values(c["counts"], COUNTS)
        assert passed + failed == reference[0] and skipped == reference[2]
        assert (c["code"] == 0) == (not failed)
        assert (h["status"] == "passed") == (not failed and h["hash"] != EMPTY)
        if "comparison" in c:
            regressed, recovered, unresolved = values(
                c["comparison"], ("regressed", "recovered", "unresolved")
            )
            assert name != "flash-off" and recovered + unresolved <= 1
            assert regressed + unresolved <= failed
    assert not checks and row["status"] == attempts[-1]["status"]
    assert row["patch"] == attempts[-1]["hash"]
    assert bool(row["files"]) == (row["patch"] != EMPTY)
    fits = all(re.fullmatch(r"sphinx/[\w/]+\.py", path) for path, _, _ in row["files"])
    assert fits == (not any(c.get("rejection") for c in row["checks"]))
    if "reminders" in row:
        seen = set()
        for n, left, wrote in row["reminders"]:
            assert 1 <= n <= len(attempts) and left in (3, 16)
            assert type(wrote) is bool and (left == 3 or not wrote)
            assert (n, left) not in seen
            seen.add((n, left))
    assert row["verified"] == (row["patch"] if row["status"] == "passed" else None)
    assert values(row["usage"], USAGE) == [usage[k] for k in USAGE]


def recount(recheck=False):
    if not __debug__:
        raise RuntimeError("Run without -O so assertions are enabled")
    manifest = (HERE / "sphinx-set.json").read_bytes().replace(b"\r\n", b"\n")
    spec = json.loads(manifest)
    data = json.loads((HERE / ("sphinx-recheck.json" if recheck else "sphinx.json")).read_bytes())
    assert data["revision"] == ("66a5bab" if recheck else "a89ff02")
    print("\nDevelopment recheck" if recheck else "First evaluation", data["revision"])
    assert data["manifestSHA256"] == hashlib.sha256(manifest).hexdigest()
    order = spec["routes"]
    assert order == ["flash-off", "flash-retry", "flash-high", "gateway-astra", "codex"]
    routes = order[:3] if recheck else order
    tasks = spec["tests"]
    assert [t["row"] for t in tasks] == [410, 411, 415, 416, 417, 421, 422]
    expected = []
    for i, t in enumerate(tasks):
        offset = i % len(order)
        assert t["order"] == order[offset:] + order[:offset]
        expected.extend((t, r) for r in t["order"] if r in routes)
    records = data["records"]
    for (task, route), row in zip(expected, records, strict=True):
        assert (row["row"], row["route"]) == (task["row"], route)
        assert ("reminders" in row) == recheck
        audit(task, row)
    print("route          n first final high     input    cached  output    ms/med   total ms")
    passed = {}
    for route in routes:
        group = [r for r in records if r["route"] == route]
        passed[route] = {r["row"] for r in group if r["status"] == "passed"}
        first = sum(r["attempts"][0]["status"] == "passed" for r in group)
        high = sum(h["thinking"] == "high" for r in group for h in r["attempts"])
        inp, cached, out = (sum(r["usage"][k] for r in group) for k in USAGE)
        ms = [r["ms"] for r in group]
        print(f"{route:14}{len(group):2}{first:6}{len(passed[route]):6}{str(high) if route.startswith('flash-') else '-':>5}"
              f"{inp:10}{cached:10}{out:8}{statistics.median(ms):10}{sum(ms):11}")
    for task in tasks:
        print(task["row"], "passed", ", ".join(r for r in routes if task["row"] in passed[r]))
    attempts = [h for r in records for h in r["attempts"]]
    print(len(records), "runs,", len(attempts), "attempts,",
          sum(len(r["checks"]) for r in records), "checks,",
          dict(Counter(h["stop"] for h in attempts if h["early"])), "early stops,",
          sum(h["early"] and h["status"] == "passed" for h in attempts), "verified despite stops")


    if recheck:
        print(sum(len(r["reminders"]) for r in records), "reminders,",
              sum(c.get("rejection") == "scope" for r in records for c in r["checks"]), "scope rejections")
    return passed


if __name__ == "__main__":
    initial = recount()
    repeated = recount(True)
    for name, new in repeated.items():
        print(name, "gained", sorted(new - initial[name]), "lost", sorted(initial[name] - new))
