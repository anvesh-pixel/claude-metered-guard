import { expect, test } from 'claude-code/testing'
import { heavyDownload } from './heavy'

const DOWNLOADS: ReadonlyArray<readonly [string, string]> = [
  ['npm install', 'JavaScript packages'],
  ['cd app && pnpm i', 'JavaScript packages'],
  ['npx create-vite@latest my-app', 'a package fetched by npx'],
  ['python -m pip install requests', 'Python packages'],
  ['uv sync', 'Python packages'],
  ['docker compose up -d', 'container images'],
  ['git clone https://github.com/torvalds/linux', 'a git download'],
  ['winget install Git.Git', 'a software install'],
  ['curl -L https://example.com/big.zip -o big.zip', 'a file download'],
  ['Invoke-WebRequest https://example.com/a.iso -OutFile a.iso', 'a file download'],
  ['ollama pull llama3', 'a model download'],
]

const EVERYDAY = ['npm run build', 'git status', 'git commit -m "fix"', 'curl https://api.example.com/health', 'pip list', 'docker ps', 'ls -la']

test('download commands are recognised and labelled', async () => {
  for (const [command, label] of DOWNLOADS) expect([command, heavyDownload(command)]).toEqual([command, label])
})

test('everyday commands are left alone', async () => {
  for (const command of EVERYDAY) expect([command, heavyDownload(command)]).toEqual([command, undefined])
})
