"""Recount saved checks for the 11 xarray issues. No network or upstream code."""
import argparse
from collections import Counter
from pathlib import Path
from statistics import median
import hashlib
import json
import re

HERE = Path(__file__).resolve().parent
EMPTY = hashlib.sha256(b"").hexdigest()
USAGE = ("input", "cached", "output")
ROUTES = ["flash-off", "flash-reproduce", "flash-retry", "flash-high", "gateway-astra", "codex"]


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def usage(row):
    stats = row["usage"]
    assert set(stats) == set(USAGE) and stats["cached"] <= stats["input"]
    assert all(type(k) is int and k >= 0 for k in stats.values())
    return Counter(stats)


def counts(check, task):
    actual = check["counts"]
    passed, failed, skipped = (actual[k] for k in ("passed", "failed", "skipped"))
    assert all(type(n) is int and n >= 0 for n in (passed, failed, skipped))
    ref = task["calibration"]["reference"]
    assert passed + failed == ref[0] and skipped == sum(ref[2:])
    assert check["code"] == int(bool(failed)) and check["duration"] >= 0
    return [passed, failed, skipped]


def verify(task, run):
    route = run["route"]
    assert task["row"] == run["row"] and run["base"] == task["base"]
    assert all(type(run[k]) is int and run[k] >= 0 for k in ("blocked", "tools", "ms"))
    base = task["calibration"]["base"]
    tests = iter(run["checks"])
    if route == "flash-off":
        assert "baseline" not in run
    else:
        before = run["baseline"]
        check = next(tests)
        assert before["status"] == "failed" and before["checked"] == before["total"] == 1
        assert check["kind"] == "baseline" and not check["round"] and check["code"] == before["code"] == 1
        assert check["counts"] == before["counts"] and counts(check, task) == [*base[:2], sum(base[2:])]
    sequence = run["attempts"]
    assert 1 <= len(sequence) <= 2 and sum(a["ms"] for a in sequence) <= run["ms"]
    total = Counter()
    for i, trial in enumerate(sequence, 1):
        assert trial["round"] == i and trial["ms"] >= 0
        assert type(trial["early"]) is bool and trial["early"] == ("stop" in trial)
        assert trial.get("stop") in (None, "turn-limit", "output-limit", "time-limit", "edit-limit")
        assert re.fullmatch(r"[a-f0-9]{64}", trial["hash"])
        first = sequence[0]
        if i > 1:
            assert first["status"] == "failed" or (
                first["status"] == "error" and route == "flash-retry"
            )
        if route.startswith("flash-"):
            high = route == "flash-high" or (route == "flash-retry" and i == 2)
            assert trial["thinking"] == ("high" if high else "off")
        else:
            assert trial["thinking"] is None
        u = usage(trial)
        assert (not any(u.values())) == bool(trial.get("usageUnknown"))
        total.update(u)
        if trial["status"] == "error":
            assert trial["early"]
            continue
        check = next(tests)
        assert check["kind"] == "check" and check["round"] == i
        _, failed, _ = counts(check, task)
        assert trial["status"] in ("failed", "passed")
        assert (trial["status"] == "passed") == (not failed and trial["hash"] != EMPTY)
        if "comparison" in check:
            delta = check["comparison"]
            assert route != "flash-off"
            assert all(type(k) is int and k >= 0 for k in delta.values())
            assert delta["recovered"] + delta["unresolved"] <= base[1]
            assert delta["regressed"] + delta["unresolved"] <= failed
    assert next(tests, None) is None
    assert run["status"] == sequence[-1]["status"] and run["patch"] == sequence[-1]["hash"]
    assert total == usage(run)
    assert bool(run["files"]) == (run["patch"] != EMPTY)
    paths = {name for name, _, _ in run["files"]}
    assert len(paths) == len(run["files"])
    for name, added, removed in run["files"]:
        assert re.fullmatch(r"xarray/(?!tests/)[\w/]+\.py", name)
        assert added >= 0 and removed >= 0
        if name in run.get("newFiles", []):
            assert not removed
    assert set(run.get("newFiles", [])) <= paths
    assert run["verified"] == (run["patch"] if run["status"] == "passed" else None)
    seen = set()
    for i, left, edited in run["reminders"]:
        assert route.startswith("flash-") and 1 <= i <= len(sequence)
        assert left in (3, 16) and type(edited) is bool and (left == 3 or not edited)
        assert (i, left) not in seen
        seen.add((i, left))


def source():
    if not __debug__:
        raise RuntimeError("Run without -O to enable assertions.")
    raw = (HERE / "xarray-set.json").read_bytes().replace(b"\r\n", b"\n")
    spec = json.loads(raw)
    assert spec["routes"] == ROUTES and spec["editOnly"] == "xarray/**/*.py"
    tasks = spec["tests"]
    assert [t["row"] for t in tasks] == [298, 299, 300, 302, 307, 310, 311, 312, 317, 318, 319]
    for idx, t in enumerate(tasks):
        pos = idx % len(ROUTES)
        assert t["order"] == ROUTES[pos:] + ROUTES[:pos]
        base, ref = (t["calibration"][key] for key in ("base", "reference"))
        assert base[1] == len(t["targets"]) > 0 and len(set(t["targets"])) == base[1]
        assert all(name.startswith(t["test"] + "::") for name in t["targets"])
        assert ref == [base[0] + base[1], 0, *base[2:]]
        for name in ("testPatch", "referencePatch", "goal", "expected"):
            assert re.fullmatch(r"[a-f0-9]{64}", t[name])
    for key in ("base", "reference"):
        print(key, [sum(t["calibration"][key][j] for t in tasks) for j in range(5)])
    return sha(raw), tasks


