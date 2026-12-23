#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

fail() {
  echo "✗ $1" >&2
  exit 1
}

body="${PR_BODY:-}"
spec_line="$(printf '%s\n' "$body" | grep -m1 -E '^[[:space:]]*-?[[:space:]]*Spec:' || true)"
[[ -n "$spec_line" ]] || fail "Body PR thiếu dòng 'Spec:' (xem .github/PULL_REQUEST_TEMPLATE.md)."

spec_re='(specs/[0-9]{3}-[A-Za-z0-9._-]+)'
no_spec_re='không cần spec:[[:space:]]*([^`]*)'

if [[ "$spec_line" =~ $spec_re ]]; then
  dir="${BASH_REMATCH[1]}"
  [[ -d "$dir" ]] || fail "Không có thư mục $dir."
  [[ -f "$dir/tasks.md" ]] || fail "$dir chưa có tasks.md."
  if grep -nE '^[[:space:]]*- \[ \]' "$dir/tasks.md"; then
    fail "Còn task chưa xong trong $dir/tasks.md."
  fi
  echo "✓ Spec: $dir"
elif [[ "$spec_line" =~ $no_spec_re ]]; then
  reason="$(printf '%s' "${BASH_REMATCH[1]}" | sed -E 's/^[[:space:]]+|[[:space:]]+$//g')"
  [[ -n "$reason" && "$reason" != "<lý do>" ]] || fail "Dòng 'không cần spec:' chưa ghi lý do."
  echo "✓ Không cần spec: $reason"
else
  fail "Dòng 'Spec:' phải là 'specs/NNN-<tên>/' hoặc 'không cần spec: <lý do>'."
fi

command -v specify >/dev/null 2>&1 || fail "Chưa có Specify CLI; chạy scripts/setup.sh."
status="$(specify integration status 2>&1)"
grep -q 'Modified managed files: 0' <<<"$status" && grep -q 'Missing managed files: 0' <<<"$status" \
  || fail "File do Specify CLI quản lý bị sửa tay hoặc bị xoá:
$status"
echo "✓ File do Specify CLI quản lý còn nguyên"
