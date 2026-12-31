"""Recompute selected v3 figures from original downloads, independently of the app.

Usage: python recalculate.py FILE [FILE ...]
The CSV cases use the standard library. Excel cases need openpyxl.
Inputs are matched by digest. This program has no network calls or output files.
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from decimal import Decimal as D
from hashlib import sha256
from pathlib import Path

BOOK = json.loads(Path(__file__).with_name("studio-3.json").read_text(encoding="utf-8"))
SHEETS = json.loads(Path(__file__).with_name("worksheets-3.json").read_text(encoding="utf-8"))
CENT = D(".01")
# Manually mapped from the public brief in order of margin, urgency and strategy.
ACTIVITIES = {
    "Audit / Compliance": ("Cost", "Medium", "Medium"),
    "Automation": ("Investment", "Medium", "High"),
    "Break/ Fix": ("Cost", "High", "Low"),
    "Change Management Meeting": ("Investment", "Medium", "Medium"),
    "Deployment of Upgrades": ("Cost", "Low", "Low"),
    "Develop/Integrate Tooling": ("Investment", "Medium", "Medium"),
    "Patching": ("Cost", "Medium", "Low"),
    "Problem Management": ("Investment", "Medium", "High"),
    "Process Improvement": ("Investment", "Medium", "High"),
    "Service Request": ("Cost", "Medium", "Medium"),
    "Shift Handover Meeting": ("Cost", "Low", "Medium"),
    "Training": ("Investment", "Low", "Medium"),
}


def check(label, actual, expected):
    if actual != expected:
        raise ValueError(f"{label}: got {actual}, expected {expected}")
    print(f"  {label} = {actual}")


def check_mean(name, values, expected):
    check(name + " count", len(values), expected.get("valid", expected.get("count")))
    mean = sum(values) / len(values)
    check(name + " mean", mean.quantize(CENT), D(str(expected["mean"])).quantize(CENT))
    return mean


def finance(rows, case):
    all_profit = total = D(0)
    month, country, pair = (defaultdict(D) for _ in range(3))
    kept = 0
    for row in rows:
        profit = D(str(row["Profit"]))
        all_profit += profit
        if row["Product"] == "Montana":
            continue
        kept += 1
        total += profit
        month[row["Date"].strftime("%Y-%m")] += profit
        country[row["Country"]] += profit
        pair[row["Product"] + " · " + row["Segment"]] += D(str(row["Sales"]))
    check("all rows", len(rows), case["unfiltered"]["rows"])
    check("all profit", all_profit.quantize(CENT), D(str(case["unfiltered"]["profit"])))
    expected = case["filtered"]
    check("selected rows", kept, expected["rows"])
    check("selected profit", total.quantize(CENT), D(str(expected["profit"])))
    for key, series in (("peakMonth", month), ("countryProfit", country),
                        ("largestProductSegmentSales", pair)):
        top = sorted(series, key=series.get, reverse=True)
        if key != "countryProfit":
            top = top[:1]
        check(key, {k: series[k].quantize(CENT) for k in top},
              {k: D(str(v)) for k, v in expected[key].items()})


def hours(rows, case):
    names = ("activity", "margin", "timeSensitivity", "strategicLevel")
    groups = {k: defaultdict(lambda: [0, D(0)]) for k in names}
    total = D(0)
    for row in rows:
        value = D(str(row["Activity Hours"]))
        total += value
        label = row["Activity"]
        for name, group in zip(names, (label, *ACTIVITIES[label])):
            groups[name][group][0] += 1
            groups[name][group][1] += value
    check("rows", len(rows), case["rows"])
    check("hours", total, D(case["hours"]))
    for name, values in groups.items():
        expected = {k: [v["rows"], D(v["hours"])] for k, v in case["groups"][name].items()}
        check(name, dict(values), expected)


def penguins(rows, case):
    counts, masses = Counter(), defaultdict(list)
    for row in rows:
        key = row["species"]
        counts[key] += 1
        if row["body_mass_g"] not in ("", "NA"):
            masses[key].append(D(row["body_mass_g"]))
    expected = case["bodyMassGrams"]
    check("observations", len(rows), case["observations"])
    check("species", dict(counts), {k: v["n"] for k, v in expected.items()})
    check("valid mass", sum(map(len, masses.values())), case["validBodyMass"])
    means = {k: check_mean(k, v, expected[k]) for k, v in masses.items()}
    growth = 100 * (means["Gentoo"] / means["Adelie"] - 1)
    check("Gentoo vs Adelie (%)", growth.quantize(CENT), D(str(case["gentooRelativeToAdeliePercent"])))


def portal(rows, case):
    groups = defaultdict(list)
    for row in rows:
        if row["weight"].strip():
            groups[row["sex"] or "(blank)"].append(D(row["weight"]))
    valid = sum(map(len, groups.values()))
    check("rows", len(rows), case["rows"])
    check("valid", valid, case["validWeight"])
    check("missing", len(rows) - valid, case["missingWeight"])
    for key, expected in case["grams"].items():
        check_mean(key, groups[key], expected)


def coffee(rows, case):
    counts = Counter(row["prefer_overall"] for row in rows)
    check("responses", len(rows), case["rows"])
    check("NA", counts.pop("NA"), case["NA"])
    check("votes", dict(counts), case["counts"])
    check("valid", sum(counts.values()), case["valid"])
    top = sorted(counts.values(), reverse=True)
    check("top share (%)", (D(100) * top[0] / sum(top)).quantize(CENT), D(str(case["topPercent"])))
    check("third minus fourth", top[2] - top[3], case["thirdMinusFourth"])


def read_rows(path, original, sheet=None):
    if original.endswith(".csv"):
        with path.open(newline="", encoding="utf-8-sig") as stream:
            return list(csv.DictReader(stream))
    try:
        from openpyxl import load_workbook
    except ImportError:
        raise SystemExit("Install openpyxl in an isolated Python environment for Excel inputs.")
    with path.open("rb") as stream:
        workbook = load_workbook(stream, read_only=True, data_only=True)
        try:
            tab = workbook[sheet] if sheet else workbook.active
            rows = iter(tab.values)
            headers = [str(v).strip() for v in next(rows)]
            return [dict(zip(headers, row)) for row in rows]
        finally:
            workbook.close()


def worksheets(path, original):
    """Compare each exported group with values read directly from the source tab."""
    for tab, case in SHEETS["readxl"].items():
        rows = read_rows(path, original, tab)
        check(tab + " rows", len(rows), case["rows"])
        groups = defaultdict(list)
        for row in rows:
            groups[str(row[case["groupBy"]])].append(row)
        expected = case["groups"]
        check(tab + " counts", {k: len(v) for k, v in groups.items()},
              {k: v["count"] for k, v in expected.items()})
        for key, items in groups.items():
            if case["op"] == "count":
                value = D(len(items))
            elif case["op"] == "average":
                value = sum(D(str(r[case["metric"]])) for r in items) / len(items)
            else:
                raise ValueError(f"Unknown worksheet operation for {tab}")
            recorded = D(str(expected[key]["value"]))
            if abs(value - recorded) > D("1e-9"):
                raise ValueError(f"{tab} {key}: got {value}, recorded {recorded}")
        print(f"  {tab}: verified {len(groups)} {case['op']} values")


def compare(path):
    size = path.stat().st_size
    candidates = {v["sha256"]: k for k, v in BOOK["sources"].items() if v["bytes"] == size}
    if size == SHEETS["bytes"]:
        candidates[SHEETS["sha256"]] = "datasets.xlsx"
    digest = sha256(path.read_bytes()).hexdigest() if candidates else None
    if digest not in candidates:
        raise SystemExit(f"Unrecognized input or changed revision: {path.name}. See docs/product/datasets.md.")
    original = candidates[digest]
    print(original, digest)
    if original == "datasets.xlsx":
        worksheets(path, original)
        return
    for fn in (finance, hours, penguins, portal, coffee):
        case = BOOK["checks"][fn.__name__]
        if case["input"] == original:
            fn(read_rows(path, original), case)
            return
    raise SystemExit(f"No calculation for {original}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    for argument in sys.argv[1:]:
        compare(Path(argument))