def normalized(body):
    """Keep the same problem text used when the manifest was frozen."""
    body = body.replace("\r", "")
    end = (r"(?mi)^(?:#### Output of |<details>|### (?:MVCE|MCVE) confirmation|### Relevant log output|"
           r"\*\*Environment\*\*|### Environment|### Anything else|Traceback \(most recent call last\):|"
           r"INSTALLED VERSIONS)")
    body = re.split(end, body)[0]
    body = re.sub(r'(?i)https?://[^\s\)"]+', "[link]", body)
    body = re.sub(r"@[A-Za-z0-9_-]+", "[username]", body)
    body = "\n".join(s.rstrip() for s in body.splitlines()).strip()
    body = re.sub(r"(?mi)^/usr/local/lib/python\d+\.\d+/site-packages/", "", body)
    title = body.splitlines()[0]
    if len(title) > 20 and "\n" + title + "\n" in body:
        body = body.split("\n" + title + "\n")[0].strip()
    return body


def check_rows(path, tasks, output=None):
    """Read the local Hugging Face rows response as data only."""
    raw = json.loads(path.read_bytes())
    rows = raw["rows"] if isinstance(raw, dict) else raw
    upstream = [v for v in rows if v["row"]["repo"] == "pydata/xarray"]
    assert [v["row_idx"] for v in upstream] == list(range(298, 320))
    selected = {}
    for item in upstream:
        row = item["row"]
        files = re.findall(r"^\+\+\+ b/(.*)", row["test_patch"], re.M)
        if len(files) == 1 and 20 <= len(json.loads(row["PASS_TO_PASS"])) <= 400:
            selected[item["row_idx"]] = (row, files[0])
    assert list(selected) == [t["row"] for t in tasks]
    spec = json.loads((HERE / "xarray-set.json").read_bytes())
    goals = {}
    for task in tasks:
        i = task["row"]
        row, file = selected[i]
        assert row["instance_id"] == task["case"] and row["base_commit"] == task["base"]
        assert row["version"] == task["version"] and file == task["test"]
        assert sha(row["test_patch"].encode()) == task["testPatch"]
        assert sha(row["patch"].encode()) == task["referencePatch"]
        assert set(json.loads(row["FAIL_TO_PASS"])) <= set(task["targets"])
        goals[i] = (spec["prefix"] + normalized(row["problem_statement"])).encode()
        assert sha(goals[i]) == task["goal"], i
    print(len(upstream), "xarray inputs,", len(selected), "selected. Verified bases, goals and patch digests.")
    if output:
        output.mkdir(exist_ok=False)
        for i, goal in goals.items():
            with (output / f"{i}.txt").open("xb") as stream:
                stream.write(goal)
        print("Exported problem text only. Keep the original dataset outside the agent's project.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rows", type=Path, help="Optional local Hugging Face JSON response for rows 298–319")
    parser.add_argument("--export-goals", type=Path, help="New directory for eleven problem texts, no patches")
    args = parser.parse_args()
    if args.export_goals and not args.rows:
        parser.error("--export-goals needs --rows")
    digest, tasks = source()
    if args.rows:
        check_rows(args.rows, tasks, args.export_goals)
    data = json.loads((HERE / "xarray.json").read_bytes())
    assert data["manifestSHA256"] == digest and data["revision"] == "dbc804e"
    expected = [(t, route) for t in tasks for route in t["order"]]
    records = data["records"]
    for (task, route), run in zip(expected, records, strict=True):
        assert run["route"] == route
        verify(task, run)
    print("route n first passed high interrupted rescued extraFiles unknownUsage medianMs totalMs input cached output")
    wins = {}
    for route in ROUTES:
        group = [r for r in records if r["route"] == route]
        attempts = [a for r in group for a in r["attempts"]]
        wins[route] = {r["row"] for r in group if r["status"] == "passed"}
        print(route, len(group), sum(r["attempts"][0]["status"] == "passed" for r in group),
              len(wins[route]), sum(a["thinking"] == "high" for a in attempts) if route.startswith("flash-") else "-",
              sum(a["early"] for a in attempts), sum(a["early"] and a["status"] == "passed" for a in attempts),
              [r["row"] for r in group if r.get("newFiles")], sum(bool(a.get("usageUnknown")) for a in attempts),
              median(r["ms"] for r in group), sum(r["ms"] for r in group),
              *(sum(r["usage"][k] for r in group) for k in USAGE))
    for other in ROUTES:
        if other == "flash-reproduce":
            continue
        a, b = wins["flash-reproduce"], wins[other]
        print("reproduce vs", other, "first only", sorted(a-b), "second only", sorted(b-a),
              "both", len(a & b), "neither", len(tasks)-len(a | b))
    for t in tasks:
        print(t["row"], "passed", ", ".join(k for k in ROUTES if t["row"] in wins[k]))
    attempts = [a for r in records for a in r["attempts"]]
    print(len(records), "runs,", len(attempts), "attempts,", sum(len(r["checks"]) for r in records),
          "checks,", dict(Counter(a["stop"] for a in attempts if a["early"])), "interruptions")
    print(sum(len(r["reminders"]) for r in records), "reminders,", sum(r["blocked"] for r in records),
          "blocked writes")


if __name__ == "__main__":
    main()
