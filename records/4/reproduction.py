"""Recount the two predeclared five-project studies. No network or model access."""
import json
import re
import statistics
from pathlib import Path


TASKS = {
    "camelcase": ("6b271bd43045a6c6f71e815bb7bf24f964767c46", 34, 1),
    "pretty-ms": ("cc2326c2cb455046d302b8e8427ef7c30bcdb579", 56, 2),
    "commander": ("3b4365777fe3df372c67226054b1021279b629cb", 27, 2),
    "indent-string": ("5a32e48a3e9ec58866abb61767bd7dd39a42e8e8", 14, 1),
    "decamelize": ("850fb81e1fb0ee476db63a6eaac1f7f69bae2b03", 28, 1),
}
BATCHES = {"37d73d3": ["build", "repair"], "c7d2ecf": ["diagnose", "escalate"]}


def check_run(row):
    base, passed, failed = TASKS[row["task"]]
    assert row["base"] == base
    assert all(type(t) is int and t >= 0 for t in row["usage"].values())
    assert row["usage"]["cached"] <= row["usage"]["input"]
    checks = {v[0]: v for v in row["checks"]}
    assert len(checks) == len(row["checks"])
    if row["mode"] != "build":
        original = checks.pop(0)
        assert original[1:3] == [1, [passed, failed, 0]]
    attempts = row["attempts"]
    assert len(attempts) == (1 if attempts[0][1] == "passed" else 2)
    assert sum(h[2] for h in attempts) <= row["ms"]
    for n, (ordinal, status, ms, interrupted, patch, effort) in enumerate(attempts, 1):
        assert ordinal == n and ms >= 0 and isinstance(interrupted, bool)
        assert re.fullmatch("[0-9a-f]{64}", patch)
        assert effort == ("high" if n == 2 and row["mode"] == "escalate" else "off")
        if status == "error":
            assert interrupted and n not in checks
            continue
        _, code, counts, elapsed, reported, names, reason = checks.pop(n)
        assert status in ("passed", "failed") and elapsed >= 0
        assert (status == "passed") == (code == 0)
        if counts is None:
            assert reason == "implementation scope" and code and row["task"] == "commander"
            continue
        good, bad, skipped = counts
        assert good + bad == passed + failed and not skipped and not reason
        assert (bad == 0) == (code == 0)
        if names:
            regressed, recovered, unresolved = names
            assert row["mode"] != "build" and min(names) >= 0
            assert recovered + unresolved <= failed and regressed + unresolved <= bad
        if reported and reported != names:
            assert row["task"] == "commander" and row["rev"] == "c7d2ecf"
    assert not checks and row["status"] == attempts[-1][1]
    assert row["verified"] == (attempts[-1][4] if row["status"] == "passed" else None)


def main():
    if not __debug__:
        raise RuntimeError("Run without -O so assertions are enabled")
    data = json.loads(Path(__file__).with_suffix(".json").read_bytes())
    assert data["model"] == "deepseek-flash"
    rows = data["records"]
    expected = [
        (revision, task, repeat, mode)
        for revision, pair in BATCHES.items()
        for index, task in enumerate(TASKS)
        for repeat in (1, 2)
        for mode in (pair if (index + repeat) % 2 else pair[::-1])
    ]
    assert [(r["rev"], r["task"], r["rep"], r["mode"]) for r in rows] == expected
    for r in rows:
        check_run(r)
    print("mode        runs first final high rounds    input   cached  output  median ms")
    for modes in BATCHES.values():
        for mode in modes:
            group = [r for r in rows if r["mode"] == mode]
            first = sum(r["attempts"][0][1] == "passed" for r in group)
            final = sum(r["status"] == "passed" for r in group)
            high = sum(h[5] == "high" for r in group for h in r["attempts"])
            usage = [sum(r["usage"][k] for r in group) for k in ("input", "cached", "output")]
            ms = statistics.median(r["ms"] for r in group)
            print(f"{mode:11}{len(group):5}{first:6}{final:6}{high:12}"
                  f"{usage[0]:9}{usage[1]:9}{usage[2]:8}{ms:11.1f}")
    checks = [c for row in rows for c in row["checks"]]
    steps = [h for row in rows for h in row["attempts"]]
    print(len(steps), "rounds,", sum(h[3] for h in steps), "early stops,",
          len(checks), "checks,", sum(c[2] is None for c in checks), "without test counts,",
          sum(bool(c[4] and c[4] != c[5]) for c in checks), "suite counts corrected")


if __name__ == "__main__":
    main()
