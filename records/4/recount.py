"""Recount the published measurements locally. No installs or network calls.

  python records/4/recount.py [path/to/dev-v2.0.json]
"""
from collections import defaultdict
from decimal import Decimal, ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_UP
from pathlib import Path
from statistics import median
import hashlib
import json
import re
import string
import sys

BASE = Path(__file__).resolve().parent


def read(name):
    return json.loads((BASE / (name + '.json')).read_text(encoding='utf-8'))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def order_reference(case):
    a, b, count, reserve, rounding, old, new = case
    modes = {'round': ROUND_HALF_UP, 'floor': ROUND_FLOOR, 'ceil': ROUND_CEILING}

    def units(stores):
        total = stores * count * (1 + Decimal(reserve) / 100)
        return int(total.quantize(Decimal(1), rounding=modes[rounding]))

    def bill(quantity, price):
        return (quantity * Decimal(price)).quantize(Decimal('.01'), rounding=ROUND_HALF_UP)

    x, y = units(a), units(b)
    before, middle, after = bill(x, old), bill(y, old), bill(y, new)
    return '|'.join(map(str, (x, y, before, after, after - before, middle - before, after - middle)))


def numbers(text):
    if not text:
        return []
    cells = [x.strip() for x in text.replace('−', '-').split('|')]
    if len(cells) != 7 or not all(
        re.fullmatch(r'[+\-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?', x) for x in cells
    ):
        return []
    return [Decimal(x.replace(',', '')) for x in cells]


def orders():
    inputs = [read('../order-brief-' + key)['cases'] for key in ('protocol', 'holdout')]
    groups = defaultdict(dict)
    for group, case, ms, attempts in read('orders')['records']:
        require(case not in groups[group], 'Repeated case')
        groups[group][case] = (ms, attempts)
    summaries = {r['run']: r for r in read('orders-summary')['records']}
    require(set(groups) == set(summaries), 'Order routes differ')
    print('\nOrders                                    strict  final  numeric  calls   median ms')
    for name, rows in groups.items():
        batch, variant = int(name[0]), name.split('-')[-1]
        refs = ['S1', 'S2'] if variant in ('assisted', 'summary') else ['S1']
        data = inputs[int(batch >= 3)]
        count = len(rows)
        require(sorted(rows) == list(range(1, count + 1)), name)
        require(count == len(data) or name.startswith('4-pro-'), 'Incomplete group')
        traces = [a for _, items in rows.values() for a in items]

        def total(idx):
            return sum(a[idx] for a in traces) if all(a[idx] is not None for a in traces) else None

        def score(index):
            strict = correct = fields = flagged = 0
            for case, (_, items) in rows.items():
                gold = order_reference(data[case - 1])
                if index == 0:
                    attempt = items[0]
                else:
                    attempt = next((a for a in reversed(items) if a[0] == 'done'), items[-1])
                got, citations = attempt[1:3]
                strict += got == gold and sorted(citations) == refs
                correct += numbers(got) == numbers(gold)
                fields += sum(x == y for x, y in zip(numbers(got), numbers(gold)))
                flagged += attempt[3]
            return dict(strict=strict, correct=correct, fields=fields, flagged=flagged)

        first, last = score(0), score(-1)
        times = [t for t, _ in rows.values()]
        summary = dict(run=name, count=count, first=first, final=last, calls=len(traces),
                       median=median(times), ms=sum(times), input=total(5), output=total(6))
        require(summary == summaries[name], 'Summary mismatch for ' + name)
        print(f'{name:37} {first["strict"]:2}/{count:<2}   {last["strict"]:2}/{count:<2}   '
              f'{last["correct"]:2}/{count:<2}   {len(traces):3}  {median(times):9.1f}')


def field_score(record, case):
    if not record:
        return [False] * len(case['want'])
    require(len(record) == len(case['want']), 'Field count')
    result = []
    for (state, value, ref, offset), (_, answer, index) in zip(record, case['want']):
        if state == 'found':
            source = case['sources'][int(ref[1:]) - 1].strip()
            text = source.encode('utf-16-le')[offset * 2:].decode('utf-16-le')
            require(text.startswith(value), 'Invalid extraction offset')
        if answer is None:
            result.append(state == 'blank' and value is None and ref is None)
        else:
            result.append(state in ('copied', 'found') and (value, ref) == (answer, 'S' + str(index)))
    return result


def fields():
    sets = [{q['id']: q for q in read('../extract-' + key)['cases']} for key in ('inputs', 'holdout')]
    groups = defaultdict(list)
    for cycle, name, key, assisted, ms, attempts in read('fields')['records']:
        case = sets[int(cycle in (3, 5))][key]
        first = field_score(attempts[0][-1], case)
        final = field_score(attempts[-1][-1], case)
        groups[(cycle, name, assisted)].append((key, sum(first), sum(final), all(final), len(attempts), ms))
    print('\nFields     route             first  final  groups calls median ms')
    for (cycle, name, assisted), rows in sorted(groups.items()):
        require(len(rows) == len({r[0] for r in rows}) == 8, 'Incomplete field set')
        first, last, exact, calls = (sum(r[i] for r in rows) for i in range(1, 5))
        route = name + (' + app' if assisted else ' direct')
        print(f'{cycle}          {route:17} {first:2}/40  {last:2}/40   {exact}/8   {calls:3}  '
              f'{median(r[5] for r in rows):8.1f}')


