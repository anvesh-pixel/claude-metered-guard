import { expect, test } from 'claude-code/testing'

// What stands for the Bash tool beneath the plugin.
const BASH_RAN = { result: { stdout: 'done', stderr: '', interrupted: false } }

test('mode always: a download is refused with the question when nobody can be asked', { options: { mode: 'always' } }, async ($, on) => {
  on('tool.call', () => BASH_RAN)
  const ran = await $.tool.call({ tool: 'Bash', command: 'npm install' })
  expect([ran.deny !== undefined || ran.isError === true, /metered-guard: not run on a metered connection.*JavaScript packages.*Run it anyway\?/.test(String(ran.deny ?? ran.text))]).toEqual([true, true])
})

test('mode always: an everyday command runs', { options: { mode: 'always' } }, async ($, on) => {
  on('tool.call', () => BASH_RAN)
  const ran = await $.tool.call({ tool: 'Bash', command: 'npm run build' })
  expect([ran.deny, ran.isError === true]).toEqual([undefined, false])
})

test('mode off: downloads run without a question', { options: { mode: 'off' } }, async ($, on) => {
  on('tool.call', () => BASH_RAN)
  const ran = await $.tool.call({ tool: 'Bash', command: 'npm install' })
  expect([ran.deny, ran.isError === true]).toEqual([undefined, false])
})
