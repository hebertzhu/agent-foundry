#!/usr/bin/env node
import manifest from '../package.json' with { type: 'json' }
import { parseArgs } from 'node:util'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { active, homePath } from '../src/store.mjs'
import { ensure, execute, integer, program } from '../src/process.mjs'
import { Workbench } from '../src/workbench.mjs'
import { serve } from '../src/server.mjs'
import { startSample } from '../src/sample.mjs'
import { replay, tasks, verifiedReplay } from '../src/practice.mjs'
import { trialReceipt } from '../src/trial.mjs'
import { defaults } from '../src/agents.mjs'

const help = `Arcbolt ${manifest.version}
  arcbolt [--project <folder>] [--no-open] [--port <port>]
  arcbolt doctor
  arcbolt sample
  arcbolt trial --agent <profile> [--order 1..24] [--effort off|low|high|max] [--json]
    Sends one public order directly and with local calculations (up to 3 calls,
    may incur charges). Neither run uses your files. --effort is for DeepSeek Chat.
  arcbolt replay <camelcase|pretty-ms|commander|humanize|sympy|sphinx|indent-string|decamelize> [--json]
  arcbolt run --project <folder> --goal "..." --check "node --test"
              [--agent codex,pi] [--fallback <profile> | --retry-high] [--plan | --reproduce [--check-early]]
              [--edit-only "src/**"] [--existing-only] [--rounds 2] [--minutes 15] [--json]
  arcbolt list
  arcbolt patch --id <run>
  arcbolt report --id <run>

Run on trusted Git projects. Only committed files are checked out.
The optional --check argument runs a local process inside the candidate.
--reproduce checks the original first. Success skips the agent. On failure
the agent receives a bounded excerpt from the failing command's output.
--check-early requires --reproduce and one gateway agent. After a write and
four inspection turns, check once in round 1. Success ends this round.
Only opt in if checks cover the task and can run an extra time.
Repeat --edit-only to allow more paths. Built-in tools reject other writes.
--existing-only disallows adding, deleting or renaming Git-visible files.
Out-of-scope changes from external agents fail verification. Reading is unaffected.
--retry-high keeps one official DeepSeek Chat profile (off or low) and raises
reasoning after a failed check or exhausted tool budget. Requires checks
and at least two rounds. Higher reasoning may cost more.
Use the UI to apply a verified patch. Set ARCBOLT_HOME to move run data.`

function openBrowser(url) {
  const [name, args] =
    process.platform === 'win32'
      ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]]
  const p = spawn(name, args, { stdio: 'ignore', detached: true, windowsHide: true })
  p.on('error', () => console.log('Open the printed address in your browser.'))
  p.unref()
}

async function doctor() {
  console.log('Node ' + process.version + ' · ' + process.platform + '\nData ' + homePath())
  for (const name of ['git', ...defaults.map((p) => p.kind)]) {
    if (!program(name)) {
      console.log(name + ' · unavailable')
      if (name === 'git') console.log('Document work is available. Install Git for coding projects.')
      continue
    }
    const result = await execute(name, ['--version'], { kind: 'agent', timeout: 8000 }).catch(() => null)
    console.log(name + ' · ' + (result?.stdout?.trim().split('\n')[0] || 'version unknown'))
  }
  console.log('Pi SDK · built in\nACP · built in')
}

async function waitForRuns(w, runs, json) {
  const ids = new Set(runs.map((r) => r.id))
  const previous = new Map()
  const listener = async (id) => {
    if (!ids.has(id)) return
    const run = w.get(id)
    if (run.status === previous.get(id)) return
    previous.set(id, run.status)
    if (!json) console.error(run.agent, run.id.slice(0, 8), run.status)
    if (run.approval) {
      const decide = w.approvals.get(run.approval.id)
      if (json || !stdin.isTTY) decide?.(false)
      else {
        const input = createInterface({ input: stdin, output: stdout })
        try {
          decide?.(
            (await input.question('Allow once? ' + run.approval.title + ' [y/N] ')).toLowerCase() === 'y',
          )
        } finally {
          input.close()
        }
      }
    }
  }
  w.listeners.add(listener)
  for (const r of runs) listener(r.id)
  while (runs.some((r) => active.has(r.status))) {
    await Promise.allSettled([...w.jobs.values()].map((j) => j.done))
  }
  w.listeners.delete(listener)
  if (json)
    console.log(
      JSON.stringify(
        runs.map((r) => w.report(r)),
        null,
        2,
      ),
    )
  else
    for (const r of runs) {
      const baseline = r.baseline?.status
      const evidence =
        baseline === 'passed'
          ? 'Original passed. No agent called.'
          : baseline === 'failed'
            ? 'Original failed check ' + r.baseline.checked + '.'
            : ''
      console.log([r.id, r.status, evidence, r.answer, r.error].filter(Boolean).join('\n'))
    }
  if (!runs.some((r) => ['passed', 'planned'].includes(r.status) || (r.status === 'unchanged' && r.verified)))
    process.exitCode = 1
}

