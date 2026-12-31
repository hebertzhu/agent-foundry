"""Rebuild the online comparison from the two source datasets and recorded runs.

    python records/4/comparisons.py path/to/tatqa_dataset_dev.json path/to/dev-v2.0.json

Use --json as the last argument to print the data instead of comparing it.
"""
from contextlib import redirect_stdout
from io import StringIO
from statistics import median
import json
import sys

import arithmetic
import dual
import recount
from recount import read, require


def series(flags, calls=None, ms=None):
    points = list(flags)
    require(set(points) <= {0, 1}, 'Expected one score per question')
    result = {'correct': [i for i, point in enumerate(points) if point]}
    if calls is not None:
        result.update(calls=calls, medianMs=ms)
    return result


def generate(tables, passages):
    all_routes = ['flash-high', 'flash-off', 'codex', 'astra']
    short = [r for r in all_routes if r != 'codex']
    cases = dual.tasks(tables)
    sample = read('numbers-dual')
    double = {'total': len(cases)}
    for name in all_routes:
        rows = [r for r in sample['records'] if r[0] == name]
        count, pts = dual.tally(name, rows, cases)
        require(len(pts) == len(cases), 'Incomplete paired run')
        double[name] = [
            series((pts[i]['direct'] for i in range(len(cases))), len(rows), count['direct_ms']),
            series((pts[i]['final'] for i in range(len(cases))), count['calls'], count['pair_ms']),
        ]

    with redirect_stdout(StringIO()):
        numbers = arithmetic.main(tables)
        keys, points, groups = recount.reading(passages, new=True)

    def table_rows(batch, size, routes, before, after):
        scores, stats, times = numbers[batch]
        output = {'total': size}
        for name in routes:
            output[name] = []
            for key in [(name, before), (name, after)]:
                require(set(scores[key]) == set(range(size)), 'Table set differs')
                flags = [scores[key][i] for i in range(size)]
                # The estimate belongs to one shared run, so it has no separate time or bill.
                if key[1] == 'estimate':
                    output[name].append(series(flags))
                else:
                    output[name].append(series(flags, stats[key]['calls'], median(times[key])))
        return output

    reading = {'total': len(keys) * 4}
    for name in short:
        reading[name] = []
        for mode in ('direct', 'cross'):
            group = groups[name, mode]
            flags = [s for k in keys for s in points[name, mode][k]]
            reading[name].append(series(flags, sum(v[6] for v in group.values()),
                                        median(v[7] for v in group.values())))
    return {
        'dual': double,
        'single': table_rows('numbers', 120, all_routes, 'direct', 'calculate'),
        'estimate': table_rows('numbers-fresh', 96, short, 'estimate', 'paired'),
        'reading': reading,
    }


if __name__ == '__main__':
    if len(sys.argv) not in (3, 4) or (len(sys.argv) == 4 and sys.argv[3] != '--json'):
        raise SystemExit(__doc__)
    data = generate(*sys.argv[1:3])
    if len(sys.argv) == 4:
        print(json.dumps(data, separators=(',', ':')))
    else:
        require(data == read('comparisons'), 'The published comparison differs from the records')
        for study, batch in data.items():
            print(study, batch['total'], 'questions')
            for name in ['flash-high', 'flash-off', 'codex', 'astra']:
                if name not in batch:
                    continue
                before, after = (set(item['correct']) for item in batch[name])
                print(name, len(before), 'to', len(after), 'gained', len(after-before),
                      'lost', len(before-after))
                if name.startswith('flash-'):
                    for other in ('codex', 'astra'):
                        if other not in batch:
                            continue
                        b = set(batch[other][1]['correct'])
                        print('  vs', other, 'only Flash / only peer / both / neither',
                              len(after-b), len(b-after), len(b & after), batch['total']-len(b | after))
