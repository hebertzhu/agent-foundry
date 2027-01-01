import { t, tidy } from './common.mjs'
import { taskFlag, isContext, assigned } from './meeting.mjs'

const codeTask =
  /(?:代码库|仓库|代码|接口|程序|软件|网站|应用|游戏|项目|报错|编译|单元测试|缺陷|脚本|命令行|前端|后端|小程序|GitHub|\b(?:repo(?:sitory)?|cli|api|site|website|app|program|pytest|rust|cargo|java|npm|python|node\.?js|golang|typescript|javascript|git|bug|unit tests?|code|PR)\b)/i
const codeVerb =
  /开发|搭建|实现|构建|编写|写一|修复|修好|改错|改进|更新|调试|重构|排查|运行|执行|验收|测试|新增|添加|部署|创建|做个|做一|发布|\b(?:fix|debug|upgrade|refactor|build|create|implement|repair|develop|run|write|test|add)\b/i
const inbox =
  /(?:待处理|(?:本周|这周)(?:的)?任务|等我处理|需要我(?:处理|确认|批准)|我的任务|尚未处理|未完成的工作|待我(?:确认|处理)|等我确认|哪些.*还没完成|\b(?:inbox|my tasks|waiting (?:for|on) me|needs? my (?:attention|approval)|pending tasks?)\b)/i
const thisWeek = /这周|本周|这个星期|这星期|本星期|\bthis week\b/i
const ask =
  /^(?:请|帮我|给我|想要|我(?:希望|想|要)|能否|能不能|需要你|麻烦|把|根据|按|比较|汇总|合并|统计|写(?:一|份|个)|做(?:一|个|份)|整理|生成|提取|找出|梳理|列出|检查|解释|分析|核对|总结|回顾|展示|对比|对照|筛选|排除|计算|给出|提供|翻译|起草|准备|绘制|处理|找一下)|^(?:please|can you|could you|help me|i want|i need|compare|analy[sz]e|review|explain|summari[sz]e|show|extract|list|check|calculate|organize|write|draft|find|translate|prepare|make|provide|create|what|which|who|how|why|when)\b/i
const write =
  /(?:帮我写|写一|写个|想写|起草|拟一|创作|构思|设计一个|编写|写封|草拟|文案|取名|头脑风暴|\b(?:draft|write|brainstorm|compose|create|invent|design|outline)\b)/i
const needsFiles =
  /根据|这(?:份|个|几|些|篇|三|两)|附件|数据|简报|表格|比较|对比|论文|纪要|访谈|摘录|原文|文件|测量|统计|对账|转化率|证据|核对|清单|记录中|分析|\b(?:based on|attached|this (?:table|text|file)|these|data|compare|minutes|transcript|papers?|evidence|interviews?|source|files?|summari[sz]e|extract|citations?)\b/i
const tabular = (s) => {
  const lines = s.split(/\r?\n/, 3)
  return (
    lines.length > 1 &&
    ['\t', ',', ';', '|'].some(
      (sep) => lines[0].includes(sep) && lines[1].split(sep).length === lines[0].split(sep).length,
    )
  )
}
export const crossSourceGoal = (goal) =>
  /论文|访谈|文献|跨(?:文件|材料)|证据(?:矩阵|表)|共同(?:点|提到)|反复|分别怎么|各自|主题|提及|异同|\b(?:interviews?|papers?|literature|recurring|common themes?|matrix|findings|each (?:source|document)|evidence|cross.source)\b/i.test(
    goal,
  )
