"""Make a four-week plan from a store matrix, weekly amounts and a JSON proposal.

Run with --demo for invented data. Real input requires the two published
GDPval 327fbc21 workbooks, or local copies following their layout.
"""
import argparse
import json
from decimal import Decimal, ROUND_FLOOR, ROUND_CEILING, ROUND_HALF_UP
from pathlib import Path

import openpyxl
import xlsxwriter


def require(test, why):
    if not test:
        raise ValueError(why)


def amount(raw):
    n = Decimal(str(0 if raw is None else raw))
    require(n.is_finite() and abs(n) < 10**10, "Invalid amount")
    return n


def rows(book):
    file = openpyxl.load_workbook(book, read_only=True, data_only=True)
    try:
        for sheet in file:
            require(sheet.max_row <= 10000 and sheet.max_column <= 80, "Unexpected sheet size")
            yield sheet.title, list(sheet.values)
    finally:
        file.close()


def load(matrix, history):
    tabs = dict(rows(history))
    require(len(tabs) == 5 and "STD SALES" in tabs, "Expected four weeks and STD SALES")
    series = []
    for name in ["P4 W" + str(i + 1) + " 2024" for i in range(4)] + ["STD SALES"]:
        table = tabs[name]
        require(table[8][3:5] == ("Store ID#", "TY"), "Check the header of " + name)
        if name == "STD SALES":
            require(table[8][6] == "LY", "Check last season column")
        index = {}
        for row in table[9:]:
            key = str(row[3] or "").strip()
            if not key:
                continue
            require(key.startswith("ID") and key not in index, "Duplicate or unrecognized ID")
            index[key] = row
        series.append(index)

    people = []
    found = set()
    _, sheet = list(rows(matrix))[0]
    require(sheet[1][:4] == ("Store ID#", "ACTIVE STATUS", "REGION", "NOTES"), "Check matrix layout")
    for row in sheet[2:]:
        key, active, region, note = (str(t or "").strip() for t in row[:4])
        if not any((key, active, region, note)):
            continue
        require(key.startswith("ID") and key not in found, "Duplicate or blank store")
        require(active.lower() in ("x", "closed"), "Unexpected status")
        found.add(key)
        previous = [s.get(key, [None] * 5)[4] for s in series[:4]]
        season = series[-1].get(key, [None] * 7)
        history_row = previous + [season[4], season[6]]
        people.append(dict(key=key, active=active.lower() == "x", region=region, note=note,
                           history=[None if x is None else amount(x) for x in history_row]))
    require(all(set(s) <= found for s in series), "Unmapped history")
    return people


def demo():
    stores = []
    for i in range(32):
        factors = [(i * 19 + 37 * j) % 100 * 30 + 400 for j in range(6)]
        if i == 1:
            factors[:4] = [None] * 4
        stores.append(dict(key=f"Demo-{i+1:02}", active=i < 28, region=("West", "East", "South")[i % 3],
                           note={0: "Use +15% as a ceiling and goal", 1: "New store",
                                 2: "Unusual event in the fourth week last year",
                                 3: "Team back from leave"}.get(i, ""),
                           history=[None if n is None else amount(n) for n in factors]))
    return stores


def nearest(x):
    return int(x.to_integral_value(rounding=ROUND_HALF_UP))


def apportion(weights, units):
    # Largest remainders with a fixed tie break, no independent rounding drift.
    total = sum(weights)
    require(units >= 0 and total > 0 and all(w >= 0 for w in weights), "No usable allocation weights")
    shares = [units * w / total for w in weights]
    out = [int(x.to_integral_value(rounding=ROUND_FLOOR)) for x in shares]
    order = sorted(range(len(out)), key=lambda i: out[i] - shares[i])
    for i in order[:units - sum(out)]:
        out[i] += 1
    return out


