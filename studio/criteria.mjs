import { t, esc } from './common.mjs'
import { label, field, area, select, check } from './ui.mjs'
const delimiters = () => ({
  '|': t('Vertical bar |', '竖线 |'),
  ',': t('Comma ,', '逗号 ,'),
  ';': t('Semicolon ;', '分号 ;'),
  tab: t('Tab', '制表符'),
})
export function ruleFields() {
  const count = (name, title, max) => label(title, field(name, '', 'type="number" min="1" max="' + max + '"'))
  return (
    '<details id="delivery-rules"><summary>' +
    t('Optional checks on the final answer', '设置成品验收条件（可选）') +
    '</summary>' +
    '<div class="pair">' +
    count('paragraphs', t('Max sections', '最多内容段数'), 8) +
    count('characters', t('Max characters in total', '正文最多字符数'), 8000) +
    '</div>' +
    label(
      t('Required phrases, one per line', '必须原样出现的内容，每行一项'),
      area('terms', '', 'maxlength="800" rows="2"'),
      t(
        'These requirements go to the final step. Use only text you agree to share.',
        '仅发给最后一步。请只写可以发给所选连接的内容。',
      ),
    ) +
    '<div class="pair">' +
    count('columns', t('Single row only · column count', '单行填表时填写列数'), 60) +
    label(t('Column separator', '列分隔符'), select('separator', delimiters(), '|')) +
    '</div>' +
    check(
      'numeric',
      t(
        'For single rows, allow only numbers without grouping or plus signs',
        '单行只接受数值，去掉千分位和正号',
      ),
    ) +
    '<small>' +
    t(
      'Leave the column count blank for prose. Row mode requires nonempty values without padding or escaped delimiters.',
      '写正文时列数留空。单行填表要求每列非空，分隔符两侧不加空格，不支持转义。',
    ) +
    '</small></details>'
  )
}
export function criteriaSummary(c) {
  if (!c) return ''
  const terms = Array.isArray(c.terms)
    ? c.terms
    : c.terms
        ?.split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
  const list = [
    c.paragraphs ? t('Max sections ', '段数上限 ') + c.paragraphs : '',
    c.characters ? t('Max characters ', '字符上限 ') + c.characters : '',
    c.columns ? c.columns + t(' fields with ', ' 列，用 ') + delimiters()[c.separator] + t('', ' 分隔') : '',
    c.columns && c.numeric ? t('Plain numbers', '仅数值') : '',
    terms?.length ? t('Required wording ', '必含 ') + terms.join(' / ') : '',
  ].filter(Boolean)
  return list.length ? '<p>' + t('Final step checks · ', '成品验收 · ') + esc(list.join(' · ')) + '</p>' : ''
}
export function describeIssue(i) {
  if (i.type === 'missing') return t('Missing required text · ', '缺少指定内容 · ') + i.term
  if (i.type === 'numeric')
    return (
      t('Plain numbers needed in columns ', '请用不带单位、正号和千分位的数值填写列 ') + i.invalid.join(', ')
    )
  if (i.type === 'row')
    return (
      t('Expected a single row of ', '应为一行 ') +
      i.limit +
      t(' fields with ', ' 列，用 ') +
      delimiters()[i.separator] +
      t(' and no padding.', ' 分隔，各列非空且前后不留空格。')
    )
  return (
    (i.type === 'characters' ? t('Characters', '正文字符数') : t('Sections', '内容段数')) +
    ' · ' +
    i.actual +
    ' / ' +
    i.limit
  )
}
