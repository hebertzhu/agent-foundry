"""Recompute cited numbers and score two disjoint TAT-QA development samples.

    python records/4/arithmetic.py path/to/tatqa_dataset_dev.json

Standard library only. No network, evaluation of source code, or model calls.
"""
from collections import Counter, defaultdict
from decimal import Decimal as D, ROUND_HALF_UP, localcontext
from hashlib import sha256
from pathlib import Path
from statistics import median
from unicodedata import normalize
import json
import re
import sys


def require(ok, text):
    if not ok:
        raise ValueError(text)


def read(name):
    path = Path(__file__).with_name(name + '.json')
    return json.loads(path.read_text(encoding='utf8'))


def draw(items, seed, counts, excluded):
    seen = set(excluded)
    selected = []
    remaining = counts.copy()
    for uid in sorted(items, key=lambda key: sha256((seed + key).encode()).hexdigest()):
        ctx, q = items[uid]
        source = q['answer_from']
        tab = ctx['table']['uid']
        if tab in seen or not remaining.get(source, 0):
            continue
        selected.append(uid)
        seen.add(tab)
        remaining[source] -= 1
    require(sum(remaining.values()) == 0, 'Missing tasks')
    return selected, seen


def material(context):
    rows = [json.dumps(row, separators=(',', ':'), ensure_ascii=False).strip()
            for row in context['table']['table']]
    for paragraph in context['paragraphs']:
        text = paragraph['text']
        rows.extend(text[i:i+750].strip() for i in range(0, len(text), 750))
    return [text for text in rows if text]


