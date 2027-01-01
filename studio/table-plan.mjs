import { suggest, describe, matchFilter, exportedSeries, numeric } from './analysis.mjs'
import { id, t, tidy, cut } from './common.mjs'
import { displayRequest, withPrecision } from './precision.mjs'

// Local, finite grammar. A mentioned condition has to be bound to one column
// and to actual data. A rejected condition travels to the review screen.
const lower = (s) => tidy(s).toLowerCase()
const clean = (s) => s.replace(/^[\s"'“‘「【]+|[\s"”’」】']+$/g, '')
const word = /[a-z\d_]/i
const prefix = (s, name) =>
  s.startsWith(name) && !(word.test(name.at(-1)) && s.length > name.length && word.test(s[name.length]))
function occurrences(s, cols) {
  const hits = []
  for (const c of cols) {
    const name = lower(c.name)
    if (!name || name.length > s.length) continue
    let at = 0
    while ((at = s.indexOf(name, at)) >= 0) {
      const end = at + name.length
      if (
        !(at && word.test(s[at - 1]) && word.test(name[0])) &&
        !(end < s.length && word.test(s[end]) && word.test(name.at(-1)))
      )
        hits.push({ ...c, at, end })
      at = end
    }
  }
  hits.sort((a, b) => a.at - b.at || b.end - a.end)
  const visible = []
  for (const h of hits) if (!visible.length || h.at >= visible.at(-1).end) visible.push(h)
  return visible
}
// "Use this week's file only" declares which input was supplied. It does
// not identify a value in a status column. Only accept a complete clause.
const clauseBreak = /([，,。；;？！?!\n]|(?<!\d)\.(?:\s|$))/u
const filePeriod =
  /^(?:(?:请)?(?:只|仅)(?:用|使用|看|读取)(?:这|本|上|下)(?:周|月|季度)的(?:文件|工作簿|表格)|(?:please )?(?:use|read) (?:only (?:this|last|next) (?:week|month|quarter)['’]s (?:file|workbook|spreadsheet)|(?:this|last|next) (?:week|month|quarter)['’]s (?:file|workbook|spreadsheet) only))$/i
const inputScope = (goal) =>
  goal
    .split(clauseBreak)
    .filter((s) => !filePeriod.test(s.trim()))
    .join('')
export function scopeNote(report) {
  if (report.kind !== 'table' || !report.goal || inputScope(report.goal) === report.goal) return ''
  return t(
    'The file defines the period. Check its dates. No relative date filter was applied.',
    '统计期以文件为准。请核对文件日期，未按相对日期自动筛行。',
  )
}
const requestedList =
  /^(?:请|并|另|再|同时|还|并且)*(?:列出|给出|附上|附带|显示|导出|标注|注明|写明|提供)(?:所|被|已)?(?:排除|筛除|剔除|过滤掉)(?:掉)?的(?:订单号|订单编号|编号|发票号|行号|记录|明细|数据行)(?:清单|列表)?$/
function conditionParts(goal) {
  const requests = []
  const words =
    /排除|去掉|剔除|不包?含|忽略|只(?:统计|保留|计算|看|含)|仅(?:统计|保留|计算|看|含)|\b(?:exclud(?:e|ing)|ignore|omit|without|(?:keep|include|count|show|use)\s+only)\b/gi
  const negative = /^(?:排除|去掉|剔除|不|忽略|exclud|ignore|omit|without)/i
  for (const clause of goal.split(/[，,。；;？！?!\n]|(?<!\d)\.(?:\s|$)/u)) {
    if (requestedList.test(clause.trim()) || filePeriod.test(clause.trim())) continue
    const all = [...clause.matchAll(words)]
    for (let i = 0; i < all.length; i++) {
      const m = all[i]
      let raw = clause
        .slice(m.index + m[0].length, all[i + 1]?.index)
        .replace(/(?:并且|并|\band)\s*$/i, '')
        .trim()
      raw = raw.split(
        /\s+(?:by|grouped by|then|and (?:group|show|sum|sort|calculate|compare))\b|(?:并|再)?按(?:照)?|并(?:统计|汇总|比较|计算)/i,
      )[0]
      const exclude = negative.test(m[0])
      const parts = exclude ? raw.split(/、|以及|\s+and\s+/i) : [raw]
      for (const p of parts) requests.push({ phrase: p, exclude })
    }
    if (!all.length) {
      const m = /(?:^|[\s，])(.{1,60}?)(?:订单|记录|数据)?(?:不算|不计入|不统计|不参与)/.exec(clause)
      if (m) requests.push({ phrase: m[1], exclude: true })
      const only = /^\s*(.+?)\s+only\s*$/i.exec(clause)
      if (only) requests.push({ phrase: only[1], exclude: false })
    }
  }
  return requests
}
const suffixes =
  /(?:的?(?:订单|行|记录|的数据|数据|项目|样本|单据|发票)|\s+(?:orders?|rows?|records?|entries|invoices?|transactions?))$/i
function bind(table, cols, { phrase, exclude }, metric) {
  let raw = clean(phrase),
    col = -1
  const explicit = cols
    .filter((c) => prefix(lower(raw), lower(c.name)))
    .sort((a, b) => b.name.length - a.name.length)[0]
  if (explicit) {
    const rest = raw.slice(tidy(explicit.name).length)
    if (
      /^\s*(?:为|等于|是|[:：=]|以|开头|[<>]|大于|小于|至少|至多|不小于|不大于|包含|\b(?:is|equals|starts?|starting|begins?|beginning|contains?)\b)/i.test(
        rest,
      )
    ) {
      raw = clean(rest.replace(/^\s*(?:为|等于|是|[:：=]+|\bis\b|\bequals?\b)\s*/i, ''))
      col = explicit.col
    }
  }
  let test = exclude ? 'ne' : 'eq'
  const candidates = [raw, clean(raw.replace(suffixes, ''))]
  let value = candidates.at(-1)
  const start =
    /^(?:以\s*(.+?)\s*(?:开头|为前缀)(?:的.*)?|(?:开头为?|前缀为?|(?:starts?|begins?|starting|beginning)\s+with)\s*(.+))$/i.exec(
      value,
    )
  const cmp = /^(>=|<=|>|<|大于|小于|至少|至多|不小于|不大于)\s*(.+)$/.exec(value)
  if (/^(?:缺失|空白|空值|未填|blank\b|missing\b|empty\b)/i.test(value)) {
    test = exclude ? 'present' : 'empty'
    col = col < 0 ? metric : col
    value = ''
  } else if (start) {
    test = exclude ? 'notStartsWith' : 'startsWith'
    value = clean(start[1] || start[2])
  } else if (cmp) {
    const op = {
      '>': 'gt',
      '<': 'lt',
      '>=': 'ge',
      '<=': 'le',
      大于: 'gt',
      小于: 'lt',
      至少: 'ge',
      至多: 'le',
      不小于: 'ge',
      不大于: 'le',
    }[cmp[1]]
    test = exclude ? { gt: 'le', lt: 'ge', ge: 'lt', le: 'gt' }[op] : op
    value = clean(cmp[2])
    if (col < 0 || numeric(value) === null) return null
  } else if (col >= 0 && /^(?:包含|contains?\s+)/i.test(value)) {
    test = exclude ? 'notContains' : 'contains'
    value = clean(value.replace(/^(?:包含|contains?\s+)/i, ''))
  }
  if ((!value && !['empty', 'present'].includes(test)) || value.length > 300) return null
  const search = ['ne', 'eq'].includes(test) ? new Set(candidates) : [value]
  for (const wanted of search) {
    if (!wanted && value) continue
    const f = { test, value: wanted }
    const hits = cols.filter(
      (c) => (col < 0 || c.col === col) && table.rows.some((r) => matchFilter(f, r.cells[c.col]) !== exclude),
    )
    if (hits.length === 1) return { ...f, col: hits[0].col }
    if (hits.length > 1) return null
  }
  return null
}

const bothQuartiles = /(?<!上|下|第[一三13])四分位(?:数)?|\bquartiles\b/i
const statistics = [
  ['median', /中位数?|中值|第?50\s*百分位|\bmedian\b|\bp50\b/i],
  ['q1', /(?:下|第一|第1)四分位|第?25\s*百分位|\bq1\b|\bp25\b|(?:lower|first) quartile/i],
  ['q3', /(?:上|第三|第3)四分位|第?75\s*百分位|\bq3\b|\bp75\b|(?:upper|third) quartile/i],
  ['stdev', /标准差|\b(?:std|stdev|stddev|standard deviation)\b/i],
  ['avg', /平均|均值|\b(?:average|mean|avg)\b/i],
  ['min', /最小值|\bminimum\b|\bmin\b/i],
  ['max', /最大值|\bmaximum\b|\bmax\b/i],
  [
    'valid',
    /有效(?:样本|记录|观测|数|值)|\b(?:valid|numeric|non[- ]missing)\s+(?:counts?|values?|observations?|samples?|n)\b/i,
  ],
  [
    'missing',
    /(?<!排除|忽略|剔除)缺失(?:值|数|量|情况|样本|记录)?|空值数|\b(?:count(?: of)? missing|missing (?:counts?|values?|observations?|samples?))\b/i,
  ],
]
const distinct = /去重|不重复|独立(?:订单|发票|用户|客户)|\b(?:distinct|unique)\b/i
const orderCount =
  /订单(?:总)?数|多少(?:笔|单)|几(?:笔|单)|\b(?:number of orders|orders? count|count (?:the )?orders)\b/i
const rowCount = /记录数|行数|多少条|\b(?:row count|count rows|number of (?:rows|records))\b/i
const addUp = /求和|加总|合计|总量|汇总|\b(?:sum|total|totals)\b/i
const shareOfTotal =
  /占(比|多少|总|几成)|份额|\bshare(?:s)?\b|(?:percent(?:age)?|%) of (?:the )?(?:total|all)/i
const idField = /订单(?:号|ID|编号)|发票(?:号|ID|编号)|(?:order|invoice)[ _-]?(?:no|id|number)\b/i
const ratioSign = /(?:除以|除上|÷|\/|\bdivided by\b|\bover\b)/i
function fraction(goal, mentions) {
  const divider = ratioSign.exec(goal)
  if (divider) {
    const left = mentions.filter((h) => h.end <= divider.index).at(-1)
    const right = mentions.find((h) => h.at >= divider.index + divider[0].length)
    if (left && right && left.col !== right.col && !/[，。;,；]/.test(goal.slice(left.end, right.at)))
      return [left, right]
    if (divider[0] !== '/') return []
  }
  for (let i = 1; i < mentions.length; i++) {
    const a = mentions[i - 1],
      b = mentions[i],
      between = goal.slice(a.end, b.at).trim()
    if (
      (/^(?:占|占到|占总|占总的)$/.test(between) ||
        (/^to$/i.test(between) && /ratio (?:of )?\s*$/i.test(goal.slice(0, a.at)))) &&
      a.col !== b.col
    )
      return [a, b]
  }
  return null
}
function groupColumns(cols, mentions, goal, fallback) {
  if (
    /不分组|整体统计|全表合计|所有(?:记录|数值)?|without group|all rows combined|across all (?:rows|groups)/i.test(
      goal,
    )
  )
    return { key: -1, secondary: -1, period: 'raw' }
  const explicit = mentions.filter((h) =>
    /(?:按(?:照)?|每(?:个|种)?|各(?:个)?|分组[为是：:]|\b(?:by|per|for each)\b)\s*["“‘'「【]?\s*$/i.test(
      goal.slice(0, h.at),
    ),
  )
  const base = explicit[0]
  const second =
    base &&
    mentions.find(
      (n) =>
        n.at >= base.end &&
        n.col !== base.col &&
        /^(?:和|及|与|、|\band\b)$/i.test(goal.slice(base.end, n.at).trim()) &&
        (!n.number || /分组/.test(goal.slice(n.end, n.end + 3))),
    )
  const date = cols.find((c) => c.date && mentions.some((m) => m.col === c.col)) || cols.find((c) => c.date)
  const timescale = /按月|每月|月度|by month|monthly|per month/i.test(goal)
    ? 'month'
    : /季度|quarter/i.test(goal)
      ? 'quarter'
      : /按年|每年|by year|yearly/i.test(goal)
        ? 'year'
        : /按日|按天|每天|daily|by day/i.test(goal)
          ? 'day'
          : ''
  if (
    !base &&
    !timescale &&
    !/(?:按|各|每|分组|排名|哪个|对比|比较|分布|\b(?:by|per|each|group|rank|which|compare|breakdown|distribution)\b)/i.test(
      goal,
    ) &&
    /(?:合计|总额|平均|均值|中位|标准差|四分位|计数|求和|\b(?:sum|total|average|mean|median|count|deviation|ratio|quartile)\b)/i.test(
      goal,
    )
  )
    return { key: -1, secondary: -1, period: 'raw' }
  if (timescale && date)
    return { key: date.col, secondary: base && base.col !== date.col ? base.col : -1, period: timescale }
  return {
    key: base?.col ?? fallback.key,
    secondary: second?.col ?? -1,
    period: base ? 'raw' : fallback.period,
  }
}
// Match a translation only if a single header can satisfy it. All saved
// formulas and evidence continue to use the original column names.
const equivalents = [
  ['物种', 'species'],
  ['体重', 'body_mass_g', 'body mass', 'body mass (g)'],
  ['国家', 'country'],
  ['发票号', 'InvoiceNo', 'Invoice ID'],
  ['订单号', 'Order ID', 'OrderNo'],
  ['渠道', 'channel'],
  ['访客数', 'visitors'],
  ['城市', 'city'],
  ['数量', 'quantity'],
  ['日期', 'date'],
  ['实收', 'net revenue'],
  ['金额', 'amount'],
  ['销售额', 'sales'],
  ['地区', 'region'],
  ['状态', 'status'],
  ['年龄', 'age'],
]
function translateFields(s, headers) {
  const byName = new Map(headers.map((h) => [lower(h), h]))
  const groups = headers.filter((h) => /^(?:组|小组|组别|分组|团队|group|team)$/i.test(tidy(h)))
  if (groups.length === 1 && !byName.has('组'))
    s = s.replace(
      /(按照?\s*)组(?=\s*(?:求|统|计|比|汇|看|排|分|列|查|算|的|[。？，,]|$))/g,
      (_, prefix) => prefix + groups[0],
    )
  for (const set of equivalents) {
    const existing = set.map((a) => byName.get(lower(a))).filter(Boolean)
    if (existing.length !== 1 || existing[0].length > 80) continue
    for (const alias of set) {
      if (byName.has(lower(alias))) continue
      if (/^[\u4e00-\u9fff]+$/.test(alias)) s = s.replaceAll(alias, () => existing[0])
      else {
        const key = alias.replaceAll('(', '\\(').replaceAll(')', '\\)')
        s = s.replace(new RegExp('\\b' + key + '\\b', 'gi'), () => existing[0])
      }
    }
  }
  return s
}
export function analysisPlan(table, request = '', single = true) {
  const goal = translateFields(tidy(request).slice(0, 4000), table.headers)
  const initial = suggest(table, goal)
  const gaps = []
  if (!goal) return { views: [initial], gaps }
  const cols = describe(table)
  const mentions = occurrences(lower(goal), cols)
  const grouped = groupColumns(cols, mentions, goal, initial)
  const usable = (c) => c.col !== grouped.key && c.col !== grouped.secondary
  const numbers = [
    ...new Map(
      mentions.filter((h) => usable(h) && h.number && !idField.test(h.name)).map((c) => [c.col, c]),
    ).values(),
  ]
  const primary =
    numbers[0] ||
    cols.find((c) => usable(c) && c.number && c.col === initial.metric && !idField.test(c.name)) ||
    cols.find((c) => usable(c) && c.number && !idField.test(c.name))
  const filters = []
  const gap = (kind, text, extra = {}) => gaps.push({ kind, text: cut(text, 170), ...extra })
  const { ambiguous, decimals } = displayRequest(request)
  if (ambiguous)
    gap(
      'unsupported',
      t('Set zero to six decimal places for each measure.', '请在各项分析中分别设置 0 至 6 位小数。'),
    )
  for (const where of goal.matchAll(
    /(?:按照?|\b(?:by|per|for each)\b)\s*["“‘'「【]?([^,，。；;?!？！\n]+)/gi,
  )) {
    const name = lower(where[1])
    if (/(?:divided|sort(?:ed)?|order(?:ed)?|rank(?:ed)?)\s*$/i.test(goal.slice(0, where.index))) continue
    if (/^(?:月|季|年|日(?!期)|天|month|quarter|year|day)/i.test(name)) {
      if (!cols.some((c) => c.date || prefix(name, lower(c.name))))
        gap('group', t('Choose the time column.', '请选择日期列。'))
      continue
    }
    if (
      /^(?:照|从|以上|该|下|此|原|要求|照常|同|这个|字母|降序|升序|大小|高低|上述|不同|the |name|value|size|descending|ascending)/i.test(
        name,
      )
    )
      continue
    const match = cols.find((c) => prefix(name, lower(c.name)))
    if (!match && !/^\d/.test(name)) {
      gap(
        'group',
        t('No grouping column matched · ', '没有匹配的分组列 · ') +
          cut(where[1].replace(/^(\S{1,25}?)(?:求|统计|汇总|分组|计算|比较|排名).*/u, '$1'), 60),
      )
      break
    }
  }
  // A dated table or a choice between files still needs confirmation.
  const timeRequest =
    single &&
    !cols.some((c) => c.date || /日期|时间|月份|年月|星期|\b(?:date|time|month|week|year)\b/i.test(c.name))
      ? inputScope(goal)
      : goal
  if (
    /(?:过去|最近|近|前)\s*\d+\s*(?:天|周|个月)|(?:上|本|这|下)(?:周|星期|个?月|季度|一年|年度)(?!报)|(?:今天|昨日|昨天|今年|去年)|\b(?:last|this|past|next) (?:\d+ )?(?:week|month|quarter|year|day)s?\b|\b(?:yesterday|today)\b/i.test(
      timeRequest,
    )
  )
    gap(
      'unsupported',
      t(
        'No calendar range applied. Set a date condition or provide the period separately.',
        '相对日期未换算。请先筛选时间段，或提供该时段的文件。',
      ),
    )
  // A request for a different financial measure must not silently
  // turn into the first numeric column. A user can bind an alternate name.
  const metrics =
    /销售额|实收|利润|毛利|佣金|成本|营收|单价|收入|客单价|访客数|付款人数|年龄|体重|\b(?:revenue|quantity|profit|costs?|age|visitors)\b/gi
  for (const m of goal.matchAll(metrics)) {
    if (!mentions.some((h) => h.at <= m.index && m.index < h.end)) {
      gap('measure', t('Choose a column for ', '请指定对应列 · ') + m[0])
      break
    }
  }
  const parts = conditionParts(goal)
  for (const part of parts.slice(0, 7)) {
    const f = bind(table, cols, part, primary?.col ?? -2)
    if (!f || filters.length >= 6) gap('filter', part.phrase || goal, { exclude: part.exclude })
    else if (!filters.some((v) => v.test === f.test && v.col === f.col && v.value === f.value))
      filters.push(f)
  }
  if (parts.length > 7) gap('unsupported', t('More than six conditions', '条件超过六条'))
  if (
    /(?:同比|环比|增长率|加权平均|总体标准差|方差|相关系数|置信区间|加权均值|置信度|显著性检验|复合增长|百分位(?!数)|\b(?:correlation|variance|growth rate|confidence interval|weighted (?:mean|average)|population (?:std|standard deviation)|yoy|mom|p(?:90|95|99))\b)/i.test(
      goal,
    )
  )
    gap(
      'unsupported',
      t('A requested statistic needs a different calculation.', '部分指标需要其他计算方法。'),
    )
  const views = []
  const add = (op, column, denominator) => {
    const metric = column?.col ?? 0
    if (views.some((v) => v.op === op && v.metric === metric && v.denominator === denominator?.col)) return
    views.push({
      ...initial,
      ...grouped,
      id: id(),
      op,
      metric,
      ...(denominator ? { denominator: denominator.col } : {}),
      filters: filters.map((f) => ({ ...f })),
      sort: grouped.period !== 'raw' ? 'name' : op === 'min' ? 'asc' : 'desc',
    })
  }
  if (exportedSeries(table, goal)) return { views: [withPrecision({ ...initial, filters }, decimals)], gaps }
  const pair = fraction(goal, mentions.filter(usable))
  const needsRatio =
    pair ||
    /(?:转化|比|点击|通过|付款|支付|成交|流失|退货|退款|开通|复购|到访|出勤|完成|留存|注册|达成)率|\b(?:conversion rate|ratio|click.through rate|success rate|retention rate)\b/i.test(
      goal,
    )
  if (needsRatio && !pair?.length && !numbers.some((h) => /率|rate|ratio/i.test(h.name)))
    gap('ratio', t('Which sums should be divided?', '要用哪两列的合计相除？'))
  if (pair?.length) add('ratio', ...pair)
  const names = cols.map((c) => lower(c.name))
  if (mentions.some((h) => names.indexOf(lower(h.name)) !== names.lastIndexOf(lower(h.name))))
    gap(
      'unsupported',
      t(
        'Column names differ only in letter case. Rename them first.',
        '有列名仅大小写不同，请先改名以消除歧义。',
      ),
    )
  const wantsStats = statistics.filter(
    ([op, test]) => test.test(goal) || (['q1', 'q3'].includes(op) && bothQuartiles.test(goal)),
  )
  const wantsDistinct = distinct.test(goal)
  const wantsOrders = orderCount.test(goal) && !numbers.some((n) => /订单数|^orders$/i.test(n.name))
  const wantedId = cols.find((c) => usable(c) && idField.test(c.name))
  const distinctTarget =
    mentions
      .filter(usable)
      .find(
        (c) =>
          /(?:去重|独立|不重复|\b(?:distinct|unique)\b)\s*$/i.test(goal.slice(0, c.at)) ||
          /^(?:去重|的不重复)/.test(goal.slice(c.end)),
      ) ||
    (wantsOrders || /发票|invoice/i.test(goal) ? wantedId : null) ||
    mentions.filter(usable).find((h) => !h.number) ||
    (initial.op === 'distinct' ? cols[initial.metric] : null)
  const statsFor = new Map()
  if (wantsStats.length || (!pair && shareOfTotal.test(goal))) {
    if (!primary) gap('measure', t('Which numeric column should be used?', '请选择要统计的数字列。'))
    if (wantsStats.length && numbers.length > 1) {
      for (const [op, test] of wantsStats) {
        const found = test.exec(goal)
        if (!found) continue
        const before = numbers.find(
          (n) => n.end <= found.index && /^\s*(?:的|列)?\s*$/.test(goal.slice(n.end, found.index)),
        )
        const after = numbers.find(
          (n) =>
            n.at >= found.index + found[0].length &&
            /^\s*(?:of|for|the)?\s*$/i.test(goal.slice(found.index + found[0].length, n.at)),
        )
        if (before || after) statsFor.set(op, before || after)
      }
      if (statsFor.size !== wantsStats.length || numbers.some((n) => ![...statsFor.values()].includes(n)))
        gap('measure', t('Select the column for these statistics.', '这些统计指标对应哪一列？'))
    }
  }
  const targets = numbers.length ? numbers : primary ? [primary] : []
  const explicitTotal = /求和|加总|合计|总量|\bsum\b/i.test(goal)
  const sumAndMissing =
    wantsStats.length &&
    wantsStats.every(([op]) => ['missing', 'valid'].includes(op)) &&
    numbers.some((n) => /^(?:和|与|、|以及|\s+and\s+)/i.test(goal.slice(n.end)))
  if (!wantsStats.length || explicitTotal || sumAndMissing)
    for (const c of targets) {
      if (wantsDistinct && c.col === distinctTarget?.col) continue
      if (
        (wantsDistinct || wantsOrders || rowCount.test(goal) || initial.op === 'count') &&
        !numbers.length &&
        !shareOfTotal.test(goal)
      )
        continue
      if (pair?.some((n) => n.col === c.col) && !addUp.test(goal)) continue
      if (needsRatio && !pair?.length && !numbers.length) continue
      add('sum', c)
    }
  for (const [op] of wantsStats) add(op, statsFor.get(op) ?? primary)
  if (wantsDistinct) {
    if (distinctTarget) add('distinct', distinctTarget)
    else gap('unsupported', t('Specify the identifier to count once.', '请指定需要去重的编号列。'))
  }
  if (wantsOrders) {
    if (wantedId) add('distinct', wantedId)
    else
      gap(
        'unsupported',
        t('No order ID. Confirm whether a row equals an order.', '没找到订单号，请确认是否一行一单。'),
      )
  }
  if (rowCount.test(goal) || (wantsOrders && !wantedId)) add('count')
  if (shareOfTotal.test(goal) && !pair?.length) add('share', primary)
  if (!views.length) views.push({ ...initial, ...grouped, filters })
  if (views.length > 12)
    gap('unsupported', t('At most twelve calculations per report', '一份报告最多保留十二项计算'))
  return { views: views.slice(0, 12).map((v) => withPrecision(v, decimals)), gaps }
}
