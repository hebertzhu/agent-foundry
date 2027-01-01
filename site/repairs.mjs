// Render only the public outcomes at build time. The executable stays in the local app.
import { t, esc, fmt } from '../studio/common.mjs'
import { icon } from '../web/icons.mjs'
import manifest from '../records/4/sphinx-set.json' with { type: 'json' }
import study from '../records/4/sphinx.json' with { type: 'json' }

import arrayManifest from '../records/4/xarray-set.json' with { type: 'json' }
import arrayStudy from '../records/4/xarray.json' with { type: 'json' }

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

function arrayIssues() {
  return new Map([
    [
      300,
      [
        t('Order matters only sometimes', '不该被拦住的合并'),
        t(
          'Two tables share the exact same labels in the order A, C, B. A merge on another axis should still work.',
          '两张表的同一列标签都是 A、C、B。按另一列拼接时，不能因为这些标签没排序就报错。',
        ),
      ],
    ],
    [
      298,
      [
        t('An object turned into a number', '对象变成了数字'),
        t(
          'Save an entire object in a cell even if it has a property named values. Otherwise only the number inside survives.',
          '往单元格存入一个对象。就算它有叫 values 的属性，也要保留对象本身，不能只留下里面的数字。',
        ),
      ],
    ],
    [
      299,
      [
        t('The copy changes the index', '复制后索引变了'),
        t(
          'Copying a dataset must preserve its index types for both text and numbers.',
          '复制一份数据后，文字索引和数字索引都应保留原来的类型。',
        ),
      ],
    ],
    [
      302,
      [
        t('Two ways to merge', '同样的合并，两种结果'),
        t(
          'Merging an array into a dataset works with the standalone function. It should also work from the dataset itself.',
          '调用合并函数能把一组数据放进数据集，换成从数据集上调用同名方法也应该成功。',
        ),
      ],
    ],
    [
      307,
      [
        t('Edits leak into the original', '改副本却影响原件'),
        t(
          'After two datasets merge, editing the description of the result must leave the first dataset alone.',
          '把两份数据合在一起后，修改新数据的说明，第一份原始数据的说明不应跟着变。',
        ),
      ],
    ],
    [
      310,
      [
        t('Negative numbers disappear', '读回的负数不见了'),
        t(
          'Read signed integers correctly even when a server sends bytes in an unsigned format. Check four integer sizes.',
          '服务器以无符号格式传回字节。按原始标记恢复正负号，四种整数长度都要能读对。',
        ),
      ],
    ],
    [
      311,
      [
        t('A simple choice crashes', '选 1 还是 0 却报错'),
        t(
          'Selecting 1 or 0 based on a condition should work even when asked to keep metadata.',
          '按条件在 1 和 0 之间选一个。勾选保留附加说明时，也不能因为数字没有属性而报错。',
        ),
      ],
    ],
    [
      312,
      [
        t('Elapsed time gives a wrong answer', '经过时间算错了'),
        t(
          'A calculation with a time interval as an input changed after an update. Restore the correct polynomial values.',
          '用时间间隔代入多项式，升级后结果变了。修复时间换算，让计算值重新正确。',
        ),
      ],
    ],
    [
      317,
      [
        t('Coordinates lose their labels', '坐标说明被覆盖'),
        t(
          'Keep the description of a coordinate when filtering data. The variable’s own description should stay separate.',
          '按条件选取数据时，坐标要保留自己的说明，不能被数据变量的说明覆盖。',
        ),
      ],
    ],
    [
      318,
      [
        t('A coordinate becomes data', '分组丢失坐标'),
        t(
          'After grouping readings into blocks, every coordinate must still work as a coordinate.',
          '把连续的观测数据分成小组后，原来的坐标仍要能用于定位，不能变成普通数据。',
        ),
      ],
    ],
    [
      319,
      [
        t('Stacking changes precision', '堆叠后精度变了'),
        t(
          'Stack two dimensions into one. Keep 32-bit integer and decimal coordinates at their original precision.',
          '把两个维度叠成一个多级索引时，原有的 32 位整数和小数都要保留类型。',
        ),
      ],
    ],
  ])
}

