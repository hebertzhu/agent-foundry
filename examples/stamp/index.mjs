import { $, $$, tr as t, en, icon, esc, language, relative, listen } from '../shared/ui.mjs'
import { chainId } from './receipt.mjs'

const local = location.hostname === '127.0.0.1'
const root = $('#app')
const abbr = (n) => n.slice(0, 9) + '…' + n.slice(-7)
const button = (id, title, kind = '', props = '') =>
  `<button class="${kind}" data-do="${id}" ${props}>${title}</button>`
const field = (name, value, cls = '') => `<div class="kv ${cls}"><dt>${name}</dt><dd>${esc(value)}</dd></div>`
const sourceURL = 'https://github.com/hebertzhu/arcbolt/tree/main/examples/stamp'
const examples = [
  t('一起去海边 · 17:30', 'Meet by the sea · 17:30'),
  t('一起去海边 · 17:31', 'Meet by the sea · 17:31'),
]
const storage = 'arcbolt.proofbook.1'
const fmtTime = (stamp) =>
  new Date(stamp * 1000).toLocaleString(en ? 'en-GB' : 'zh-CN', { dateStyle: 'medium', timeStyle: 'medium' })
const asDigest = async (bytes) =>
  '0x' +
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
document.title = t('印记 · 检查文件变化', 'Imprint · Check file changes')
root.innerHTML = `<header>
<a class="brand" href="${relative('../') + '#stamp'}"><svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="currentColor"/><path d="M9 21 20 10l11 11M9 28l11-11 11 11M14 31l6-6 6 6" stroke="#f4f3ea" stroke-width="3"/></svg>${t('印记', 'Imprint')}</a>
<nav>${language()}${button('wallet', t('准备开发账户…', 'Preparing accounts…'), 'wallet', 'disabled')}</nav>
</header>
<main>
<section class="work">
<div class="overline mono"><i></i>PROOF BOOK &nbsp; / &nbsp; ETHEREUM</div>
<h1>${t('文件变过吗？', 'Same file?')}</h1>
<p class="lede">${t('给原稿留个记录。下次放进文件，就能检查内容有没有变。', 'Register the original. Drop a file here later to see if its contents still match.')}</p>
<div id="zone">
<input id="pick" class="sr" type="file" aria-label="${t('选择文件', 'Choose file')}">
<label for="pick">
<svg width="62" height="60" viewBox="0 0 66 68" aria-hidden="true"><path fill="#9eacd9" d="m2 21 5-12h24l8 9h23v39H6Z"/><g transform="rotate(-10 34 30)"><path d="M15 4h30l9 10v40H15Z" fill="#fefffa" stroke="currentColor" stroke-width="1.8"/><path d="M45 4v11h9M21 22h23M21 28h14" fill="none" stroke="currentColor" stroke-width="1.8"/></g><path d="M1 27h22l6 7h36l-6 27H7Z" fill="currentColor"/><path d="M28 46h13m-6.5-7v14" fill="none" stroke="white" stroke-width="2.5"/></svg>
<span><b id="file-label">${t('选择或拖入文件', 'Choose or drop a file')}</b><small>${t('文件留在设备上 · 最大 32 MB', 'Stays on this device · Up to 32 MB')}</small></span>
</label></div>
<p class="test-label">${t('没有文件？试试只差一个字节的两份便签。', 'No file handy? These notes differ by one byte.')}</p>
<div class="examples">${examples.map((text, i) => button('sample', esc(text), 'sample', 'data-i="' + i + '"')).join('')}</div>
<div id="advice" role="status"></div>
<details class="check">
<summary>${t('用以前保存的回执比对', 'Compare a saved receipt')}</summary>
<p>${t('只比对文件摘要。无法验证导入的回执是否真实。', 'Checks the digest only. Imported receipts are not authenticated.')}</p>
<input type="file" id="ref" accept=".json" aria-label="${t('打开 JSON 回执', 'Open JSON receipt')}">
<div id="match" role="status"></div>
${button('remove', t('移除回执', 'Remove receipt'), 'again', 'id="remove-ref" hidden')}
</details>
</section>
<section class="stub" aria-label="${t('回执', 'Receipt')}">
<div class="paper">
<div class="serial mono"><span>IMPRINT</span><span id="serial"></span></div>
<div id="receipt"></div>
</div>
<div id="limits"></div>
</section>
</main>
<section id="activity"></section>
<footer>
<a href="${relative('../') + '#stamp'}">${icon('back', 15)} Arcbolt</a>
<a href="./ProofBook.sol" download>${t('下载合约', 'Download contract')} ${icon('download', 15)}</a>
<a href="../LICENSES.txt">${t('依赖与许可', 'Licenses')}</a>
<a href="${sourceURL}">${t('实现源码', 'Source')} ${icon('diagonal', 14)}</a>
</footer>
<dialog aria-labelledby="decision"></dialog>`
let machine,
  vm,
  slot = 0,
  chosen = null,
  proof = null,
  seq = 0,
  view = 0,
  persisted = true,
  working = false,
  pending = false
