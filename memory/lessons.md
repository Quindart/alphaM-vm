# Bài học

Lỗi agent hay mắc và cách tránh. Mỗi dòng: `- [phạm vi] lỗi → cách tránh`. Lặp lại nhiều lần thì chuyển thành rule ở L1/L2.

- [hạ tầng] Dùng chung `SLACK_APP_TOKEN` cho hai Hermes → Slack chia lệnh ngẫu nhiên; mỗi Hermes cần một Slack app riêng
- [api] Mở app bằng IP máy ảo hoặc link Quick Tunnel → Google từ chối đăng nhập; dùng `./vm.sh localhost` hoặc tên miền cố định
- [hạ tầng] Docker trong máy ảo Multipass báo `TLS handshake timeout` khi kéo image dù `curl` vẫn được → gói 1500 byte bị rơi trên đường mạng; giữ MTU 1400 trong `deploy/netplan-mtu.yaml`
