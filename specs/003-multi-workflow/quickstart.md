# Quickstart

`npm run fake`, `npm run dev`, `npm run dev:web`, đăng nhập `an@example.com`.

1. Gửi một snapshot theo [002](../002-workflow-roadmap/quickstart.md) có đủ config Slack và Hermes: workflow mặc định được nhập.
2. Tạo workflow "Ý tưởng", channel `C0IDEA`, token `xoxb-moi`, `xapp-moi`: Slack giả in tin chào vào `C0IDEA`. Token chứa `sai` thì báo lỗi ở đúng ô.
3. Gửi góp ý loại "Ý tưởng": tin vào `C0IDEA`, hiện ở roadmap của "Ý tưởng".
4. `strings` file database: không có token nào.

Máy ảo: merge, chờ build, chạy `./vm.sh apply`, rồi tạo workflow thật trên UI và ra lệnh trong channel mới.