const modal = $('dialog'),
  receipt = $('#receipt')
function message(text, bad = false) {
  $('#advice').classList.toggle('error', bad)
  $('#advice').textContent = text
}
function explain(e) {
  return e.code === 4001
    ? t('你拒绝了钱包请求。没有继续提交。', 'You declined the request. Submission stopped.')
    : {
        duplicate: t('同一份内容已经登记过，请重新查询。', 'Already recorded. Check again.'),
        account: t('账户已变化，请重新核对。', 'Account changed. Review again.'),
        network: t(
          '只支持本机 Anvil 测试链 31337。没有要求切换网络。',
          'Only local Anvil chain 31337 is supported. No network switch requested.',
        ),
        full: t(
          '本标签页最多保存 128 条记录，请打开新标签页。',
          'This tab holds up to 128 records. Start in a new tab.',
        ),
        contract: t('这个地址与所附合约代码不符。', 'Contract bytecode mismatch.'),
        receipt: t('交易事件和合约记录不一致，暂时不能出具回执。', 'Receipt and contract do not agree.'),
        pending: t(
          '暂时未收到回执，请先重新查询，避免重复操作。',
          'Receipt pending. Check again before retrying.',
        ),
        file: t('请选择一个非空、32 MB 以内的文件。', 'Choose one nonempty file up to 32 MB.'),
        execution: t('交易执行失败，请重新查询。', 'Execution failed. Check again.'),
      }[e.message] ||
        t('操作未完成。请检查本机环境后重试。', 'Not completed. Check your local environment and try again.')
}
function label() {
  const isolated = machine?.kind === 'sandbox'
  const account = machine?.accounts[slot]
  const w = $('.wallet')
  w.disabled = working || !account
  if (account)
    w.textContent =
      (isolated ? t('测试账户 ', 'Local account ') + String.fromCharCode(65 + slot) : 'Anvil') +
      ' · ' +
      abbr(account)
  $('#pick').disabled = working || !machine
  for (const b of $$('.sample')) b.disabled = working || !machine
  $('#limits').textContent =
    (isolated && !persisted
      ? t('存储不可用，刷新后本次更改会丢失。', 'Storage unavailable. Reloading will lose changes. ')
      : '') +
    (isolated
      ? t(
          '浏览器内的以太坊开发环境。时间取自本机，记录仅在本标签页有效。',
          'In-browser Ethereum development environment. Local time. Records live in this tab.',
        )
      : t('Anvil 开发链 · 钱包只提交摘要。', 'Anvil development chain · Only the digest is submitted.')) +
    ' ' +
    t('不能证明作者身份或版权归属。', 'A receipt does not establish authorship or copyright.')
}
function stamp() {
  return `<svg class="seal" viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="3"/><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="36"/><path d="M33 61 50 78 86 42" stroke-width="7"/><defs><path id="crest" d="M16 62a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><text stroke="none" fill="currentColor" font-family="Plex, monospace" font-size="10.5" letter-spacing="2.8"><textPath href="#crest" textLength="273">LOCAL • RECORDED • TEST • EVM • </textPath></text></svg>`
}
function history() {
  const total = machine.records.length
  $('#activity').innerHTML = total
    ? `<h2>${t('本次查到的记录', 'Receipts in this session')} <span class="mono">/ ${total}</span></h2>
 ${machine.records.map((r) => `<button data-do="receipt" data-digest="${r.digest}"><span class="mono">#${r.block}</span><b>${abbr(r.digest)}</b><span>${fmtTime(r.time)}</span>${icon('arrow', 17)}</button>`).join('')}`
    : ''
}
function render() {
  compare()
  label()
  if (!machine) return
  history()
  $('#serial').textContent = machine.kind === 'sandbox' ? 'BROWSER / 31337' : 'ANVIL / 31337'
  if (!chosen) {
    receipt.innerHTML = `<h2>${t('等待选择文件', 'Waiting for a file')}</h2><p>${t('只会向合约发送 SHA-256 摘要。', 'Only a SHA-256 digest goes to the contract.')}</p>`
    return
  }
  const ok = !!proof
  const title = working
    ? t('正在提交', 'Recording…')
    : pending
      ? t('正在核对', 'Checking…')
      : ok
        ? t('已核实相同内容', 'Exact match')
        : t('当前合约中未找到', 'No record here')
  const desc =
    pending || working
      ? t('请稍候。', 'One moment.')
      : ok
        ? t('提交事件与合约记录一致。', 'The event and stored record agree.')
        : t('可以把这份摘要登记为新的记录。', 'This digest can be added to the book.')
  receipt.innerHTML = `<div class="proof-head"><h2>${title}</h2><p>${desc}</p>${ok ? stamp() : ''}</div>
 <dl>${field(t('文件', 'File'), chosen.label)}${field(t('大小', 'Size'), chosen.size ? chosen.size.toLocaleString() + ' B' : t('只查摘要', 'Digest only'))}
 <div class="digest"><dt>SHA-256</dt><dd>${chosen.digest.slice(2)}</dd></div>
 ${ok ? field(t('提交账户', 'Submitted by'), abbr(proof.creator)) + field(t('区块', 'Block'), '#' + proof.block) + field(t('提交时间', 'Recorded at'), fmtTime(proof.time)) : field(t('将使用账户', 'Account'), abbr(machine.accounts[slot]))}
 </dl>
 <details><summary>${t('核对链上信息', 'Contract details')}</summary>
 <dl class="raw">${field(t('网络', 'Chain'), machine.kind === 'sandbox' ? 'EthereumJS · Shanghai · ' + chainId : 'Anvil · ' + chainId)}
 ${field(t('合约', 'Contract'), machine.address)}
 ${ok ? field(t('账户', 'Sender'), proof.creator) + field(t('交易', 'Transaction'), proof.hash) + field(t('事件', 'Event'), proof.event) + field('Gas', proof.gas) : field(t('合约调用', 'Call'), 'record(bytes32)')}</dl></details>
 <div class="bottom">
 ${ok ? button('export', t('保存回执', 'Save receipt') + icon('download', 18), 'submit') : button('review', t('确认提交内容', 'Review submission') + icon('arrow', 18), 'submit', working || pending ? 'disabled' : '')}
 ${button('again', t('再查一次', 'Check again'), 'again', working || pending ? 'disabled' : '')}
 </div>`
}
function show(title, inner) {
  draft = null
  view++
  modal.innerHTML = `${button('close', icon('close'), 'dismiss', 'aria-label="' + t('关闭', 'Close') + '"')}<h2 id="decision">${title}</h2>${inner}<p role="alert" id="issue"></p>`
  if (!modal.open) modal.showModal()
}
function reset() {
  modal.close()
  draft = null
  view++
}
function updateSample(i) {
  for (const b of $$('.sample')) b.setAttribute('aria-pressed', String(+b.dataset.i === i))
}
async function inspect(entry) {
  const id = ++seq
  chosen = entry
  proof = null
  pending = true
  updateSample(entry.sample)
  render()
  try {
    const result = await machine.find(entry.digest)
    if (seq !== id) return
    proof = result
    pending = false
    render()
    message(
      result
        ? t('摘要一致，可保存回执。', 'Exact match. Save the receipt below.')
        : machine.records.length
          ? t(
              '这份摘要没有登记过。原来的记录保留不变。',
              'This digest is new. Existing receipts are unchanged.',
            )
          : t('先提交一份，再换另一份检查。', 'Register one, then try the other.'),
    )
  } catch (e) {
    if (seq !== id) return
    pending = false
    chosen = null
    render()
    message(explain(e), true)
  }
}
async function choose(file, i = -1) {
  if (working || !machine) return
  const id = ++seq
  try {
    if (!file.size || file.size > 32 * 1024 * 1024) throw Error('file')
    pending = true
    chosen = null
    proof = null
    render()
    message(t('正在计算摘要…', 'Computing a digest…'))
    const digest = await asDigest(await file.arrayBuffer())
    if (id === seq) await inspect({ label: file.name, digest, size: file.size, sample: i })
  } catch (e) {
    if (id === seq) {
      pending = false
      proof = null
      chosen = null
      updateSample(-1)
      render()
      message(explain(e), true)
    }
  }
}
const sample = (i) =>
  choose(new File([examples[i]], t('出发便签.txt', 'meetup.txt'), { type: 'text/plain' }), i)