export function interpret(input, { hasFiles = false, kind = 'auto', template = false, as = '' } = {}) {
  const text = tidy(input)
  const route = (path, extra = {}) => ({ path, ...extra })
  if (hasFiles) return route('attached')
  if (!text) return route('empty')
  if (kind === 'text' || as === 'source') return route('source')
  if (as === 'request') return route('request')
  const head = text.slice(0, 4000)
  if (tabular(head) || taskFlag.test(head) || isContext(head)) return route('source')
  const firstLine = head.split('\n', 1)[0]
  if (
    kind === 'auto' &&
    !template &&
    text.length <= 16000 &&
    codeTask.test(firstLine) &&
    codeVerb.test(firstLine) &&
    !/会议|例会|已完成|昨天|已经|负责|待分配|\b(?:minutes|meeting|yesterday|already)\b/i.test(firstLine) &&
    !/^(?:总结|回顾|翻译|提取|解释|比较|对比|汇总|分析|summari[sz]e|explain|compare)/i.test(head) &&
    !/(?:会议纪要|写一封|写一篇|给我写|访谈|调研|write (?:an? )?(?:email|letter|article))/i.test(head)
  )
    return route('code')
  if (
    kind === 'auto' &&
    !template &&
    head.length < 260 &&
    !head.includes('\n') &&
    inbox.test(head) &&
    !/文件|材料|表中|表格|纪要|提取|extract/i.test(head)
  )
    return route('inbox', { week: thisWeek.test(head) })
  const newline = head.indexOf('\n')
  if (newline >= 0) {
    const first = head.slice(0, newline).trim(),
      rest = text.slice(newline + 1).trim()
    if (
      first.length <= 300 &&
      ask.test(first) &&
      rest &&
      (tabular(rest) ||
        rest.split(/\r?\n/, 12).some((line) => isContext(line) || assigned(line)) ||
        /[：:]$/.test(first))
    )
      return route('mixed', { goal: first, material: rest })
    if (text.length <= 4000 && ask.test(first) && needsFiles.test(head) && !assigned(first))
      return route('uncertain')
    return route('source')
  }
  if (text.length > 4000 || (assigned(head) && !/请(?:对比|比较|整理|分析|写|给|核对|统计)/.test(head)))
    return route('source')
  if (ask.test(head) || /[?？]$/.test(head)) {
    if (!template && kind === 'auto' && write.test(head) && !needsFiles.test(head)) return route('request')
    return route('missing')
  }
  if (/^(?:[#>-]|\* |.{1,16}[：:])|[。！.!]$/.test(text) || text.length > 340) return route('source')
  return route('uncertain')
}
export function nextAction(s) {
  return interpret(s.prompt, { hasFiles: s.sources.length > 0, kind: s.kind, template: !!s.template })
}
export function actionLabel(info, local) {
  return (
    {
      inbox: info.week ? t('This week', '本周待处理') : t('Open inbox', '查看待处理'),
      code: t('Review code task', '查看代码草稿'),
      request: t('Start a draft', '新建文稿'),
      missing: t('Add context', '补充材料'),
      uncertain: t('Continue', '继续'),
      source: t('Organize notes', '整理原文'),
      mixed: t('Use pasted material', '按要求整理'),
    }[info.path] || (local ? t('Organize', '本机整理') : t('Start', '开始整理'))
  )
}
export function hintFor(info, local) {
  return (
    {
      inbox: t('Opens your work on this device.', '查看当前设备上的工作，不新建成果。'),
      code: local
        ? t('Review the project and checks. No commands run yet.', '先确认项目和验收方式，不会自动执行命令。')
        : t(
            'Keep the task here. Running code requires the desktop app.',
            '这里可以保存要求，运行项目需要本机版。',
          ),
      request: t('Save these instructions in a new editable draft.', '保留写作要求，打开可编辑文稿。'),
      missing: t(
        'Add files or paste the material. Your request stays here.',
        '请添加文件或粘贴材料，要求会保留。',
      ),
      uncertain: t('Choose how to use this text in the next step.', '下一步可选作为原文或保留为需求。'),
      source: t('This text will be used as source material.', '将这段内容作为原文处理。'),
      mixed: t(
        'First line is the instruction. Remaining lines are source material.',
        '首行是要求，下面的内容作为原文。',
      ),
      attached: t('Check the suggested fields before sharing.', '本机处理，交付前请核对原文和口径。'),
    }[info.path] || t('Excel, CSV, PDF, Word, PowerPoint and text', '支持 Excel、CSV、PDF、Word、PPT 和文本')
  )
}