def number(text, offset, length):
    raw = text.encode('utf-16-le')
    require(0 <= offset < offset + length <= len(raw)//2, 'Invalid positions')
    token = raw[2*offset:2*(offset+length)].decode('utf-16-le')
    normalized = re.sub(r'[,\s$€£¥￥₹%％]', '', token.replace('−', '-'))
    if normalized.startswith('(') and normalized.endswith(')'):
        normalized = '-' + normalized[1:-1]
    require(re.fullmatch(r'[+-]?(?:\d+(?:\.\d+)?|\.\d+)', normalized), 'Invalid operand')
    return D(normalized)


def calculate(op, x):
    if op in ('copy', 'neg', 'abs'):
        require(len(x) == 1, 'Unary operator')
        return {'copy': x[0], 'neg': -x[0], 'abs': abs(x[0])}[op]
    require(2 <= len(x) <= 12, 'Arity')
    if op == 'min':
        return min(x)
    if op == 'max':
        return max(x)
    if op == 'mean':
        return sum(x) / len(x)
    if op == 'add':
        return sum(x)
    if op == 'mul':
        result = D(1)
        for v in x:
            result *= v
        return result
    a, b = x
    if op == 'sub':
        return a - b
    if op == 'div':
        return a / b
    if op == 'growth':
        return (a - b) * 100 / b
    if op == 'share':
        return 100 * a / b
    if op == 'portion':
        return a * b / 100
    raise ValueError('Unknown operation')


def cents(value):
    return D(str(value)).quantize(D('0.01'), rounding=ROUND_HALF_UP)


def verify(inputs, answer):
    if not answer or len(answer) == 2:
        return 0
    value, _, steps, operands = answer
    if value is None:
        require(not steps and not operands, 'Unexpected partial result')
        return 0
    values, referenced = {}, set()
    for name, key, start, length in operands:
        require(re.fullmatch(r'N[1-9]\d*', name) and name not in values, 'Repeated index')
        require(re.fullmatch(r'S[1-9]\d*', key), 'Invalid reference')
        values[name] = number(inputs[int(key[1:])-1], start, length)
    require(1 <= len(steps) <= 8 and 1 <= len(values) <= 32, 'Step or operand count')
    for i, (op, *names) in enumerate(steps, 1):
        referenced.update(names)
        value_id = 'R' + str(i)
        values[value_id] = calculate(op, [values[n] for n in names])
    require(referenced == set(values) - {value_id}, 'Unused or missing references')
    require(cents(values[value_id]) == D(value), 'Saved result differs from calculation')
    return 1


def unit(label):
    if label is None:
        return None
    return {'%': 'percent', '％': 'percent'}.get(label.strip(), label.strip().lower())


def score(q, answer):
    valid = bool(answer) and answer[0] is not None
    amount = valid and cents(q['answer']) == cents(answer[0])
    return int(amount), int(amount and unit(answer[1]) == q['scale'])


def same(a, b):
    if a[0] is None or b[0] is None:
        return a[0] == b[0]
    def label(u):
        normalized = normalize('NFKC', u).strip().lower()
        return '%' if normalized in ('percent', '百分比') else normalized
    return a[0] == b[0] and label(a[1]) == label(b[1])


def report(items, ids, samples, fresh):
    count = 0
    groups = defaultdict(Counter)
    times = defaultdict(list)
    matched = defaultdict(dict)
    seen = set()
    for record in samples['records']:
        route, idx, ms, *details, calls = record
        require(0 <= idx < len(ids), 'Invalid selection index')
        context, q = items[ids[idx]]
        excerpts = material(context)
        key = (route, 'paired' if fresh else details[0])
        require((key, idx) not in seen, 'Repeated case')
        seen.add((key, idx))
        g = groups[key]
        times[key].append(ms)
        g['n'] += 1
        g['calls'] += len(calls)
        for call in calls:
            g['input'] += call[-3] or 0
            g['output'] += call[-2] or 0
            g['unknown'] += int(None in call[-3:-1])
        if fresh:
            status, local, first, independent, resolved = details
            roles = Counter(c[0] for c in calls)
            require(max(roles.values(), default=0) <= 2 and len(calls) <= 6, 'Exceeded request budget')
            count += verify(excerpts, first) + verify(excerpts, resolved)
            if status == 'review':
                require(local == same(first, independent) == ('resolve' not in roles), 'Comparison mismatch')
                require(local == (resolved is None), 'Missing resolution')
                last = first if local else resolved
            else:
                g['failed'] += 1
                last = None
            g['saved'] += int(local)
            _, direct = score(q, independent)
            _, before = score(q, first)
            numeric, final = score(q, last)
            matched[route, 'estimate'][idx] = direct
            matched[route, 'formula'][idx] = before
            g['direct'] += direct
            g['first'] += before
            g['agreedWrong'] += int(local and not final)
            g['fixed'] += int(not before and final)
            g['lost'] += int(before and not final)
        else:
            mode, answer = details
            require(1 <= len(calls) <= (2 if mode == 'calculate' else 1), 'Request count')
            require(len(answer) == (4 if mode == 'calculate' else 2), 'Wrong output shape')
            count += verify(excerpts, answer)
            numeric, final = score(q, answer)
            g['first'] += int(len(calls) == 1 and final)
            g['failed'] += int(answer[0] is None and calls[-1][-1] != 'blank')
        matched[key][idx] = final
        g['numeric'] += numeric
        g['final'] += final
        g[q['answer_from']] += final
    columns = ['n', 'first', 'numeric', 'final', 'table', 'table-text', 'calls', 'failed']
    if fresh:
        columns += ['direct', 'saved', 'agreedWrong', 'fixed', 'lost']
    columns += ['input', 'output', 'unknown']
    print('\nVerified formulas:', count)
    print('Route and mode    ', *columns, 'medianMs')
    require(len(groups) == (3 if fresh else 8), 'Route missing')
    for key, group in sorted(groups.items()):
        require(group['n'] == len(ids), 'Truncated route')
        print(' '.join(key).ljust(19), *(group[c] for c in columns), median(times[key]))
    comparisons = [('estimate', 'paired'), ('formula', 'paired')] if fresh else [('direct', 'calculate')]
    print('Same question: first only, second only, both right, both wrong')
    for route in sorted({route for route, _ in groups}):
        for a, b in comparisons:
            x, y = matched[route, a], matched[route, b]
            outcomes = Counter((x[i], y[i]) for i in range(len(ids)))
            print(route, a, 'vs', b, *(outcomes[z] for z in [(1,0), (0,1), (1,1), (0,0)]))

    return matched, groups, times


def main(path):
    raw = Path(path).read_bytes()
    items = {q['uid']: (context, q) for context in json.loads(raw)
             for q in context['questions'] if q['answer_type'] == 'arithmetic'}
    used, batches = set(), {}
    for fresh, name, split in [(False, 'numbers', (60, 60)), (True, 'numbers-fresh', (64, 32))]:
        sample = read(name + '-set')
        require(sha256(raw).hexdigest() == sample['sha256'], 'Different development dataset')
        ids, used = draw(items, sample['seed'], dict(zip(['table', 'table-text'], split)), used)
        require(ids == sample['records'], 'Selection differs')
        with localcontext() as ctx:
            ctx.prec = 80
            batches[name] = report(items, ids, read(name), fresh)
    return batches


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Pass the path to tatqa_dataset_dev.json')
    main(sys.argv[1])
