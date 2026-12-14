import type { EngineInterface, Register } from 'claude-code'

import { heavyDownload } from './heavy'

type Mode = 'auto' | 'always' | 'off'
type Network = { isMetered: boolean; why: string }

// Windows PowerShell 5.1 can reach the WinRT network API; PowerShell 7 cannot.
// PowerShell given a script on stdin (-Command -) reads it line by line and runs
// nothing of a multi-line one, and quotes inside -Command depend on how argv is
// joined. -EncodedCommand (UTF-16LE, base64) sidesteps both.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const encodePs = (script: string): string => {
  const bytes: number[] = []
  for (let i = 0; i < script.length; i++) {
    const unit = script.charCodeAt(i)
    bytes.push(unit & 0xff, unit >> 8)
  }
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0
    const b = bytes[i + 1]
    const c = bytes[i + 2]
    const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0)
    out += B64.charAt((n >> 18) & 63) + B64.charAt((n >> 12) & 63)
    out += b === undefined ? '=' : B64.charAt((n >> 6) & 63)
    out += c === undefined ? '=' : B64.charAt(n & 63)
  }
  return out
}

const WINDOWS_COST =
  '[void][Windows.Networking.Connectivity.NetworkInformation,Windows.Networking.Connectivity,ContentType=WindowsRuntime]; ' +
  '$p = [Windows.Networking.Connectivity.NetworkInformation]::GetInternetConnectionProfile(); ' +
  'if ($p) { $c = $p.GetConnectionCost(); "$($c.NetworkCostType)|$($c.Roaming)|$($c.OverDataLimit)" } else { "None|False|False" }'

const RECHECK_MS = 60_000

const detect = async ($: EngineInterface): Promise<Network> => {
  const { platform } = await $.session.info()

  if (platform === 'windows' || platform === 'wsl') {
    const ran = await $.process.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-EncodedCommand', encodePs(WINDOWS_COST)], {
      timeoutMs: 15000,
    })
    const [cost = '', roaming = '', over = ''] = ran.stdout.trim().split('|')
    if (roaming === 'True') return { isMetered: true, why: 'Windows says this connection is roaming' }
    if (over === 'True') return { isMetered: true, why: 'Windows says this connection is over its data limit' }
    if (cost === 'Fixed' || cost === 'Variable') return { isMetered: true, why: 'Windows marks this connection as metered' }
    return { isMetered: false, why: `Windows reports this connection as ${cost || 'unknown'}` }
  }

  if (platform === 'linux') {
    const ran = await $.process.run(['nmcli', '-t', '-g', 'GENERAL.METERED', 'device', 'show'], { timeoutMs: 10000 })
    const isMetered = ran.stdout.split('\n').some(line => line.trim().startsWith('yes'))
    return { isMetered, why: isMetered ? 'NetworkManager marks this connection as metered' : 'NetworkManager reports no metered connection' }
  }

  return { isMetered: false, why: 'this system does not report metered connections' }
}

const RUN = 'Run it'
const SKIP = 'Not now'

// The last answer, kept a minute so a run of installs spawns PowerShell once.
let checkedAt = -Infinity
let last: Network = { isMetered: false, why: '' }

const network = async ($: EngineInterface, mode: Mode): Promise<Network> => {
  if (mode === 'always') {
    return { isMetered: true, why: 'Every connection is treated as metered (mode: always)' }
  }
  const now = await $.clock.now()
  if (now - checkedAt > RECHECK_MS) {
    last = await detect($).catch(() => ({ isMetered: false, why: 'the connection type could not be read' }))
    checkedAt = now
    $.ui.status(last.isMetered ? 'metered connection: downloads ask first' : undefined)
  }
  return last
}

export const register: Register = (on, options) => {
  const mode: Mode = options.mode === 'always' || options.mode === 'off' ? options.mode : 'auto'

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    // Not awaited: the first check spawns PowerShell, which shouldn't hold up the start.
    if (mode !== 'off') void network($, mode)
    return started
  })

  // The question is asked from the call itself, once permission has settled: a
  // tool.check 'ask' can be settled by auto mode's classifier when core already
  // sent the command there, and a rule that allows the command never asks.
  // Fails open: a broken check must not stop downloads altogether.
  on('tool.call', async ($, e, next) => {
    if (mode === 'off' || (e.tool !== 'Bash' && e.tool !== 'PowerShell')) return next(e)

    const command = (e as { command?: unknown }).command
    const what = typeof command === 'string' ? heavyDownload(command) : undefined
    if (!what) return next(e)

    const net = await network($, mode)
    if (!net.isMetered) return next(e)

    const question = `${net.why}, and this command may download a lot (${what}). Run it anyway?`
    // Rejects when dismissed, and in a -p run where nobody can be asked.
    const answer = await $.ui.ask(question, { header: 'Metered', options: [RUN, SKIP] }).catch(() => undefined)
    if (answer === RUN) return next(e)

    const said = answer === undefined ? 'nobody answered' : answer === SKIP ? 'the user chose not to' : `the user answered: ${answer}`
    return { deny: `metered-guard: not run on a metered connection (${said}). ${question}` }
  }).catch(($, e, next) => next(e))
}