function change(target, idx = 0, notice = '') {
  seq++
  if (machine !== target) machine?.detach?.()
  reset()
  machine = target
  slot = idx
  working = pending = false
  chosen = proof = null
  updateSample(-1)
  render()
  message(
    notice || t('已切换账户。请重新选择要检查的内容。', 'Account changed. Pick the content to check again.'),
  )
}
function wallet() {
  const list = (m) =>
    m.accounts
      .map((a, i) =>
        button(
          'account',
          `<b>${m === vm ? t('测试账户 ', 'Test account ') + String.fromCharCode(65 + i) : 'Anvil ' + (i + 1)}</b><small>${a}</small>`,
          'entry',
          `data-source="${m.kind}" data-i="${i}" aria-pressed="${machine === m && slot === i}"`,
        ),
      )
      .join('')
  const hint = t('测试账户只在本页生成，刷新后会更新。', 'Temporary accounts rotate on reload.')
  const instructions = t(
    '只连接独立 Anvil 测试账户。使用随附脚本在本机部署，粘贴合约地址。请勿使用日常钱包。',
    'Use an isolated Anvil test account only. Deploy locally with the included script and paste the contract address. Never use a personal wallet.',
  )
  show(
    t('选择开发账户', 'Select a test account'),
    `<p>${hint}</p>${list(vm)}${vm === machine ? '' : list(machine)}
 ${
   !local
     ? ''
     : machine !== vm
       ? button('detach', t('断开 Anvil', 'Disconnect Anvil'), 'again')
       : `<details><summary>${t('连接本机 Anvil', 'Connect to local Anvil')}</summary>
 <p>${instructions}</p>
 <label for="address">${t('合约地址', 'Contract address')}</label>
 <input id="address" placeholder="0x…" spellcheck="false" autocomplete="off">
 ${button('connect', t('核对网络与合约', 'Check chain and contract'), 'submit')}</details>`
 }`,
  )
}
async function connect(b) {
  const provider = window.ethereum
  if (!provider?.request) {
    $('#issue').textContent = t(
      '此浏览器没有可用的 EIP-1193 开发钱包。可以继续用测试账户。',
      'No EIP-1193 development wallet found. Use a test account instead.',
    )
    return
  }
  const id = ++view
  const address = $('#address').value
  b.disabled = true
  $('#issue').textContent = t('等待测试钱包…', 'Waiting for test wallet…')
  try {
    const { anvil } = await import('./anvil.mjs')
    if (id !== view) return
    const adapter = await anvil(PROOF_BOOK, provider, address, () => {
      if (machine === adapter)
        change(
          vm,
          0,
          t(
            '钱包连接或网络已变化。已返回浏览器测试环境，请重新查询。',
            'Wallet or network changed. Back in the browser. Check again.',
          ),
        )
    })
    if (id !== view) {
      adapter.detach()
      return
    }
    change(adapter)
  } catch (e) {
    if (id === view) {
      b.disabled = false
      $('#issue').textContent = explain(e)
    }
  }
}
let draft = null
function review() {
  if (!chosen || proof || pending || working) return
  const account = machine.accounts[slot]
  show(
    t('确认要登记的内容', 'Confirm the digest'),
    `<p>${t('提交摘要后，合约不会覆盖或删除这条记录。原文件留在设备上。', 'Records cannot be edited or deleted by the contract. The file stays on your device.')}</p>
  <dl class="raw">${field(t('文件', 'File'), chosen.label)}${field('SHA-256', chosen.digest.slice(2))}${field(t('账户', 'From'), account)}${field(t('合约', 'Contract'), machine.address)}
  ${field(t('网络', 'Chain'), (machine === vm ? t('本页测试', 'Browser') : 'Anvil') + ' · ' + chainId)}${field(t('转账金额', 'Value'), '0 ETH')}</dl>
  <div class="bottom">${button('sign', machine === vm ? t('提交至测试合约', 'Submit to test contract') : t('请开发钱包确认', 'Request test signature'), 'submit')}${button('close', t('取消', 'Cancel'), 'again')}</div>`,
  )
  draft = { target: machine, account, slot, entry: chosen }
}
async function sign() {
  const d = draft
  if (
    !modal.open ||
    !d ||
    working ||
    pending ||
    proof ||
    d.target !== machine ||
    d.entry !== chosen ||
    d.slot !== slot ||
    d.account !== machine.accounts[slot]
  )
    return
  const id = ++seq
  reset()
  working = true
  render()
  message(t('正在等待合约回执…', 'Waiting for the receipt…'))
  try {
    const response = await d.target.send(d.slot, d.entry.digest, d.account)
    if (id !== seq) return
    const result = await d.target.find(d.entry.digest)
    if (id !== seq) return
    if (result?.hash !== response.hash || result?.creator !== d.account) throw Error('receipt')
    proof = result
    message(
      t(
        '已登记。再放入一份文件，检查它与本次记录是否相同。',
        'Registered. Drop in another file to check for a match.',
      ),
    )
  } catch (e) {
    if (seq === id) message(explain(e), true)
  } finally {
    if (id === seq) {
      working = false
      render()
    }
  }
}

