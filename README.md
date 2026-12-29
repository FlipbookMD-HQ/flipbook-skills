# Flipbook skills

![Flipbook Skills](logo.svg)

Agent skills for [Flipbook MD](https://github.com/FlipbookMD-HQ/flipbook-md) and [Flipbook Studio](https://github.com/FlipbookMD-HQ/flipbook-studio). Each folder is one skill. Copy the folders into the skills directory your agent reads.

| Skill | Use it when |
| --- | --- |
| `explain-deck` | Explain a topic as a new deck. |
| `convert-deck` | Turn a file or pasted text into a deck. Reads `explain-deck` for the file format. |
| `theme-deck` | Write `presentation.css` for a deck that already exists. |
| `present-deck` | Open a deck with `flipbook show`. |
| `export-deck` | Export PNG images or an MP4. Reads `explain-deck` for presets. |
| `flipbook-studio` | Run the visual editor. |
| `write-song` | Write a song with [Flipbook Score](https://github.com/FlipbookMD-HQ/flipbook-score) and export it as audio. |

`explain-deck` is the contract for `presentation.yml`, slides, themes, kits, and export presets. The other skills point at it instead of repeating those rules.

The contract matches the `flipbook` CLI 0.14.0 (`flipbook-md` on npm, `@flipbook-md/core` 0.24.0) and Studio 0.5.0. The slide files are the same.

`write-song` has its own contract, which matches `@flipbook-md/score` 0.3.0 and the `flipbook` CLI 0.15.1. It carries a script and an example, so copy its whole folder.

## Install

Copy the skill folders into the directory your agent loads:

| Agent | Directory |
| --- | --- |
| Grok Build | `~/.grok/skills/` |
| Claude Code | `~/.claude/skills/` |
| Codex | `~/.cursor/skills/` |

A project can carry its own copy in `.cursor/skills/` or `.claude/skills/` at the project root. Copy the folders. Do not copy this README into a skill directory.

These skills are [MIT](LICENSE) licensed, the same as Flipbook MD.
