#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

command -v shellcheck >/dev/null || { echo "Chưa có shellcheck: chạy scripts/setup.sh" >&2; exit 1; }
if command -v pyflakes3 >/dev/null; then
  pyflakes=(pyflakes3)
elif command -v uvx >/dev/null; then
  pyflakes=(uvx --quiet pyflakes@3.4.0)
else
  echo "Chưa có pyflakes: chạy scripts/setup.sh để cài uv" >&2
  exit 1
fi

shell_files=()
while IFS= read -r file; do
  if [[ "$(head -n 1 "$file")" =~ ^#!.*(bash|sh)$ ]]; then shell_files+=("$file"); fi
done < <(git ls-files --cached --others --exclude-standard vm.sh deploy hermes scripts env)

shellcheck --severity=warning --format=gcc "${shell_files[@]}"
"${pyflakes[@]}" deploy
echo "✓ ${#shell_files[@]} script shell và phần Python trong deploy/ đạt"
