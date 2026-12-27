# Quickstart

## Máy dev

```sh
npm install
npm run fake
npm run dev
npm run dev:web
```

Mở http://localhost:5173, đăng nhập `an@example.com` (admin) hoặc `binh@example.com`.

1. Gửi góp ý bằng Bình: thấy `FB-1`, vài giây sau góp ý chờ ở phase Hermes sửa.
2. Báo Hermes bắt đầu, rồi gửi snapshot theo [contract](contracts/workflow.md):

   ```sh
   curl -X POST -H 'Authorization: Bearer dev-hermes-token' localhost:3000/internal/feedback/1/fixes
   curl -X POST -H 'Authorization: Bearer dev-deployer-token' -H 'content-type: application/json' -d @snapshot.json localhost:3000/internal/workflow-snapshots
   ```

   Roadmap đổi trong 30 giây; terminal của `npm run fake` in tin trong thread. Gửi lại cùng snapshot thì không có tin mới.
3. Đăng nhập An: thấy góp ý của Bình, chọn phase và thấy config. Bình không có lối vào config.

## Máy ảo

1. Thêm `ADMIN_EMAILS=<email>` vào `env/app.env`.
2. Merge PR, chờ image build xong, chạy `./vm.sh apply`.
3. `./vm.sh status` hiện "Đồng bộ phase: active"; trong 2 phút admin thấy config từng phase.
