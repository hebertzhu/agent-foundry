// Render only the public outcomes at build time. The executable stays in the local app.
import { t, esc, fmt } from '../studio/common.mjs'
import { icon } from '../web/icons.mjs'
import manifest from '../records/4/sphinx-set.json' with { type: 'json' }
import study from '../records/4/sphinx.json' with { type: 'json' }

function issues() {
  return new Map([
    [
      417,
      [
        t('A missing comma', '消失的逗号'),
        t(
          'Keep the comma in (1,). Writing (1) changes what the example means in Python.',
          '文档把 (1,) 写成了 (1)。少了逗号，Python 就会把它当成数字。',
        ),
      ],
    ],
    [
      410,
      [
        t('A link to the wrong object', '链接指错对象'),
        t(
          'A variable links to an unrelated name elsewhere in the project. Stop the unwanted link.',
          '有两个同名变量。文档把其中一个链接到了另一个对象，要去掉这个错误链接。',
        ),
      ],
    ],
    [
      411,
      [
        t('Extra pages in an ebook', '电子书里多出来的页面'),
        t(
          'Build HTML and then an ebook. The ebook must respect the setting that hides source pages.',
          '先生成网页，再生成电子书。电子书里关闭了源码页，却仍能看到它。',
        ),
      ],
    ],
    [
      415,
      [
        t('Hard-to-read defaults', '难读的参数默认值'),
        t(
          'Show a readable name for an enum used as a default argument in a function signature.',
          '函数参数默认值是枚举时，让读者直接看到好理解的名称。',
        ),
      ],
    ],
    [
      416,
      [
        t('A setup loop', '退不出的配置向导'),
        t(
          'When a configuration file already exists, pressing Enter at the new path prompt should exit.',
          '目录里已有配置文件。按向导提示直接回车，应该能退出。',
        ),
      ],
    ],
    [
      421,
      [
        t('Missing inheritance', '消失的继承关系'),
        t(
          'Keep the documented relationship to a parent class even when a dependency is mocked.',
          '用模拟对象代替未安装的依赖时，文档仍要准确显示类的继承关系。',
        ),
      ],
    ],
    [
      422,
      [
        t('A missing return type', '缺失的返回类型'),
        t(
          'With the Napoleon extension enabled, include the return type when the documentation calls for it.',
          '开启 Napoleon 扩展后，文档应按设置保留函数的返回类型。',
        ),
      ],
    ],
  ])
}

const names = () => ({
  'flash-off': t('Flash · reasoning off', 'Flash · 关推理'),
  'flash-retry': t('Flash · reproduce, raise if needed', 'Flash · 复现后按需升档'),
  'flash-high': t('Flash · reproduce, high', 'Flash · 复现后高推理'),
  'gateway-astra': t('Astra · gateway', 'Astra · 第三方网关'),
  codex: t('Codex · local CLI', 'Codex · 本机命令行'),
})

function cleared(run, task) {
  const c = run.checks.at(-1)
  const [passed, , skipped] = task.calibration.reference
  return Boolean(
    run.patch &&
    run.verified === run.patch &&
    run.status === 'passed' &&
    c?.kind === 'check' &&
    c.code === 0 &&
    c.round === run.attempts.length &&
    c.counts.passed === passed &&
    !c.counts.failed &&
    c.counts.skipped === skipped,
  )
}

function detail(task, text, first) {
  const labels = names()
  const headers = [t('Result', '结果'), t('Time', '耗时'), t('Output tokens', '输出 token')]
  const mobile = (n) => `<span class="cell-key" aria-hidden="true">${headers[n]}</span>`
  const [good, , skipped] = task.calibration.reference
  const rows = manifest.routes
    .map((name) => {
      const run = study.records.find((v) => v.row === task.row && v.route === name)
      const passed = cleared(run, task)
      const attempt = run.attempts.at(-1)
      const status = passed
        ? t(good + ' passed', good + ' 项通过')
        : attempt.stop === 'output-limit'
          ? t('Output cut short', '输出超限')
          : t('No patch in time', '回合耗尽，未改动')
      return `<tr><th scope="row">${labels[name]}</th>
    <td class="${passed ? 'equal' : 'diff'}">${mobile(0)}${icon(passed ? 'circle-check' : 'circle-alert', 14)}${status}</td>
    <td>${mobile(1)}${(run.ms / 1000).toFixed(1)}${t(' s', ' 秒')}</td>
    <td>${mobile(2)}${fmt(run.usage.output)}</td></tr>`
    })
    .join('')
  const original = t(
    'One failing check. A fix must pass all ' +
      good +
      (skipped ? ' runnable checks, with ' + skipped + ' skipped.' : ' checks in the affected file.'),
    '原版有一项失败。改完必须通过该文件的全部 ' +
      good +
      ' 项检查' +
      (skipped ? '，另有 ' + skipped + ' 项按原样跳过。' : '。'),
  )
  return `<section data-issue="${task.row}"${first ? '' : ' hidden'}>
    <div class="case-summary"><h4>${esc(text)}</h4><p>${original}</p></div>
    <div class="data-scroll" role="region" aria-label="${t('Repair results', '修复实测结果')}" tabindex="0">
    <table><thead><tr><th scope="col">${t('Workflow', '执行方式')}</th>${headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody></table></div>
  </section>`
}

export function repairsPanel(href) {
  const list = [...issues()]
  const options = list.map(([n, [label]]) => `<option value="${n}">${esc(label)}</option>`).join('')
  const details = list
    .map(([n, [, text]], i) =>
      detail(
        manifest.tests.find((x) => x.row === n),
        text,
        !i,
      ),
    )
    .join('')
  return `<div class="receipt">
    <div class="receipt-head"><p>${t('Flash fixed 2 of 7 issues with reasoning off. Seeing the failing check first, it fixed 6. Its only high-reasoning retry failed. Codex and the Astra gateway fixed all 7.', '7 道题，Flash 关推理修好 2 道。先给它看报错，首轮就修好 6 道。剩下那道改用高推理重试，仍没修好。本机 Codex 和网关 Astra 各修好 7 道。')}</p>
    <div class="case-options"><label>${t('Choose a bug', '选一个问题')}<select id="issue">${options}</select></label></div></div>
    <div id="repair-results" aria-live="polite">${details}</div>
    <p class="meta">${t('Recorded on seven public Sphinx issues. All but the first route saw the original failure first. Time includes verification. Reported tokens and budgets vary by connection.', '同一仓库的七个公开问题。除第一条路线外，都先复现故障。用时包含检查。各连接预算和用量统计口径不同。')}</p>
    <a class="text-link" href="${href}">${t('Method and all 35 runs', '查看方法和全部 35 次记录')} ${icon('arrow-up-right', 16)}</a>
  </div>`
}