let reference = '',
  readReference = 0
function compare() {
  const note = $('#match')
  $('#remove-ref').hidden = !reference
  if (!reference) {
    note.textContent = ''
    return
  }
  const hasFile = !!chosen?.size
  const ok = chosen?.digest === reference
  note.classList.toggle('error', hasFile && !ok)
  note.textContent =
    (hasFile
      ? ok
        ? t('文件和保存的摘要相同', 'File matches the saved digest')
        : t('文件和保存的摘要不同', 'File differs from the saved digest')
      : t('请选择文件进行比对', 'Choose a file to compare')) +
    ' · ' +
    abbr(reference)
}
$('#ref').addEventListener('change', async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  const id = ++readReference
  try {
    if (!file.size || file.size > 8192) throw Error('file')
    const data = JSON.parse(await file.text())
    if (id !== readReference) return
    if (
      data?.schema !== 'arcbolt.imprint/1' ||
      data.algorithm !== 'SHA-256' ||
      typeof data.digest !== 'string' ||
      !/^0x[0-9a-f]{64}$/.test(data.digest)
    )
      throw Error('digest')
    reference = data.digest
    compare()
  } catch {
    if (id !== readReference) return
    reference = ''
    compare()
    $('#match').classList.add('error')
    $('#match').textContent = t('请选择印记导出的 JSON 回执。', 'Choose a JSON receipt saved by Imprint.')
  }
})
$('#remove-ref').addEventListener('click', () => {
  readReference++
  reference = ''
  compare()
})

