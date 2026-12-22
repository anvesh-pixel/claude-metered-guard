<p align="center"><img src="docs/banner.svg" width="100%" alt="Metered Guard: asks before big downloads on a phone hotspot"></p>

# metered-guard

A [Claude Code](https://claude.com/claude-code) mod for working on a phone hotspot or a data cap. On a metered connection, Claude asks you before running a command that can download a lot: `npm install`, `pip install`, `docker pull`, `git clone`, `winget install` and similar. On normal Wi-Fi or Ethernet it stays silent.

![metered-guard asking before npm install](docs/screenshot.png)

*Real session in the default `auto` mode, on a USB-tethered connection marked metered in Windows Settings. Asked to install a project's dependencies, Claude went to run `npm install`, and metered-guard asked first.*

## Requirements

- Claude Code with mod support (built and tested on 2.1.346)
- Windows: nothing extra (it reads the connection type through Windows PowerShell 5.1, which ships with Windows)
- Linux: NetworkManager (`nmcli`) for automatic detection
- macOS: no automatic detection, so use the `always` mode

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install metered-guard --marketplace anvesh-pixel/claude-metered-guard
```

Answer `y` to add the marketplace, choose a scope (user installs it for every session), then pick a mode.

From a shell:

```bash
claude plugin install metered-guard --marketplace anvesh-pixel/claude-metered-guard
```

In the desktop app, where `/plugin` doesn't run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `anvesh-pixel/claude-metered-guard`, then **Add plugin**.

## Modes

| Mode | Asks before a download |
| --- | --- |
| `auto` (default) | when Windows marks the connection as metered, roaming or over its data limit (Settings > Network & internet > your connection > Metered connection), or NetworkManager marks it metered on Linux |
| `always` | on every connection: for a hotspot or capped router that Windows doesn't flag |
| `off` | never |

Pick it when installing, change it from `/plugin`, or set it in `~/.claude/settings.json`:

```json
{
  "pluginConfigs": {
    "metered-guard@claude-metered-guard": { "options": { "mode": "always" } }
  }
}
```

## What it does

- Before a `Bash` or `PowerShell` call runs, it checks the command against a list of download-heavy commands:
  - Package managers for JavaScript, Python, Rust, Go, .NET, Ruby, PHP and Dart
  - `docker` and `podman` pull or build
  - `git clone`, `fetch` and `pull`
  - `winget`, `choco`, `scoop`, `apt` and `brew` installs
  - `playwright install` and `ollama pull`
  - Downloads with `curl -o`, `wget` or `Invoke-WebRequest -OutFile`
- On a match on a metered connection, it asks you **Run it** or **Not now**. **Not now** refuses the call, and Claude is told why.
- Everyday commands never ask: `npm run build`, `git status`, `git commit`, or a plain `curl` to an API.
- It reads the connection type at most once a minute. While the connection is metered, the status line says so.

The question comes from the tool call itself, after Claude Code's own permission check. So it also asks in auto mode, and for commands your allow rules already permit. If a command also needs Claude Code's usual permission, you answer that prompt first, then this one.

## Limits

- Tested on Windows 11 in `auto` mode. On an unmetered connection it stays silent. On a connection marked metered in Settings, it asked in a terminal session and refused the download under `claude -p`. How the question looks in the Claude desktop app hasn't been checked yet.
- It matches the command text, so a script that downloads things internally (`./setup.sh`) isn't caught.
- Where nobody can answer, such as `claude -p`, a download on a metered connection is refused.

## Develop

```bash
git clone https://github.com/anvesh-pixel/claude-metered-guard
cd claude-metered-guard
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```

## License

MIT

---

Made by [Anveshh](https://github.com/anvesh-pixel). See my other little helpers there.