def normalize(s):
    s = s.lower().translate(str.maketrans('', '', string.punctuation))
    return ' '.join(re.sub(r'\b(a|an|the)\b', ' ', s).split())


def reading(file, new=False):
    config = read('reading-new-set' if new else 'reading-set')
    raw = Path(file).read_bytes()
    require(hashlib.sha256(raw).hexdigest() == config['sha256'], 'Use the pinned SQuAD v2.0 dev file')
    source = {a['title']: a['paragraphs'] for a in json.loads(raw)['data']}
    tasks = {}
    for row in config['records']:
        paragraph = source[row['article']][row['paragraph']]
        questions = {q['id']: q for q in paragraph['qas']}
        tasks[row['id']] = (paragraph['context'], [questions[i] for i in row['questions']])

    def score(key, output):
        paragraph, questions = tasks[key]
        answers = output or [['error']] * 4
        require(len(answers) == len(questions) == 4, 'Question count')
        total = literal = match = abstain = filled = 0
        for result, item in zip(answers, questions):
            if result[0] == 'blank':
                if item['is_impossible']:
                    abstain += 1
                    total += 1
                continue
            if result[0] not in ('found', 'copied'):
                continue
            _, offset, length = result
            require(0 <= offset < offset + length <= len(paragraph), 'Invalid offset')
            answer = paragraph[offset:offset + length]
            if item['is_impossible']:
                filled += 1
                continue
            gold = [a['text'] for a in item['answers'] if normalize(a['text'])]
            literal += answer in gold
            if normalize(answer) in map(normalize, gold):
                total += 1
                match += 1
        return total, match, literal, abstain, filled, int(total == 4)

    if new:
        pairs, points = defaultdict(dict), defaultdict(dict)
        require(set(tasks).isdisjoint({r['id'] for r in read('reading-set')['records']}), 'IDs overlap')
        for name, key, mode, ms, local, attempts, final in read('reading-new')['records']:
            results = pairs[(name, mode)]
            require(key not in results and key in tasks, 'Repeated or unknown key')
            maximum = dict(direct=1, solo=2, cross=6)
            require(1 <= len(attempts) <= maximum[mode], 'Request budget')
            roles = defaultdict(list)
            for attempt in attempts:
                roles[attempt[0]].append(attempt)
                if attempt[-1]:
                    score(key, attempt[-1])
            require(all(len(v) <= 2 for v in roles.values()), 'Step budget')
            agree = missed = 0
            if mode == 'cross' and final:
                def answer(role):
                    return next(a[-1] for a in reversed(roles[role]) if a[-1])
                left, right = answer('read'), answer('audit')
                for i, (a, b) in enumerate(zip(left, right)):
                    if a == b and a[0] in ('found', 'blank'):
                        require(final[i] == a, 'Overwrote an agreement')
                        agree += 1
                        focus = [['ignore']] * 4
                        focus[i] = a
                        missed += int(not score(key, focus)[0])
                require((agree == 4) == local == ('resolve' not in roles), 'Unexpected extra call')
            else:
                require(not local, 'Unexpected local comparison')
            if final:
                require(final == next(a[-1] for a in reversed(attempts) if a[-1]), 'Missing final answer')
            scores = []
            for i in range(4):
                one = [['ignore']] * 4
                if final:
                    one[i] = final[i]
                scores.append(score(key, one)[0])
            require(sum(scores) == score(key, final)[0], 'Individual and group scores differ')
            points[name, mode][key] = scores
            results[key] = (*score(key, final), len(attempts), ms, agree, missed, local,
                            sum(a[2] or 0 for a in attempts), sum(a[3] or 0 for a in attempts),
                            sum(None in a[2:4] for a in attempts))
        print('\nNew reading          final  hit verbatim abstain fill groups calls median ms agree wrong saved  input  output missing')
        require(len(pairs) == 9, 'Missing reading groups')
        for (name, mode), group in sorted(pairs.items()):
            require(set(group) == set(tasks), 'Incomplete new set')
            sums = [sum(row[i] for row in group.values()) for i in range(14)]
            total, hits, literal, blank, filled, complete, calls, _, same, bad, saved, inp, out, missing = sums
            ms = median(row[7] for row in group.values())
            print(f'{name + " " + mode:20} {total:5} {hits:4} {literal:7} {blank:7} {filled:4} '
                  f'{complete:6} {calls:5} {ms:9.1f} {same:5} {bad:5} {saved:5} {inp:6} {out:7} {missing:7}')
        return list(tasks), points, pairs

    groups = defaultdict(dict)
    for name, key, assisted, ms, attempts in read('reading')['records']:
        values = groups[(name, assisted)]
        require(key not in values, 'Repeated reading passage')
        final = next((a[-1] for a in reversed(attempts) if a[-1] is not None), None)
        values[key] = (score(key, attempts[0][-1])[0], *score(key, final), len(attempts), ms)
    print('\nReading           first final  match literal abstain filled groups calls median ms')
    for (name, assisted), values in sorted(groups.items()):
        require(set(values) == set(tasks), 'Incomplete reading set')
        route = name + (' + app' if assisted else ' direct')
        scores = [sum(v[i] for v in values.values()) for i in range(8)]
        print(f'{route:17} {scores[0]:4} {scores[1]:5} {scores[2]:6} {scores[3]:7} '
              f'{scores[4]:7} {scores[5]:6} {scores[6]:6} {scores[7]:5} '
              f'{median(r[-1] for r in values.values()):8.1f}')


