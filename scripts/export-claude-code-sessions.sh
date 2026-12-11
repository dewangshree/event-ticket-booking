#!/usr/bin/env bash
# Copies the native Claude Code session transcripts (JSONL, exactly as Claude Code
# stores them) for this assessment into prompts/claude-code/.
#
# The only changes made are the redactions the assessment permits:
#   - the git user's email address          -> <REDACTED_EMAIL>
#     (also its part before the @ on its own, e.g. when it appears inside a search command)
#   - the local home directory path ($HOME) -> <HOME>
# Nothing is summarised, reordered or removed.
#
# Usage (run AFTER the Claude Code session has ended, so the transcript is complete):
#   scripts/export-claude-code-sessions.sh [claude-project-dir]
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# Claude Code keeps transcripts under ~/.claude/projects/<working dir with / replaced by ->/
default_project_dir="$HOME/.claude/projects/$(dirname "$repo_root" | sed 's#/#-#g')"
project_dir="${1:-$default_project_dir}"
target_dir="$repo_root/prompts/claude-code"
email="$(git -C "$repo_root" config user.email || true)"

if ! compgen -G "$project_dir/*.jsonl" > /dev/null; then
  echo "No session transcripts found in $project_dir" >&2
  exit 1
fi

mkdir -p "$target_dir"
for transcript in "$project_dir"/*.jsonl; do
  name="$(basename "$transcript")"
  EMAIL="$email" HOME_DIR="$HOME" perl -pe '
    BEGIN { $e = $ENV{EMAIL}; $h = $ENV{HOME_DIR}; }
    s/\Q$e\E/<REDACTED_EMAIL>/g if length $e;
    if (length $e) { ($l = $e) =~ s/\@.*//; s/\Q$l\E/<REDACTED_EMAIL>/gi if length $l >= 6; }
    s/\Q$h\E/<HOME>/g;
  ' "$transcript" > "$target_dir/$name"
  echo "Exported $name ($(wc -l < "$target_dir/$name" | tr -d ' ') lines)"
done