const names = () => ({
  'flash-off': t('Flash · reasoning off', 'Flash · 关推理'),
  'flash-reproduce': t('Flash · reproduce, stay off', 'Flash · 复现后仍关推理'),
  'flash-retry': t('Flash · reproduce, raise if needed', 'Flash · 复现后按需升档'),
  'flash-high': t('Flash · reproduce, high', 'Flash · 复现后高推理'),
  'gateway-astra': t('Astra · gateway', 'Astra · 第三方网关'),
  codex: t('Codex · local CLI', 'Codex · 本机命令行'),
})

function cleared(run, task) {
  const c = run.checks.at(-1)
  const [passed, , ...other] = task.calibration.reference
  const result = Boolean(
    run.patch &&
    run.verified === run.patch &&
    c?.kind === 'check' &&
    c.code === 0 &&
    c.round === run.attempts.length &&
    c.counts.passed === passed &&
    !c.counts.failed &&
    c.counts.skipped === other.reduce((a, b) => a + b, 0),
  )
  if (result !== (run.status === 'passed')) throw Error('Inconsistent repair record for ' + task.case)
  return result
}

function outcome(run, passed, good) {
  if (passed)
    return good + t(' passed', ' 项通过') + (run.newFiles?.length ? t(' + extra file', '，多了文件') : '')
  const stop = run.attempts.at(-1).stop
  if (stop === 'output-limit') return t('Output cut short', '输出超限')
  const n = run.checks.at(-1)
  if (n?.kind === 'check' && n.counts?.failed) return n.counts.failed + t(' failed', ' 项失败')
  if (!run.files.length && stop === 'turn-limit') return t('No patch in time', '回合耗尽，未改动')
  return t('No verified fix', '未通过验收')
}

function detail(task, text, first, manifest, study, project) {
  const labels = names()
  const headers = [t('Result', '结果'), t('Time', '耗时'), t('Output tokens', '输出 token')]
  const mobile = (n) => `<span class="cell-key" aria-hidden="true">${headers[n]}</span>`
  const [good, , ...other] = task.calibration.reference
  const skipped = other.reduce((a, b) => a + b, 0)
  const failed = task.calibration.base[1]
  const group = manifest.routes.map((name) =>
    study.records.find((v) => v.row === task.row && v.route === name),
  )
  const rows = group
    .map((run) => {
      const passed = cleared(run, task)
      const output = run.attempts.some((h) => h.usageUnknown)
        ? t('Not reported', '未返回')
        : fmt(run.usage.output)
      return `<tr><th scope="row">${labels[run.route]}</th>
   <td class="${passed ? 'equal' : 'diff'}">${mobile(0)}${icon(passed ? 'circle-check' : 'circle-alert', 14)}${outcome(run, passed, good)}</td>
   <td>${mobile(1)}${(run.ms / 1000).toFixed(1)}${t(' s', ' 秒')}</td>
   <td>${mobile(2)}${output}</td></tr>`
    })
    .join('')
  const original = t(
    failed +
      (failed === 1 ? ' check failed' : ' checks failed') +
      ' before the repair. A fix must pass all ' +
      good +
      ' runnable checks in this file.' +
      (skipped ? ' ' + skipped + ' skipped or marked as expected failures.' : ''),
    '原版有 ' +
      failed +
      ' 项失败。改完必须通过这个文件的全部 ' +
      good +
      ' 项常规检查。' +
      (skipped ? '另有 ' + skipped + ' 项跳过或标记为预期失败。' : ''),
  )
  const notes = []
  if (group.some((v) => v.newFiles?.length))
    notes.push(
      t(
        'The accepted patch from Flash with reproduction and reasoning off also added a temporary script. Review it before merging.',
        '先复现并保持关推理的 Flash 通过了检查，也多留了一个临时脚本。合入前仍需审查。',
      ),
    )
  if (
    group.some(
      (v) => v.route === 'codex' && v.attempts.some((h) => h.stop === 'time-limit') && v.status === 'passed',
    )
  )
    notes.push(
      t(
        'Codex timed out. Its saved patch passed independent checks.',
        'Codex 达到时限，留下的补丁通过了独立验收。',
      ),
    )
  return `<section data-issue="${task.row}"${first ? '' : ' hidden'}>
 <div class="case-summary"><h4>${esc(text)}</h4><p>${project} · ${original}</p></div>
 <div class="data-scroll" role="region" aria-label="${t('Repair results', '修复实测结果')}" tabindex="0">
 <table><thead><tr><th scope="col">${t('Workflow', '执行方式')}</th>${headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
 <tbody>${rows}</tbody></table></div>
 ${notes.map((note) => `<p class="meta">${note}</p>`).join('')}
 </section>`
}