def applications():
    portfolio = read('examples')
    shipped = portfolio['selected']
    require(len(shipped) == len({r['id'] for r in shipped}) == 5, 'Missing application')
    folder = BASE.parents[1] / 'examples'

    def verify(file, expected):
        require(hashlib.sha256(file.read_bytes()).hexdigest() == expected.lower(),
                'Shipped file changed: ' + file.name)
    for app in shipped:
        leaf = 'ProofBook.sol' if app['id'] == 'stamp' else 'model.mjs'
        verify(folder / app['id'] / leaf, app['shippedSha256'])
        require(not any(app['checks'][key] for key in ['failed', 'skipped']), 'Module checks')
    history = portfolio['matrix']
    require(len({(a['id'], a['model']) for a in history}) == len(history) == 10, 'Application matrix')
    one = sum(h['history'][0]['status'] == 'passed' for h in history)
    two = sum(h['status'] == 'passed' for h in history)
    after = two + sum(r['outcome'] == 'passed' for r in portfolio['relay'])
    assisted = after + sum(r['outcome'] == 'passed' for r in portfolio['manualDiagnosis'])
    print('\nApplications: candidates after round one, round two, handoff and manual diagnosis',
          one, two, after, assisted, 'of', len(history))
    print('Shipped modules from separate trials:', sum(s['checks']['passed'] for s in shipped),
          'recorded passes,', len(shipped), 'file digests matched')
    game = read('driftglass')
    runs = game['engineRuns']
    require(all(x['compiled'] and x['valid'] and x['exit'] == x['errors'] == 0 for x in runs), 'Engine runs')
    files = next(x['files'] for x in runs if x['route'] == game['selected'])
    for name, digest in files.items():
        verify(folder / 'ue/Driftglass/Source/Driftglass' / (name + '.h'), digest)
    print('Unreal Engine: routes', len(runs), 'shipped headers', len(files), 'tour', game['tour'])
    imports = read('worktrees')['linkedImports']
    for x in imports:
        require(all(x[k] for k in ('independent', 'adopted', 'undone', 'sourcePreserved', 'indexesPreserved')),
                'Import or rollback incomplete')
    print('External worktrees:', {r['product']: r['checks']['passed'] for r in imports})


def repair_runs():
    report = read('repairs')
    tasks = {}
    print('\nRepairs               first  final passed failed skipped       ms')
    for route in report['models']:
        runs = [r for r in report['records'] if r['model'] == route]
        require(len({r['id'] for r in runs}) == len(runs) == 5, 'Incomplete run')
        for r in runs:
            require(tasks.setdefault(r['id'], r['base']) == r['base'], 'Mismatching base')
            if r['status'] == 'passed':
                require(r['verified'] == r['history'][-1]['hash'] and r['checks'][-1]['code'] == 0,
                        'Missing verification')
        first = sum(r['history'][0]['status'] == 'passed' for r in runs)
        final = sum(r['status'] == 'passed' for r in runs)
        counts = [sum(r['checks'][-1]['counts'][k] for r in runs if r['checks'])
                  for k in ['passed', 'failed', 'skipped']]
        ms = sum(r['ms'] for r in runs)
        print(f'{route:22} {first:4} {final:6} {counts[0]:6} {counts[1]:6} {counts[2]:7} {ms:8}')
    continuation = report['manualContinuationAfterSearchUpdate']
    failed = next(r for r in report['records'] if r['status'] != 'passed')
    require(all(continuation[k] == failed[k] for k in ('id', 'base', 'model')), 'Task mismatch')
    require(continuation['history'][:-1] == failed['history']
            and continuation['verified'] == continuation['history'][-1]['hash'], 'History mismatch')
    print('Manual continuation, excluded above:', continuation['model'], continuation['checks'][0]['counts'])


if __name__ == '__main__':
    applications()
    repair_runs()
    orders()
    fields()
    if len(sys.argv) > 1:
        reading(sys.argv[1])
        reading(sys.argv[1], new=True)
    else:
        print('\nSupply the dev-v2.0.json path to recount the external reading subset.')