async function trial(w, v) {
  ensure(v.agent && !v.agent.includes(','), 'Choose one profile with --agent. Run arcbolt list to see IDs.')
  const jobs = w.workflows
  const { id } = jobs.trial({ order: v.order ?? 2, primary: v.agent, effort: v.effort, confirm: true })
  await jobs.running.get(id)?.done
  const report = trialReceipt(jobs.get(id))
  if (v.json) console.log(JSON.stringify(report, null, 2))
  else {
    console.log('Order', report.order, '· local reference', report.expected.join('|'))
    for (const arm of ['direct', 'guided']) {
      const { score, state, calls, ms } = report[arm]
      console.log(
        arm,
        '·',
        score ? (score.pass ? 'pass' : 'mismatch') : state,
        '·',
        calls.length,
        'calls ·',
        ms == null ? 'time unknown' : ms + ' ms',
      )
      if (score && !score.readable)
        console.log('   No comparable seven-number row. See AI tasks for the answer.')
      else if (score)
        console.log(
          '  ',
          score.fields.filter(Boolean).length + '/7 values · format',
          score.format,
          '· citations',
          score.cited,
          '\n  ',
          score.values.map((x) => x ?? '?').join('|'),
        )
      for (const call of calls) if (call.issue) console.log('  ', call.issue)
    }
  }
  if (!process.exitCode && report.state !== 'closed') process.exitCode = 1
}

async function main() {
  const {
    values: v,
    positionals: [command = 'open', target],
  } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      'no-open': { type: 'boolean' },
      json: { type: 'boolean' },
      plan: { type: 'boolean' },
      reproduce: { type: 'boolean' },
      'retry-high': { type: 'boolean' },
      'edit-only': { type: 'string', multiple: true },
      'existing-only': { type: 'boolean' },
      'check-early': { type: 'boolean' },
      ...Object.fromEntries(
        [
          'project',
          'port',
          'check',
          'goal',
          'agent',
          'rounds',
          'minutes',
          'fallback',
          'id',
          'order',
          'effort',
        ].map((k) => [k, { type: 'string' }]),
      ),
    },
  })
  if (v.help || command === 'help') return console.log(help)
  if (command === 'doctor') return doctor()
  const w = new Workbench()
  let server
  const interrupt = async () => {
    if (server) await server.close()
    else {
      for (const run of w.runs.values()) if (active.has(run.status)) w.cancel(run)
      await w.workflows.close()
    }
    process.exitCode = 130
  }
  process.once('SIGINT', interrupt)
  process.once('SIGTERM', interrupt)
  try {
    if (command === 'trial') {
      ensure(
        !v.project &&
          !target &&
          Object.keys(v).every((key) => ['order', 'agent', 'effort', 'json'].includes(key)),
        'Use trial with --agent, --order, --effort or --json only.',
      )
      return await trial(w, v)
    }
    ensure(!v['check-early'] || v.reproduce, 'Use --check-early with --reproduce.')
    ensure(!v.reproduce || (command === 'run' && !v.plan), 'Use --reproduce only with run, without --plan.')
    ensure(
      !v['retry-high'] || (command === 'run' && !v.plan && !v.fallback),
      'Use --retry-high only with run, without --plan or --fallback.',
    )
    ensure(
      !v['existing-only'] || (command === 'run' && !v.plan),
      'Use --existing-only with run and no --plan.',
    )
    ensure(
      !v['edit-only'] || (command === 'run' && !v.plan && v['edit-only'].every((p) => p.trim())),
      'Use --edit-only with run, a non-empty relative path pattern and no --plan.',
    )
    const p = v.project ? await w.project({ root: resolve(v.project) }) : null
    switch (command) {
      case 'open':
        server = await serve({ port: integer(v.port, 0, 65535, 0), workbench: w })
        if (p) server.url = server.url.replace('/#', '/code#')
        console.log(
          '\nArcbolt · local workbench\n' +
            server.url +
            '\n\nKeep this address private. Press Ctrl+C to close.\n',
        )
        if (!v['no-open']) openBrowser(server.url)
        break
      case 'list':
        console.log(
          JSON.stringify(
            { profiles: w.profiles().map((p) => ({ name: p.name, id: p.id })), runs: w.state().runs },
            null,
            2,
          ),
        )
        break
      case 'patch': {
        const run = w.get(v.id)
        stdout.write(await w.patch(run, run.change?.hash))
        break
      }
      case 'report':
        console.log(JSON.stringify(w.report(w.get(v.id)), null, 2))
        break
      case 'replay': {
        ensure(
          tasks.some((t) => t.id === target),
          'Choose an exercise: ' + tasks.map((t) => t.id).join(', '),
        )
        const runs = await replay(w, target)
        await waitForRuns(w, runs, v.json)
        if (!verifiedReplay(runs)) {
          console.error(
            'Results do not match the recorded outcomes or test totals. Inspect each verification record.',
          )
          process.exitCode = 1
        }
        break
      }
      case 'sample':
        await waitForRuns(w, await startSample(w, false), v.json)
        break
      case 'run': {
        ensure(p && v.goal, 'Expected --project and --goal')
        const runs = await w.create({
          project: p.id,
          goal: v.goal,
          profiles: (v.agent || 'codex').split(','),
          rounds: v.rounds,
          minutes: v.minutes,
          verify: v.check,
          fallback: v.fallback,
          retryHigh: v['retry-high'],
          editOnly: v['edit-only']?.join('\n'),
          existingOnly: v['existing-only'],
          checkEarly: v['check-early'],
          mode: v.plan ? 'plan' : v.reproduce ? 'repair' : 'build',
        })
        await waitForRuns(w, runs, v.json)
        break
      }
      default:
        throw new Error(help)
    }
  } finally {
    if (!server) await w.close()
  }
}

main().catch((err) => {
  console.error('Arcbolt · ' + err.message)
  process.exitCode = 1
})
