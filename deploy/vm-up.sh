#!/bin/bash
# Dựng máy ảo (nếu chưa có), cài deployer và Hermes, deploy image từ GHCR. Chạy lại được nhiều lần.
# Merge PR chỉ cập nhật app. Khi đổi file trong deploy/ hoặc hermes/, chạy lại script này.
set -euo pipefail
cd "$(dirname "$0")/.."
VM=alpham-vm

grep -q '^WORKFLOW_ENCRYPTION_KEY=.' env/app.env 2>/dev/null ||
  { printf '\nWORKFLOW_ENCRYPTION_KEY=%s\n' "$(openssl rand -hex 32)" >> env/app.env; echo "Đã tạo WORKFLOW_ENCRYPTION_KEY trong env/app.env. Hãy sao lưu: mất khoá này thì phải nhập lại key của mọi workflow."; }
./env/check.sh >/dev/null || { ./env/check.sh; exit 1; }
command -v multipass >/dev/null || { echo "Chưa có Multipass: brew install --cask multipass"; exit 1; }
for f in app.env google.env deployer.env hermes.env github-app.env github-app.pem tunnel.env; do [[ -f env/$f ]] || { echo "Thiếu env/$f"; exit 1; }; done
[[ -z $(git status --porcelain -- deploy hermes) ]] ||
  { echo "deploy/ hoặc hermes/ có thay đổi chưa commit, script chỉ đưa commit hiện tại vào máy ảo"; exit 1; }

vm() { multipass exec "$VM" -- sudo "$@"; }

if ! multipass info "$VM" >/dev/null 2>&1; then
  multipass launch 24.04 --name "$VM" --cpus 2 --memory 4G --disk 20G --timeout 900 --cloud-init deploy/cloud-init.yaml
fi
multipass start "$VM"
multipass exec "$VM" -- cloud-init status --wait
vm install -m 600 /dev/stdin /etc/netplan/60-mtu.yaml < deploy/netplan-mtu.yaml
vm netplan apply

# Gửi qua stdin để secret không nằm trong tham số lệnh hay file tạm.
for f in app.env google.env deployer.env hermes.env github-app.env github-app.pem tunnel.env; do vm install -m 600 /dev/stdin "/etc/alpham-vm/$f" < "env/$f"; done
git archive HEAD deploy hermes |
  vm sh -c 'cd /opt/alpham-vm && rm -rf new && mkdir new && tar -x -C new && rm -rf current && mv new current'
vm sh -c 'id hermes >/dev/null 2>&1 || useradd -m -s /bin/bash hermes'
vm sh -c 'cp /opt/alpham-vm/current/deploy/*.service /opt/alpham-vm/current/deploy/*.timer /etc/systemd/system/ && systemctl daemon-reload && systemctl enable -q --now alpham-vm-deploy.timer github-token.timer && systemctl start github-token.service'
vm systemctl start alpham-vm-deploy.service || { vm journalctl -u alpham-vm-deploy -n 40 --no-pager; exit 1; }
gateway=/opt/alpham-vm/current/deploy/gateway.yml
if grep -q '^TUNNEL_TOKEN=.' env/tunnel.env; then vm docker compose -f "$gateway" up -d; else vm docker compose -f "$gateway" down; fi
vm /opt/alpham-vm/current/hermes/setup.sh
vm systemctl enable -q --now workflow-sync.timer
vm systemctl start workflow-sync.service || echo "Chưa đồng bộ được workflow, máy ảo sẽ tự thử lại mỗi phút"

IP=$(multipass info "$VM" --format csv | awk -F, 'NR==1 {for (i=1; i<=NF; i++) if ($i=="Ipv4") c=i} NR==2 {print $c}')
curl -fsS "http://$IP:3000/health"
echo
echo "App chạy ở http://$IP:3000"
echo "Đăng nhập Google: chạy ./vm.sh localhost rồi mở http://localhost:5173"
