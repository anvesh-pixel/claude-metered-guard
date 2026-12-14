// Commands that can download a lot, each with a short label for the prompt.
// Pure: no `$`, so tests can call it directly.
const HEAVY: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(?:npm|pnpm|yarn|bun)\s+(?:i|install|ci|add|update|upgrade|up)\b/i, 'JavaScript packages'],
  [/\b(?:npx|pnpx|bunx)\s|\b(?:pnpm|yarn)\s+dlx\b/i, 'a package fetched by npx'],
  [
    /\bpip3?\s+(?:install|download)\b|\bpy(?:thon3?)?\s+-m\s+pip\s+install\b|\bpipx\s+install\b|\buv\s+(?:sync|add|pip\s+install|tool\s+install)\b|\bpoetry\s+(?:install|add|update)\b|\bconda\s+(?:install|create|update)\b/i,
    'Python packages',
  ],
  [/\bcargo\s+(?:install|fetch|update|add)\b|\bgo\s+(?:get|install|mod\s+download)\b/i, 'Rust or Go packages'],
  [/\bdotnet\s+(?:restore|add\s+package|tool\s+install)\b|\bnuget\s+(?:install|restore)\b/i, '.NET packages'],
  [/\b(?:composer|bundle|gem)\s+(?:install|update|require)\b|\b(?:flutter|dart)\s+pub\s+(?:get|upgrade)\b/i, 'packages'],
  [/\bdocker\s+(?:pull|build)\b|\bdocker[- ]compose\s+(?:pull|build|up)\b|\bpodman\s+(?:pull|build)\b/i, 'container images'],
  [/\bgit\s+(?:clone|fetch|pull)\b|\bgit\s+lfs\s+(?:pull|fetch)\b|\bgit\s+submodule\s+update\b/i, 'a git download'],
  [
    /\b(?:winget|choco|scoop)(?:\.exe)?\s+(?:install|upgrade|update)\b|\b(?:apt|apt-get|dnf|yum|brew)\s+(?:install|upgrade|update)\b/i,
    'a software install',
  ],
  [/\bplaywright\s+install\b/i, 'browser downloads'],
  [/\bollama\s+pull\b|\bhuggingface-cli\s+download\b|\bhf\s+download\b/i, 'a model download'],
  [
    /\bwget\s|\bcurl\b[^\n|]*(?:\s-[a-zA-Z]*[oO]\b|\s--output\b|\s>\s)|\b(?:Invoke-WebRequest|iwr)\b[^\n]*-OutFile\b|\bStart-BitsTransfer\b/i,
    'a file download',
  ],
]

/** What the command downloads, or undefined when it does not look like a download. */
export const heavyDownload = (command: string): string | undefined =>
  HEAVY.find(([pattern]) => pattern.test(command))?.[1]
