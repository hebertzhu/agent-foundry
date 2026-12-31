"""Rescore all remaining tables from a user-supplied copy of TAT-QA dev.

    python records/4/dual.py path/to/tatqa_dataset_dev.json
"""
from collections import Counter
from pathlib import Path
from statistics import median
import json
import sys

from arithmetic import draw, normalize, read, require, score, sha256, verify, material


def normalized(plan):
    value, unit, steps, _ = plan
    key = normalize('NFKC', unit).strip().lower()
    if key in ('percent', '百分比'):
        key = '%'
    symmetric = {'add', 'mul', 'min', 'max', 'mean'}
    return (value, key, [
        [step[0]] + (sorted(step[1:]) if step[0] in symmetric else step[1:]) for step in steps
    ])


def tasks(path):
    raw = Path(path).read_bytes()
    spec = read('numbers-dual-set')
    require(sha256(raw).hexdigest() == spec['sha256'], 'Different TAT-QA dataset')
    items = {q['uid']: (context, q) for context in json.loads(raw)
             for q in context['questions'] if q['answer_type'] == 'arithmetic'}
    used = set()
    for name, split in [('numbers', (60, 60)), ('numbers-fresh', (64, 32))]:
        prior = read(name + '-set')
        ids, used = draw(items, prior['seed'], dict(zip(['table', 'table-text'], split)), used)
        require(ids == prior['records'], 'Earlier selection differs')
    remaining = {ctx['table']['uid'] for ctx, q in items.values() if q['answer_from'] == 'table'} - used
    ids, seen = draw(items, spec['seed'], {'table': len(remaining)}, used)
    require(len(ids) == 61 and ids == spec['records'] and used | remaining == seen, 'Selection differs')
    return [items[uid] for uid in ids]


def tally(group, rows, cases):
    results, count = {}, Counter()
    direct_times, pair_times = [], []
    failed = 0
    for i, (name, idx, direct, pair) in enumerate(rows):
        require(name == group and idx == i and failed < 3, 'Unexpected order or extra attempts')
        context, q = cases[idx]
        excerpts = material(context)
        reply, ms, inp, out, issue, tools = direct
        state, pair_ms, local, first, second, review, calls = pair
        require((reply is None) == bool(issue), 'Missing direct response')
        direct_times.append(ms)
        pair_times.append(pair_ms)
        count['direct_in'] += inp or 0
        count['direct_out'] += out or 0
        count['direct_unknown'] += int(None in (inp, out))
        count['direct_tools'] += tools
        count['direct_failed'] += int(bool(issue))
        count['pair_failed'] += int(state != 'review')
        count['calls'] += len(calls)
        roles = Counter(call[0] for call in calls)
        require(not roles.keys() - {'formula', 'second', 'resolve'}, 'Unexpected stage')
        require(max(roles.values(), default=0) <= 2 and len(calls) <= 6, 'Request budget exceeded')
        for _, _, inflow, outflow, error in calls:
            count['pair_in'] += inflow or 0
            count['pair_out'] += outflow or 0
            count['pair_unknown'] += int(None in (inflow, outflow))
            count['retry_issues'] += int(bool(error))
        for answer in [first, second, review]:
            count['verified'] += verify(excerpts, answer)
        final = None
        if state == 'review':
            require(first and second and roles['formula'] and roles['second'], 'Missing independent formula')
            require(local == (normalized(first) == normalized(second)), 'Comparison differs')
            require(local == ('resolve' not in roles) == (review is None), 'Resolution differs')
            final = first if local else review
        failed = failed + 1 if state != 'review' and not reply else 0
        points = {}
        for k, proposal in [('direct', reply), ('first', first), ('second', second), ('final', final)]:
            numeric, strict = score(q, proposal)
            count[k + '_numeric'] += numeric
            count[k] += strict
            points[k] = strict
        count['saved'] += int(local)
        count['agreed_wrong'] += int(local and not points['final'])
        count['fixed'] += int(not points['first'] and points['final'])
        count['lost'] += int(points['first'] and not points['final'])
        count['direct_only'] += int(points['direct'] and not points['final'])
        count['final_only'] += int(points['final'] and not points['direct'])
        results[idx] = points
    require(len(rows) == len(cases) or failed == 3, 'Truncated route')
    count['attempted'] = len(rows)
    count['direct_ms'] = median(direct_times)
    count['pair_ms'] = median(pair_times)
    return count, results


def main(path):
    cases = tasks(path)
    data = read('numbers-dual')
    require(data['procedure'] == 'e8eaede', 'Check the pinned protocol')
    groups = ['flash-off', 'flash-high', 'astra', 'codex']
    require(sorted({r[0] for r in data['records']}) == sorted(groups), 'Routes differ')
    keys = ('attempted direct first second final direct_numeric final_numeric saved agreed_wrong fixed lost '
            'direct_only final_only verified direct_ms pair_ms calls direct_in direct_out direct_unknown '
            'pair_in pair_out pair_unknown direct_failed pair_failed retry_issues direct_tools').split()
    print('route', *keys)
    checked = 0
    by_route = {}
    for group in groups:
        rows = [r for r in data['records'] if r[0] == group]
        g, by_route[group] = tally(group, rows, cases)
        print(group, *(g[x] for x in keys))
        checked += g['verified']
    print('Verified nonempty formulas', checked)
    for a in groups[:2]:
        for b in groups[2:]:
            for field in ('direct', 'final'):
                matched = Counter((by_route[a].get(i, {}).get('final', 0),
                                   by_route[b].get(i, {}).get(field, 0)) for i in range(len(cases)))
                print(a, 'final vs', b, field, 'A only / B only / both / neither',
                      *(matched[k] for k in [(1, 0), (0, 1), (1, 1), (0, 0)]))


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
