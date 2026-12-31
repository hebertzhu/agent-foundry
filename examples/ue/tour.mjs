// Run an installed Unreal Editor or the actual packaged game with the same director.
// No screenshots or saves survive this run. The caller must trust the binary.
import { stat, readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const tour = [
  'READY layers=3 materials=2 fixed=1',
  'TOUR live reset',
  'RESULT mode=Sunrail state=-1 frames=936 score=660 lives=0 collected=6',
  'TOUR retry mode=0 score=0 lives=3 frame=0',
  'RESULT mode=Sunrail state=1 frames=2814 score=9900 lives=3 collected=48',
  'TOUR live reset',
  'RESULT mode=Nightwatch state=-1 frames=1034 score=0 lives=0 collected=0',
  'TOUR retry mode=1 score=0 lives=5 frame=0',
  'RESULT mode=Nightwatch state=1 frames=2577 score=5450 lives=5 collected=31',
  'TOUR complete',
]

const here = dirname(fileURLToPath(import.meta.url))
const [kind, path] = process.argv.slice(2)
if (!['--package', '--engine'].includes(kind) || !path) {
  console.error('node tour.mjs --package "path/to/Windows"\nnode tour.mjs --engine "path/to/UE_5.9"')
  process.exit(2)
}
const editor = kind === '--engine'
const exe = resolve(
  path,
  editor ? 'Engine/Binaries/Win64/UnrealEditor-Cmd.exe' : 'Driftglass/Binaries/Win64/Driftglass.exe',
)
const project = join(here, 'Driftglass', 'Driftglass.uproject')
const dir = await mkdtemp(join(tmpdir(), 'driftglass-'))
const log = join(dir, 'events.log')
let passed = 0
try {
  if (!(await stat(exe)).isFile()) throw Error('Game or editor binary is missing')
  const args = [
    ...(editor ? [project, '-game', '-DisableAllPythonPip', '-NoLiveCoding'] : []),
    '-unattended',
    '-NoSound',
    '-NoSplash',
    '-NoAnalytics',
    '-NoP4',
    '-NoCrashDialog',
    '-NoSaveLayout',
    '-windowed',
    '-d3d12',
    '-sm6',
    '-RenderOffscreen',
    '-NoVSync',
    '-ForceRes',
    '-ResX=1280',
    '-ResY=720',
    '-DriftDemo=Tour',
    '-DriftFixed',
    '-NoStartupMovies',
    '-abslog=' + log,
    '-UserDir=' + dir,
  ]
  const exit = await new Promise((ok, fail) => {
    const proc = spawn(exe, args, {
      cwd: dirname(exe),
      windowsHide: true,
      stdio: 'ignore',
      shell: false,
      timeout: 300000,
    })
    proc.once('error', fail)
    proc.once('close', ok)
  })
  const data = await readFile(log, 'utf8')
  const marks = [...data.matchAll(/LogTemp: Display: DRIFTGLASS_([^\r\n]+)/g)].map((m) => m[1].trim())
  if (exit !== 0 || /Fatal error|Log\w+: Error:/.test(data))
    throw Error('Check the build and DX12 support. Game returned ' + exit + ' or logged an error.')
  for (const [i, goal] of tour.entries()) {
    if (marks[i] !== goal) {
      console.error('Expected', goal)
      throw Error('Got ' + (marks[i] || '(missing gameplay event)'))
    }
    console.log(goal)
    passed++
  }
  if (marks.length !== tour.length) throw Error('Unexpected events after final state')
  passed++
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  console.log('ARCBOLT_CHECKS ' + JSON.stringify({ passed, failed: tour.length + 1 - passed, skipped: 0 }))
  await rm(dir, { recursive: true, force: true, maxRetries: 3 })
}
