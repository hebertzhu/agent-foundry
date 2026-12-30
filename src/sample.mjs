import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { evaluate, original, quick, firstTry, fixed, source } from '../web/tickets.mjs'
import { git } from './git.mjs'

export async function startSample(workbench, zh) {
  const dir = join(workbench.home, 'examples', 'tickets-' + randomUUID().slice(0, 8))
  await mkdir(dir, { recursive: true })
  const checks = [
    "import { release } from './tickets.mjs'",
    String(evaluate),
    "const names = ['First person gets the ticket', 'No duplicate entries', 'Empty queue releases the seat']",
    "evaluate(release).forEach((pass,i)=>{console.log((pass ? 'PASS ' : 'FAIL ') + names[i]); if (!pass) process.exitCode = 1})",
  ].join('\n')
  await writeFile(join(dir, 'tickets.mjs'), source(original))
  await writeFile(join(dir, 'check.mjs'), checks + '\n')
  await git(dir, ['init', '--quiet'])
  await git(dir, ['add', 'tickets.mjs', 'check.mjs'])
  await git(dir, [
    '-c',
    'user.name=Arcbolt Example',
    '-c',
    'user.email=example@localhost',
    '-c',
    'commit.gpgSign=false',
    'commit',
    '--quiet',
    '-m',
    'Ticket desk',
  ])
  const project = await workbench.project({ root: dir, verify: 'node check.mjs', protect: 'check.mjs' })
  project.example = true
  project.managedBase = project.head
  const sample = [
    { id: 'sample-a', name: zh ? '方案 A · 释放座位' : 'A · Release the seat', kind: 'sample', zh },
    { id: 'sample-b', name: zh ? '方案 B · 顺序补位' : 'B · Waitlist', kind: 'sample', zh },
  ]
  return workbench.create(
    {
      project: project.id,
      profiles: sample.map((p) => p.id),
      rounds: 2,
      title: zh ? '退票后让第一位候补观众入场' : 'Give returned tickets to the next fan',
      goal: zh
        ? '演唱会已售罄。有人退票时，按排队顺序自动补位，同一个人不能重复排队。没有候补时就释放座位。'
        : 'The concert is sold out. After a return, admit the first fan in line, ignore duplicate entries and release the seat when nobody is waiting.',
    },
    sample,
  )
}

export async function playSample({ profile, cwd, round, signal, log }) {
  const a = profile.id === 'sample-a'
  const fn = a ? quick : round === 1 ? firstTry : fixed
  const step = a ? 0 : round === 1 ? 1 : 2
  const lines = profile.zh
    ? [
        '只释放座位。候补观众还得重新抢票。',
        '先把票交给队首观众，再检查重复排队的情况。',
        '按首次排队顺序去重。第一位观众拿票后，下一位仍留在队列。',
      ]
    : [
        'Release the seat. Waiting fans still need to buy it again.',
        'Give the seat to the first fan. Check the queue for duplicates.',
        'Deduplicate in arrival order. Give the seat to the first fan and keep the others in line.',
      ]
  await pause(450, undefined, { signal })
  log('message', lines[step])
  await writeFile(join(cwd, 'tickets.mjs'), source(fn))
  log('edit', 'tickets.mjs')
}
