#!/bin/bash
# Bộ lệnh vận hành alpham-vm + Hermes. Chạy ./vm.sh để mở menu, ./vm.sh help để xem danh sách.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
VM=alpham-vm
REPO=$(sed -n 's/^GITHUB_REPO=//p' env/github-app.env 2>/dev/null)
DB=/var/lib/docker/volumes/alpham-vm_data/_data/alpham-vm.db
LOGS=/home/hermes/.hermes/logs
COMPOSE=/opt/alpham-vm/current/deploy/compose.yml

vm() { multipass exec "$VM" -- sudo "$@"; }
ip() { multipass info "$VM" --format csv | awk -F, 'NR==1 {for (i=1; i<=NF; i++) if ($i=="Ipv4") c=i} NR==2 {print $c}'; }
sql() { vm sqlite3 -readonly -box "$DB" "$1"; }
hermes_cli() { vm -iu hermes env DOCKER_HOST="unix:///run/user/$(vm id -u hermes | tr -d '\r')/docker.sock" hermes "$@"; }

COMMANDS=(
  "status|Tình trạng máy ảo, app, Hermes"
  "localhost|Mở app của máy ảo ở http://localhost:5173 (Ctrl+C để dừng)"
  "feedback|20 góp ý mới nhất"
  "outbox|20 tin Slack mới nhất, kể cả tin đang kẹt"
  "db|Gõ SQL trực tiếp (chỉ đọc)"
  "db-copy|Copy database mới về data/alpham-vm.db cho DBeaver"
  "log-app|Log app (Ctrl+C để thoát)"
  "log-hermes|Log từng bước Hermes làm"
  "log-slack|Log tin Slack vào/ra của Hermes"
  "log-error|50 dòng lỗi gần nhất của Hermes"
  "log-deploy|Lịch sử deploy"
  "log-sync|Log đồng bộ GitHub và config vào roadmap"
  "prs|Pull request và kết quả CI"
  "chat|Mở giao diện chat Hermes (TỐN PHÍ khi gửi tin)"
  "sessions|Các phiên Hermes đã làm"
  "cost|Chi phí Hermes"
  "link|Link công khai của alpham-vm"
  "link-off|Tắt link công khai"
  "link-on|Bật lại link công khai"
  "start|Bật máy ảo"
  "stop|Tắt máy ảo"
  "restart|Khởi động lại máy ảo"
  "apply|Áp dụng key trong env/ và thay đổi đã commit ở deploy/, hermes/"
)

run() {
  case $1 in
    status)
      multipass info "$VM" | grep -E 'State|IPv4|Memory|Disk'
      vm sh -c '
        printf "App:            "; curl -fsS -m 5 http://127.0.0.1:3000/health || printf "KHÔNG CHẠY"; echo
        printf "Tự deploy:      "; systemctl is-active alpham-vm-deploy.timer
        printf "Token GitHub:   "; systemctl is-active github-token.timer
        printf "Đồng bộ phase:  "; systemctl is-active workflow-sync.timer
        printf "Hermes:         "; runuser -u hermes -- env XDG_RUNTIME_DIR=/run/user/$(id -u hermes) systemctl --user is-active hermes-gateway
        printf "Tin Slack kẹt:  "; sqlite3 -readonly '"$DB"' "SELECT count(*) FROM outbox WHERE sent_at IS NULL"
        printf "Link công khai: "; docker ps -q -f name=gateway-cloudflared | grep -q . && echo "ĐANG BẬT" || echo "tắt"' ;;
    localhost) node scripts/localhost-proxy.ts "$(ip)" ;;
    feedback) sql "SELECT id, status, message, datetime(created_at/1000,'unixepoch','+7 hours') AS luc FROM feedback ORDER BY id DESC LIMIT 20" ;;
    outbox) sql "SELECT id, feedback_id AS fb, attempts AS loi, substr(replace(text,char(10),' '),1,60) AS tin, coalesce(datetime(sent_at/1000,'unixepoch','+7 hours'),'CHƯA GỬI') AS da_gui FROM outbox ORDER BY id DESC LIMIT 20" ;;
    db) echo "Bảng: users, sessions, workflows, feedback, feedback_progress, outbox. Thoát: .quit"; vm sqlite3 -readonly -box "$DB" ;;
    db-copy) ./scripts/db-copy.sh ;;
    log-app) vm docker logs -f --tail 100 alpham-vm-app-1 ;;
    log-hermes) vm tail -n 40 -f "$LOGS/agent.log" ;;
    log-slack) vm tail -n 40 -f "$LOGS/gateway.log" ;;
    log-error) vm tail -n 50 "$LOGS/errors.log" ;;
    log-deploy) vm sh -c 'journalctl -u alpham-vm-deploy --no-pager -o short-iso | grep "deploy.sh.*Deploy" | tail -30' ;;
    log-sync) vm journalctl -u workflow-sync --no-pager -o short-iso -n 40 ;;
    prs) gh pr list -R "$REPO" --state all -L 10; echo; gh run list -R "$REPO" -L 5 ;;
    chat) hermes_cli --tui ;;
    sessions) hermes_cli sessions list ;;
    cost) hermes_cli insights ;;
    link)
      [[ -n $(vm docker ps -q -f name=gateway-cloudflared) ]] || { echo "Link công khai đang tắt"; return 1; }
      sed -n 's/^PUBLIC_BASE_URL=//p' env/google.env ;;
    link-off) vm docker stop gateway-cloudflared-1 >/dev/null && echo "Đã tắt link công khai" ;;
    link-on) vm docker start gateway-cloudflared-1 >/dev/null && run link ;;
    start | stop | restart) multipass "$1" "$VM" ;;
    apply) ./deploy/vm-up.sh && vm docker compose -f "$COMPOSE" up -d --force-recreate ;;
    help) for c in "${COMMANDS[@]}"; do printf '  %-11s %s\n' "${c%%|*}" "${c#*|}"; done ;;
    *) echo "Không có lệnh: $1"; run help; return 2 ;;
  esac
}

[[ $# -eq 0 ]] || { run "$1"; exit; }

trap ':' INT # Ctrl+C chỉ thoát log, không thoát menu
while true; do
  echo
  for i in "${!COMMANDS[@]}"; do printf '%3d) %-11s %s\n' $((i + 1)) "${COMMANDS[$i]%%|*}" "${COMMANDS[$i]#*|}"; done
  read -r -p "Chọn số (q để thoát): " n || { echo; exit 0; }
  [[ $n == q ]] && exit 0
  if [[ $n =~ ^[1-9][0-9]?$ ]] && ((n <= ${#COMMANDS[@]})); then echo; run "${COMMANDS[$((n - 1))]%%|*}"; else echo "Số không hợp lệ"; fi
done