def weekly_units(mix, units, limits):
    if limits is None:
        return apportion(mix, units)
    require(len(mix) == len(limits) and all(a <= x <= b for x, (a, b) in zip(mix, limits)),
            "Weekly share proposal outside the allowed range")
    low = [int((amount(a) * units / 100).to_integral_value(rounding=ROUND_CEILING)) for a, _ in limits]
    high = [int((amount(b) * units / 100).to_integral_value(rounding=ROUND_FLOOR)) for _, b in limits]
    require(all(a <= b for a, b in zip(low, high)) and sum(low) <= units <= sum(high),
            "The increment makes these weekly limits infeasible")
    wanted = [x * units / 100 for x in mix]
    result = [min(hi, max(lo, int(x))) for x, lo, hi in zip(wanted, low, high)]
    # Respect the bands after rounding. Assign a spare increment to the
    # largest shortfall, or remove one from the largest excess.
    while sum(result) != units:
        direction = 1 if sum(result) < units else -1
        eligible = [i for i, n in enumerate(result) if low[i] <= n + direction <= high[i]]
        chosen = max(eligible, key=lambda i: direction * (wanted[i] - result[i]))
        result[chosen] += direction
    return result


BANDS = [(61, 63), (22, 24), (7, 8), (7, 8)]


def plan(stores, proposal, limits=BANDS):
    require(set(proposal) == {"target", "step", "weeks", "exceptions"}, "Use only the four requested keys")
    step = amount(proposal["step"])
    target = amount(proposal["target"])
    mix = list(map(amount, proposal["weeks"]))
    require(0 < step <= 10000 and step % 1 == 0 and -100 < target <= 300, "Check target/step")
    require(len(mix) == 4 and all(a >= 0 for a in mix) and sum(mix) == 100, "Four week weights must total 100")
    active = [s for s in stores if s["active"]]
    overrides = proposal["exceptions"]
    keys = {s["key"] for s in active if s["note"]}
    require(set(overrides) == keys, "Cover precisely the active rows with notes")
    for s in stores:
        key = s["key"]
        ly = sum(x or 0 for x in s["history"][:4])
        ty, prev = [x or 0 for x in s["history"][4:]]
        ratio = (ty / prev) if prev > 0 else None
        s.update(ly=ly, season=ty, prev=prev, ratio=ratio, method=overrides.get(key, "blend"),
                 weeks=[0] * 4, fixed=None)
    total = sum(s["ly"] for s in active)
    units = nearest(total * (1 + target / 100) / step)
    margins = weekly_units(mix, units, limits)
    team = sum(max(s["season"], 0) for s in active)
    require(team > 0 and units > len(active), "Insufficient sales history or plan size")
    for s in active:
        method, last, ratio = s["method"], s["ly"], s["ratio"]
        if isinstance(method, dict):
            require(set(method) == {"growth"} and -100 < amount(method["growth"]) <= 300,
                    "Growth exceptions need one bounded percentage")
            s["fixed"] = max(1, nearest(last * (1 + amount(method["growth"]) / 100) / step))
            s["method"] = f"Goal {method['growth']:+}%"
            continue
        require(method in ("blend", "season", "recovery", "event"), "Unknown method")
        # Start from volume. Dampen extreme ratios and blend in the store's current share.
        seasonal = max(s["season"], 0) * total / team
        prior = max(last, 0)
        factor = min(max(ratio if ratio is not None else 1, Decimal(".25")), Decimal("1.8"))
        if method == "recovery":
            factor = max(Decimal(".95"), factor)
        if method == "event":
            prior = max(0, prior - max(s["history"][3] or 0, 0))
        adjusted = prior * (Decimal(".3") + Decimal(".7") * factor)
        s["weight"] = seasonal if method == "season" or last <= 0 else (adjusted * 4 + seasonal) / 5

    floating = [s for s in active if not s["fixed"]]
    balance = units - sum(s["fixed"] or 0 for s in active)
    require(balance >= len(floating), "Fixed goals exceed available units")
    flexible = apportion([s["weight"] for s in floating], balance - len(floating))
    for s, share in zip(floating, flexible):
        s["fixed"] = share + 1
    # Allocate against remaining column capacities. Schedule event exceptions first.
    left = margins[:]
    for s in sorted(active, key=lambda x: (x["method"] != "event", -x["fixed"], x["key"])):
        weights = left[:]
        if s["method"] == "event" and sum(left[:3]) >= s["fixed"]:
            weights[3] = 0
        allocated = apportion(list(map(Decimal, weights)), s["fixed"])
        require(all(0 <= n <= r for n, r in zip(allocated, left)), "Impossible weekly assignment")
        left = [x - y for x, y in zip(left, allocated)]
        s["weeks"] = [int(n * step) for n in allocated]
    require(left == [0] * 4, "Weekly totals differ")
    return stores


