# AI chat history

Every AI session used for this assessment, kept exactly as each tool exports or stores it.
The only changes are the redactions the assessment allows (email address and local home-directory
path).

| Tool | File(s) | How it was produced |
|---|---|---|
| Claude Code (VS Code extension) | `claude-code/*.jsonl` | Native session transcripts that Claude Code stores under `~/.claude/projects/`, copied by [`scripts/export-claude-code-sessions.sh`](../scripts/export-claude-code-sessions.sh). The script replaces only the git email address with `<REDACTED_EMAIL>` and the home directory path with `<HOME>`. |
| ChatGPT | `chatgpt/` | _Pending: exported by the author from ChatGPT (Settings → Data controls → Export, or a public share link)._ |

Notes:

- The JSONL format is Claude Code's own: one JSON object per message or tool event, in order.
- The Claude Code transcript must be re-exported after the last session ends so that it is complete.