function download() {
  if (!proof || proof.digest !== chosen?.digest) return
  const data = {
    schema: 'arcbolt.imprint/1',
    environment: machine === vm ? 'browser-test' : 'local-anvil',
    algorithm: 'SHA-256',
    ...proof,
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }),
  )
  link.download = 'imprint-' + proof.digest.slice(2, 14) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
listen(root, (op, b) => {
  if (working) return
  if (op === 'close') return reset()
  if (op === 'new') {
    reset()
    boot(true)
    return
  }
  if (!machine) return
  if (op === 'wallet') return wallet()
  if (op === 'connect') return connect(b)
  if (op === 'detach') return change(vm)
  if (op === 'account') return change(b.dataset.source === 'sandbox' ? vm : machine, +b.dataset.i)
  if (op === 'sample') return sample(+b.dataset.i)
  if (op === 'receipt') {
    inspect({ label: t('历史摘要', 'Previous digest'), digest: b.dataset.digest })
    receipt.scrollIntoView({ block: 'nearest' })
  }
  if (op === 'again' && chosen) return inspect(chosen)
  if (op === 'review') return review()
  if (op === 'sign') return sign()
  if (op === 'export') return download()
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  reset()
})
$('#pick').addEventListener('change', (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (file && !modal.open) choose(file)
})
for (const event of ['dragenter', 'dragover', 'dragleave', 'drop']) {
  document.addEventListener(event, (e) => {
    e.preventDefault()
    const zone = $('#zone')
    const over = zone.contains(e.target) && !working && !modal.open
    zone.classList.toggle('over', over && ['dragenter', 'dragover'].includes(e.type))
    if (over && event === 'drop')
      choose(e.dataTransfer.files.length === 1 ? e.dataTransfer.files[0] : { size: 0 })
  })
}
async function boot(fresh = false) {
  let stored = null
  try {
    stored = fresh ? null : sessionStorage.getItem(storage)
  } catch {
    persisted = false
  }
  try {
    const { sandbox } = await import('./evm.mjs')
    const ledger = stored === null ? [] : JSON.parse(stored)
    if (stored !== null && !ledger?.length) throw Error('ledger')
    vm = machine = await sandbox(PROOF_BOOK, ledger, (entries) => {
      try {
        sessionStorage.setItem(storage, JSON.stringify(entries))
      } catch {
        persisted = false
      }
    })
    await sample(0)
  } catch {
    $('#serial').textContent = 'BROWSER / 31337'
    receipt.innerHTML =
      stored !== null
        ? `<h2>${t('记录无法恢复', 'Cannot restore this book')}</h2><p>${t('本页保留的交易未通过回放。可以新建一本，旧记录将被替换。', 'Saved transactions could not be replayed. Starting over replaces the old book.')}</p>${button('new', t('清空本页记录并重建', 'Discard and start over'), 'submit')}`
        : `<h2>${t('开发环境未能启动', 'Could not start the test chain')}</h2><p>${t('请使用新版浏览器，以 HTTPS 或本机回环地址打开。', 'Use a current browser with HTTPS or a loopback address.')}</p>`
    $('.wallet').textContent = t('暂不可用', 'Unavailable')
  }
}
boot()