def workbook(stores, file, fictional=False):
    require(not file.exists() and file.suffix.lower() == ".xlsx", "Choose a new .xlsx filename")
    line = lambda s: [*s["history"][:4], s["ly"], *s["history"][4:], None, *s["weeks"], sum(s["weeks"]), None]
    def totals(group):
        return [sum(value or 0 for value in col) for col in zip(*(line(s) for s in group))]
    overall = totals(stores)
    closed = totals([s for s in stores if not s["active"]]) or [0] * 14
    comp = [x-y for x, y in zip(overall, closed)]
    require(overall[4] > 0 and comp[4] > 0, "Need a positive baseline")
    def change(a, b):
        return float((a or 0) / b - 1) if b and b > 0 else ""
    summary = (f"May plan for all stores is ${overall[12]:,.0f} ({change(overall[12], overall[4]):+.2%} vs LY), "
               f"including ${comp[12]:,.0f} for comparable stores ({change(comp[12], comp[4]):+.2%} vs LY). "
               f"Stores now closed contributed ${closed[4]:,.2f} last May.")
    with xlsxwriter.Workbook(file, {"strings_to_formulas": False, "strings_to_urls": False}) as book:
        s = book.add_worksheet("May plan")
        s.hide_gridlines(2)
        s.set_zoom(80)
        def style(bg, color="#19243D", bold=False, **extra):
            return book.add_format({"font_name": "Aptos", "font_size": 10, "valign": "vcenter",
                                    "font_color": color, "bold": bold, "bg_color": bg, **extra})
        navy, blue = "#11213C", "#214DBC"
        white = "#FFFFFF"
        caption = style(navy, white, True, font_size=19, indent=1)
        sub = style("#E6F2F8", navy, False, text_wrap=True, indent=1)
        label = style(navy, white, True, align="center")
        head = style(blue, white, True, align="center")
        cash = '"$"#,##0.00;[Red]("$"#,##0.00);"-"'
        pct = '+0.00%;-0.00%;"0%"'
        def colors(bg, bold, ink=navy):
            return [style(bg, ink, bold, num_format=fmt, **({"indent": 1} if fmt=="General" else {}))
                    for fmt in ("General", cash, pct, '0.0%')]
        body = [colors(white, False), colors("#F0F4FB", False)]
        week = [colors("#F1FBF7", False), colors("#E0F5ED", False)]
        roll = [colors(navy, True, white), colors("#E9EEF7", True), colors("#D4F4EA", True)]
        close = colors("#F5F5F5", False, "#616D81")
        note = style("#FFF5E5", navy, text_wrap=True, indent=1)
        s.set_column("A:A", 20)
        s.set_column("B:B", 19)
        s.set_column("C:C", 13)
        s.set_column("D:Q", 16)
        s.set_column("R:R", 23)
        s.set_column("S:S", 58)
        s.set_row(0, 42)
        s.set_row(1, 40)
        s.merge_range("A1:K1", "ARCBOLT   /   Retail      •      May sales plan" + ("     /     DEMO" if fictional else ""), caption)
        s.merge_range("L1:S1", "Four weeks    /    USD", caption)
        s.merge_range("A2:K2", "", sub)
        summary_formula = (
            '=IF(OR(H6<=0,H8<=0),"Check last May totals.",'
            '"May plan for all stores is "&TEXT(P6,"$#,##0")&" ("&TEXT(Q6,"+0.00%;-0.00%;0.00%")'
            '&" vs LY), including "&TEXT(P8,"$#,##0")&" for comparable stores ("'
            '&TEXT(Q8,"+0.00%;-0.00%;0.00%")&" vs LY). Stores now closed contributed "'
            '&TEXT(H7,"$#,##0.00")&" last May.")'
        )
        s.write_formula("A2", summary_formula, sub, summary)
        s.merge_range("L2:S2", "Edit pale green cells in increments of $50. "
                      "Check the week shares and target again after changing the plan.", sub)
        for name, value in [("A4:C4","MERCHANT"),("D4:H4","LAST MAY"),("I4:K4","SEASON TO DATE"),
                            ("L4:P4","MAY FORECAST"),("Q4:S4","REVIEW")]:
            s.merge_range(name, value, label)
        s.set_row(3, 25)
        headers = (["Store ID", "ACTIVE STATUS", "REGION"] + [f"LY W{i}" for i in range(1,5)] +
                   ["LY May Total", "TY STD", "LY STD", "STD trend"] + [f"Plan W{i}" for i in range(1,5)] +
                   ["Plan May Total", "Change vs LY", "Method", "Notes"])
        s.write_row(4, 0, headers, head)
        s.set_row(4, 24)
        method_format = style("#F5F7FA",navy,align="center")
        first, last = 11, 10 + len(stores)
        def output(row, values, palette, summary=False):
            s.set_row(row-1, 24 if summary else 20)
            for pos, v in enumerate(values):
                col = chr(68+pos)
                cell = col+str(row)
                colors = palette
                if not summary and 8 <= pos < 12 and palette is not close:
                    colors = week[row % 2]
                style = colors[2 if pos in (7,13) else 1]
                if pos in (7,13):
                    nxt, base = ("I","J") if pos==7 else ("P","H")
                    expr = f'=IF({base}{row}>0,{nxt}{row}/{base}{row}-1,"")'
                    v = change(values[5], values[6]) if pos==7 and values[6] else (change(values[12],values[4]) if pos==13 else "")
                elif pos in (4,12):
                    a,b = ("D","G") if pos==4 else ("L","O")
                    expr = f"=SUM({a}{row}:{b}{row})"
                elif summary:
                    rng = f"{col}{first}:{col}{last}"
                    expr = {6:f"=SUM({rng})", 7:f'=SUMIF(B{first}:B{last},"closed",{rng})', 8:f"={col}6-{col}7"}[row]
                else:
                    s.write(cell, v, style)
                    continue
                s.write_formula(cell, expr, style, float(v) if v!="" else "")
        for i, (tag, data) in enumerate(zip(("Total Stores", "Closed Stores", "Comp Stores"), (overall, closed, comp))):
            s.merge_range("A%d:C%d"%(i+6,i+6),tag,roll[i][0])
            output(i+6, data, roll[i], True)
        s.merge_range("A9:K9","WEEKLY SHARE   /   Total Stores",body[1][0])
        for i,col in enumerate("LMNO"):
            s.write_formula(col+"9",f'=IFERROR({col}6/$P$6,0)',roll[1][3],overall[8+i]/overall[12])
        s.write_formula("P9","=SUM(L9:O9)",roll[1][3],1)
        s.write_row(9,0,headers,head)
        s.set_row(9,24)
        for i, store in enumerate(stores,first):
            palette = body[i%2] if store["active"] else close
            s.write_row(i-1,0,[store["key"],"X" if store["active"] else "closed", store["region"]],palette[0])
            output(i,line(store),palette)
            method = store["method"] if store["active"] else "Closed"
            s.write(i-1,17,method,method_format)
            s.write(i-1,18,store["note"],note if store["note"] else palette[0])
            if store["note"]:
                s.set_row(i-1,47)
        s.freeze_panes(10,3)
        s.autofilter(f"A10:S{last}")
        s.set_landscape()
        s.set_paper(8)
        s.fit_to_pages(1,0)
        s.repeat_rows(0,9)
        s.set_footer("&LArcbolt     /     May&R&P   •   &N")
        s.merge_range(f"A{last+2}:K{last+2}","A blank historical value contributes zero in sums. A blank rate has no positive comparison base.",sub)
        s.merge_range(f"A{last+3}:K{last+3}","Each weekly history tab describes the prior May. Its TY series is that week's actual sales. "
                      "Comparable stores = total less closed.",sub)
        s.set_row(last+1,26)
        s.set_row(last+2,26)
    return summary


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("output", type=Path)
    cli.add_argument("--demo", action="store_true")
    cli.add_argument("--matrix", type=Path)
    cli.add_argument("--history", type=Path)
    cli.add_argument("--policy", type=Path)
    args = cli.parse_args()
    if args.demo:
        require(not any((args.matrix,args.history,args.policy)), "Use --demo alone")
        entries = demo()
        settings = dict(step=50, target=-15, weeks=[62,23,7.5,7.5],
                        exceptions={"Demo-01":{"growth":15}, "Demo-02":"season",
                                    "Demo-03":"event","Demo-04":"recovery"})
    else:
        require(args.matrix and args.history and args.policy, "Provide --demo or all three inputs")
        entries = load(args.matrix, args.history)
        settings = json.loads(args.policy.read_text(encoding="utf-8"))
    print(workbook(plan(entries, settings), args.output, args.demo))