export function repairsPanel(lookup) {
  const groups = [
    ['Sphinx', issues(), manifest, study],
    ['xarray', arrayIssues(), arrayManifest, arrayStudy],
  ]
  const options = groups
    .map(
      ([project, items]) =>
        `<optgroup label="${project}">${[...items].map(([n, [label]]) => `<option value="${n}">${esc(label)}</option>`).join('')}</optgroup>`,
    )
    .join('')
  const details = groups
    .map(([project, items, m, s], idx) => {
      if (items.size !== m.tests.length || s.records.length !== m.tests.length * m.routes.length)
        throw Error('Incomplete repair records')
      return [...items]
        .map(([n, [, text]], i) =>
          detail(
            m.tests.find((x) => x.row === n),
            text,
            !idx && !i,
            m,
            s,
            project,
          ),
        )
        .join('')
    })
    .join('')
  const score = (name) => arrayStudy.records.filter((v) => v.route === name && v.status === 'passed').length
  return `<div class="receipt">
    <div class="receipt-head"><p>${t('On 7 Sphinx issues, Flash with reasoning off fixed 2. With the failure shown first and a high-reasoning retry available, it fixed 6 in the first round. On 11 xarray issues, keeping reasoning off for both runs, Flash fixed ' + score('flash-off') + ' without the initial check and ' + score('flash-reproduce') + ' with it. Two passing patches in the latter group left extra files.', '7 道 Sphinx 题，Flash 关推理修好 2 道。先看报错、失败后可升档，首轮就修好 6 道。换成 11 道 xarray 题，两组都关推理，直接修好 ' + score('flash-off') + ' 道，先看报错修好 ' + score('flash-reproduce') + ' 道。后者有两份通过的补丁多留了文件。')}</p>
    <div class="case-options"><label>${t('Choose a bug', '选一个问题')}<select id="issue">${options}</select></label></div></div>
    <div id="repair-results" aria-live="polite">${details}</div>
    <p class="meta">${t('All but the first route saw the original failure first. Time includes verification. Budgets and token reporting vary. The gateway model identity is unverified.', '除第一条路线外，都先复现故障。时间包含检查。各连接的预算和用量口径不同，网关背后的型号无法独立核实。')}</p>
    <div class="actions">${[
      ['26-sphinx', 'Sphinx', 35],
      ['27-xarray', 'xarray', 66],
      ['28-early-check', t('Early checks', '提前验收'), 22],
    ]
      .map(
        ([page, name, count]) =>
          `<a class="text-link" href="${lookup(page)}">${name} · ${count}${t(' runs', ' 次记录')} ${icon('arrow-up-right', 16)}</a>`,
      )
      .join('')}</div>
    <div class="actions share-result"><button class="text-link" type="button" id="copy-issue">${icon('link', 16)}${t('Copy a link to this issue', '复制这道题的链接')}</button><span id="issue-message" role="status"></span></div>
 </div>`
}
