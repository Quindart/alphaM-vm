#!/bin/bash
# Copy database mới nhất từ máy ảo về data/alpham-vm.db (bản để xem, sửa ở đây không ảnh hưởng app).
set -euo pipefail
umask 077
mkdir -p "$(dirname "$0")/../data"
cd "$(dirname "$0")/../data"
trap 'rm -f alpham-vm.db.new*' EXIT
/usr/local/bin/multipass exec alpham-vm -- sudo sh -c 'f=$(mktemp) && sqlite3 /var/lib/docker/volumes/alpham-vm_data/_data/alpham-vm.db ".backup $f" && cat "$f" && rm "$f"' > alpham-vm.db.new
# Tắt WAL để bản copy chỉ gồm đúng một file.
[[ $(sqlite3 alpham-vm.db.new 'PRAGMA journal_mode=DELETE; PRAGMA integrity_check' | tail -1) == ok ]]
rm -f alpham-vm.db-wal alpham-vm.db-shm
mv alpham-vm.db.new alpham-vm.db
echo "Đã cập nhật $PWD/alpham-vm.db"
