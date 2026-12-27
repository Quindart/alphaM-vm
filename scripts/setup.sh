#!/usr/bin/env bash
set -euo pipefail

SPECKIT_VERSION="v1.5.1"
SPECKIT_REPO="git+https://github.com/github/spec-kit.git"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "setup.sh chỉ hỗ trợ macOS." >&2
  exit 1
fi

if ! command -v brew >/dev/null 2>&1; then
  echo "Cần Homebrew: https://brew.sh" >&2
  exit 1
fi

for tool in uv gh shellcheck; do
  if command -v "$tool" >/dev/null 2>&1; then
    echo "✓ $tool đã có"
  else
    brew install "$tool"
  fi
done

expected="${SPECKIT_VERSION#v}"
installed="$(uv tool list 2>/dev/null | awk '$1 == "specify-cli" {print $2}' | tr -d 'v')"
if [[ "$installed" == "$expected" ]]; then
  echo "✓ specify-cli $expected đã có"
else
  uv tool install --force specify-cli --from "$SPECKIT_REPO@$SPECKIT_VERSION"
  uv tool update-shell
fi

if gh auth status >/dev/null 2>&1; then
  echo "✓ gh đã đăng nhập"
else
  echo "! gh chưa đăng nhập: chạy 'gh auth login'"
fi
