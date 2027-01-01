import { t, tidy, id, fmt, cut } from './common.mjs'

const labels =
  /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]\s*)?(?:(?:todo|action(?: item)?|待办|行动项|任务|已完成|done|completed)\s*[:：]\s*)?/i
export const taskFlag =
  /^\s*(?:[-*•]\s*)?(?:\[[xX ✓]?\]|todo\b|action(?: item)?s?\b|follow[- ]up\b|待办|行动项|任务[：:]|跟进[：:]|下一步[：:]|需执行|负责人[：:]|已完成[：:]|done[：:]|completed[：:])/i
export const isDecision = (s) =>
  /^\s*(?:[-*•#]+\s*)?(?:决定|决议|结论|已定|已决定|达成一致|确认[：:]|(?:decision|agreed|resolved|finding)\b)/i.test(
    s,
  )
export const isContext = (s) =>
  isDecision(s) || /^\s*(?:[-*•#]+\s*)?(?:风险|risk\b|注意|提醒|背景|context\b)/i.test(s)
const pending =
  /(?:负责人|责任人|执行人|分工)(?:是|为|[：:])?\s*(?:未定|待定|暂缺|待分配|未安排|未确认|待认领|未明确)|待(?:分配|安排|认领|指派)|尚未分工|还需确认|需要确认|待确认[。.!！]?$|(?:owner|assignee)\s*[:=]?\s*(?:tbd|unknown|unassigned)\b|\bneeds? (?:an? )?(?:owner|assignment|confirmation)\b/i
const unassigned =
  /^(?:未定|待定|暂缺|待分配|未安排|未确认|待认领|未明确|无|待补充|未知|某人|tbd|unknown|unassigned|none|n\/?a|—|--*)$/i
export const explicitValue = (value) => (unassigned.test(tidy(value)) ? '' : tidy(value))
const ownerPatterns = [
  /(?:负责人|责任人|执行人|owner|assignee)\s*[:：=]\s*@?([\p{L}\p{N}_.-]{1,40})/iu,
  /(?:^|[\s:：,，·])@([\p{L}\p{N}_.-]{1,40})(?=$|[\s:：,，。；;!！])/iu,
  /(?:^|[\s:：，,；;])(?:由|请|交给|安排)?\s*([\p{L}\p{N}_.-]{1,15}?)[ \t]*(?:负责(?!人)|牵头|跟进(?!人))/iu,
  /(?:^|\s)(?:assigned to|owned by)\s+@?([A-Z][\p{L}\p{N}_-]{0,30})\b/iu,
  /^(?:@)?([A-Z][\p{L}\p{N}_-]{0,30}(?: [A-Z][\p{L}_-]{1,26})?)\s+(?:will|to|is responsible for)\s+/u,
]
function ownerOf(s) {
  for (const re of ownerPatterns) {
    const m = re.exec(s)
    if (!m || s.includes('@' + m[1] + '/')) continue
    const owner = explicitValue(m[1].replace(/[.。]+$/, ''))
    if (
      !owner ||
      /^(?:我|我们|他|她|你|大家|谁|有人|自己|全员|本人|I|we|he|she|they|you|it|this|that|who|team|need|please|plan|next|how|when|subject|what|the|send|email|reply|follow|due|assign|action|todo)$/i.test(
        owner,
      )
    )
      return ''
    return owner
  }
  return ''
}
const datePattern =
  /(?:\b(?:19|20)\d{2}[-/.]\d\d?[-/.]\d\d?\b|(?:(?:19|20)\d{2}\s*年\s*)?\d{1,2}\s*月\s*\d{1,2}\s*[日号]?|(?:下|本|这)?(?:周|星期)[一二三四五六日天](?:上午|下午|晚上)?|今天|明天|后天|月底|\b(?:(?:next|this)\s+)?(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|tomorrow|today|tonight|EOD)\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+20\d\d)?\b|\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+20\d\d)?\b)/gi
export function dueOf(text) {
  const hits = [...text.matchAll(datePattern)]
  const marked = hits.filter(
    (m) =>
      /(?:截止(?:日期|时间|到|至)?|最迟|不晚于|期限|by|before|due(?: date)?|deadline)\s*[:：=]?\s*$/i.test(
        text.slice(0, m.index),
      ) || /^\s*(?:之前|前|截止)/.test(text.slice(m.index + m[0].length)),
  )
  const dates = [...new Set((marked.length ? marked : hits).map((m) => m[0].trim()))]
  return dates.length === 1 ? dates[0] : ''
}
export function assigned(text) {
  if (isContext(text) || /^#{1,6}\s/.test(text) || /\bversion\s+v?\d+\.\d+|\/commit\/[\da-f]{7,}/i.test(text))
    return false
  if (taskFlag.test(text) || pending.test(text)) return true
  const s = text.replace(labels, '')
  return (
    !!ownerOf(s) ||
    /(?:^|[：:])(?:我|我们)负责(?!人)/.test(s) ||
    /^(?:请.{1,9}(?:负责(?!人)|完成|确认|提交)|I will |We will )/i.test(s)
  )
}
function removeAssignedFields(s, owner, due) {
  let body = s
  if (owner) {
    const start = body
      .replace(/^(?:负责人|责任人|执行人|owner|assignee)\s*[:：=]\s*/i, '')
      .replace(/^(?:由|请|交给|安排)\s*/, '')
      .replace(/^@/, '')
    if (start.startsWith(owner)) {
      const rest = start.slice(owner.length)
      if (/^(?:\s|[,，:：.。]|负责|牵头|跟进)/.test(rest))
        body = rest
          .replace(/^[，,：:\s]+/, '')
          .replace(/^(?:负责(?!人)|牵头|(?:will|to|is responsible for)\s+)/i, '')
          .trim()
    }
    for (const marker of [
      '负责人：',
      '责任人：',
      '负责人:',
      'Owner: ',
      'owner: ',
      'Assignee: ',
      'assigned to ',
    ]) {
      if (body.endsWith(marker + owner)) body = body.slice(0, -marker.length - owner.length)
    }
  }
  if (due) {
    const i = body.indexOf(due)
    if (i >= 0) {
      let before = body.slice(0, i),
        after = body.slice(i + due.length)
      const marked = /(?:截止(?:日期|时间|到|至)?|最迟|不晚于|期限|by|due(?: date)?|deadline)\s*[:：=]?\s*$/i
      if (marked.test(before) || /^\s*(?:之前|前|截止)/.test(after) || /^(?:在|于)?\s*$/.test(before)) {
        before = before
          .replace(marked, '')
          .trimEnd()
          .replace(/[于在]$/, '')
          .trimEnd()
          .replace(/[，,]$/, '')
        after = after.replace(/^\s*(?:之前|前|截止)?\s*/, '')
        if (/^完成[。. ]*$/.test(after) && before) after = ''
        body = (before + after).trim()
      }
    }
  }
  return (
    body
      .replace(
        /(?:[，,；;]\s*)?(?:负责人[:：]?\s*(?:未定|待定|待分配|暂缺)|(?:owner|assignee)\s*[:=]?\s*(?:tbd|unknown|unassigned))(?=[，,。.；;]?$)/i,
        '',
      )
      .replace(/^[，,、：:\s]+|[，,；;。. ]+$/g, '')
      .trim() || s
  )
}
export function actionFrom(text, ref = null) {
  const done = /^\s*(?:[-*•]\s*)?(?:\[[xX✓]\]|(?:完成|已完成|done|completed)\s*[:：])/i.test(text)
  const body = text.replace(labels, '').trim() || text
  const owner = ownerOf(body)
  const due = dueOf(body)
  return { id: id(), text: removeAssignedFields(body, owner, due), owner, due, done, ref }
}

// Only use explicit decisions. Source notes and comments are private unless
// the user marked the item as a decision for the follow-up.
export const decisionNotes = (d) =>
  d.notes.filter(
    (n) => n.decision === true || (n.decision == null && n.tag === 'quote' && isDecision(n.text)),
  )
export const wantsMail = (goal) =>
  /跟进(?:邮件|稿|信)|可发送|邮件|回信|发给大家|总结信|通知大家|\b(?:follow[- ]?up|e-?mail|reply|recap message)\b/i.test(
    goal,
  )
export function followUp(d) {
  const options = d.mail || {}
  const decisions = options.decisions === false ? [] : decisionNotes(d)
  const open = d.actions.filter((a) => !a.done)
  const subject =
    options.subject ||
    (open.length
      ? t('Meeting follow-up · ' + fmt(open.length) + ' open', '会议跟进 · ' + fmt(open.length) + ' 项待落实')
      : d.actions.length
        ? t('Meeting follow-up · all actions complete', '会议跟进 · 事项已全部完成')
        : t('Meeting recap', '会议回顾'))
  const lines = [options.greeting || t('Hi everyone,', '大家好，'), '']
  if (decisions.length) {
    lines.push(t('Agreed in the meeting', '会议决定'))
    for (const d of decisions)
      lines.push('• ' + d.text.replace(/^(?:决定|决议|结论|已定|decision|agreed|resolved)\s*[:：]\s*/i, ''))
    lines.push('')
  }
  const pending = open.filter((a) => !a.owner || !a.due)
  const complete = open.filter((a) => a.owner && a.due)
  const task = (a) =>
    '• ' +
    [a.owner || t('Owner needed', '负责人待定'), a.text, a.due || t('Date needed', '时间待定')].join(' · ')
  if (complete.length) lines.push(t('Next steps', '请按以下分工推进'), ...complete.map(task), '')
  if (pending.length)
    lines.push(
      t('Please confirm the missing details', '以下事项还需要确认分工或时间'),
      ...pending.map(task),
      '',
    )
  if (!open.length)
    lines.push(
      d.actions.length
        ? t('All listed tasks are complete.', '清单里的事项已全部完成。')
        : t(
            'No actions are recorded. Please let me know if anything is missing.',
            '暂未记录具体分工。如有遗漏，请补充。',
          ),
      '',
    )
  lines.push(options.closing || t('Thanks!', '谢谢大家！'))
  const body = lines.join('\n')
  return {
    subject: cut(subject, 180),
    body,
    text: [subject, '', body].join('\n'),
    open: open.length,
    pending: pending.length,
  }
}
