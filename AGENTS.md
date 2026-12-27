# Chỉ dẫn cho AI agent

Nguồn chuẩn duy nhất cho mọi agent (Claude Code, Cursor, Codex, Copilot). `CLAUDE.md` chỉ import file này. Không viết convention ở nơi khác.

## Bản đồ monorepo

| Dự án | Stack | Chỉ dẫn |
|---|---|---|
| `alpham-api-v1/` | Node.js 24, Express 5 (MVC), SQLite, đăng nhập Google | [`alpham-api-v1/AGENTS.md`](alpham-api-v1/AGENTS.md) |
| `alpham-web-v1/` | React 19, Vite (Feature-Sliced Design) | [`alpham-web-v1/AGENTS.md`](alpham-web-v1/AGENTS.md) |

Hạ tầng dùng chung: `deploy/` (máy ảo, deployer, Cloudflare), `hermes/` (agent sửa lỗi theo góp ý), `env/` (key thật, không commit), `scripts/`, `vm.sh` (lệnh vận hành). Đọc [`docs/rules/tooling.md`](docs/rules/tooling.md) trước khi sửa các phần này hoặc CI.

Hai dự án chung một npm workspace: cài, lint và test chạy từ root bằng `npm install`, `npm run lint`, `npm test`, `npm run build`. Sửa tool thì chạy thêm `npm run lint:tools`. Đọc `AGENTS.md` của dự án trước khi sửa code trong đó.

## Phân tầng context

- **L0** — file này: nguyên tắc chung, git, vòng đời task.
- **L1** — `<dự án>/AGENTS.md`: stack, lệnh, rule luôn áp dụng, index sang L2.
- **L2** — `docs/rules/*.md` (root: dùng chung; `<dự án>/docs/rules/`: riêng dự án): rule chi tiết, chỉ đọc khi task liên quan.
- **Spec** — `.specify/memory/constitution.md`: gate cho spec-kit; nguyên tắc code trỏ về rule L0/L1/L2, riêng quy ước viết spec và quyết định quy trình nằm tại đây. `specs/NNN-*/`: spec, plan, tasks của từng feature.
- **Memory** — `memory/`: ngữ cảnh sản phẩm và bài học chung, được commit.

Rule ở tầng dưới cụ thể hơn và được ưu tiên khi mâu thuẫn với tầng trên. Mâu thuẫn không rõ ràng thì hỏi trước.

## Nguyên tắc code

Trước khi viết, sửa hoặc refactor code, đọc [`docs/rules/coding-guidelines.md`](docs/rules/coding-guidelines.md): nêu giả định, giữ code đơn giản, sửa đúng phạm vi, xác minh kết quả. Ngoài ra:

- **Không viết comment mới trong code** (TS, SQL, shell…); giải thích đưa vào PR hoặc `docs/`. Không tự xoá comment có sẵn.
- **Không hardcode:** dùng config/constant/token sẵn có.
- **Không sửa tay file generate:** `api.gen.ts` ở cả hai dự án (chạy `npm run api:gen`), file do Specify CLI quản lý trong `.specify/` (trừ `memory/constitution.md` và `templates/overrides/`) và `.github/skills/speckit-*`.
- **Không nâng dependency** như tác dụng phụ của task.

## Git và PR

- Branch: `feat/<mô-tả-kebab>` hoặc `refactor/<mô-tả-kebab>`, tách từ `main`. PR base là `main`. Hermes dùng `fix/FB-<số>`.
- Commit theo Conventional Commits, có scope khi chỉ chạm một dự án: `feat(web): ...`, `docs(api): ...`.
- Không push thẳng lên `main`: merge vào `main` là deploy. Không commit secret (`env/*.env`, `*.pem`).
- Giữ `(FB-<số>)` trong tiêu đề commit khi merge; app dựa vào đó để báo góp ý đã deploy.
- PR theo [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md).

## Memory chung

| File | Nội dung |
|---|---|
| [`memory/project-context.md`](memory/project-context.md) | Sản phẩm, đối tượng, tính năng |
| [`memory/lessons.md`](memory/lessons.md) | Lỗi agent hay mắc và cách tránh |

Backlog và trạng thái tính năng nằm ở GitHub Issues và `specs/`, không ghi vào memory. Mục trong `lessons.md` đã ổn định thì chuyển thành rule ở L1/L2 rồi xoá khỏi memory. Memory cá nhân của từng tool chỉ giữ sở thích riêng; điều cả team cần biết phải nằm trong repo.

## Spec-kit

Lần đầu clone: chạy `scripts/setup.sh` (macOS; cài `uv`, `gh`, `shellcheck`, Specify CLI đúng phiên bản pin). Nâng phiên bản Specify CLI chỉ trong PR `chore` riêng.

**Bắt buộc** đi qua `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` khi task thoả ít nhất một điều kiện:

- Thêm hoặc đổi hành vi người dùng thấy hoặc tương tác.
- Thêm hoặc đổi API contract.
- Thay đổi chạm từ 2 dự án trở lên.

Ngoại lệ: PR `fix/FB-<số>` của Hermes không cần spec, vì góp ý đã có mã theo dõi và người duyệt quyết định.

**Không bắt buộc** cho bug fix, refactor không đổi hành vi, docs, chore, chỉnh UI nhỏ không đổi trải nghiệm. Tuy vậy:

- Bug fix: code sai so với spec → sửa code; spec sai hoặc thiếu → đính chính spec rồi sửa code; lỗi kỹ thuật nội bộ → không cần đụng spec.
- Phạm vi phát sinh thoả một trong ba điều kiện trên → chuyển sang spec-kit trước khi làm tiếp phần đó.

Spec mô tả hành vi mong muốn, không ghi lại mọi thay đổi code. Quy ước viết spec (ngôn ngữ, `Supersedes`/`Superseded by`) nằm trong [constitution](.specify/memory/constitution.md).

CI `spec-check` chặn PR vào `main` khi dòng `Spec:` trong body PR thiếu hoặc sai, `tasks.md` của spec còn task chưa xong, hoặc file do Specify CLI quản lý bị sửa tay. Tự kiểm tra trước khi mở PR: `PR_BODY='<dòng Spec>' scripts/spec-check.sh`.

## Vòng đời task

1. **Bắt đầu:** đọc `memory/lessons.md`, issue của task, `specs/` liên quan (nếu có), rồi `AGENTS.md` của dự án liên quan và các file L2 mà index chỉ tới. Task thuộc diện bắt buộc spec-kit → chạy `/speckit-specify`, link issue vào `spec.md`.
2. **Trong lúc làm:** gặp quyết định chưa có rule thì hỏi user; chốt xong ghi vào `research.md` của feature, hoặc mục Governance của constitution nếu là quyết định quy trình dùng chung.
3. **Kết thúc (trước khi commit):**
   - Đánh dấu task đã xong trong `tasks.md`.
   - Bị user sửa một lỗi có thể lặp lại → thêm 1 dòng vào `memory/lessons.md`.
   - Đổi convention → sửa đúng file rule L1/L2, không ghi vào memory.
   - Báo cáo: hành vi thay đổi, file đã sửa, lệnh đã chạy và kết quả, hạn chế/rủi ro còn lại.
4. **Task dài, phải tách phiên:** tiến độ nằm ở checkbox trong `tasks.md`; task không có spec thì ghi tiến độ và bước tiếp theo vào issue trước khi dừng.

## Skills và agents

- Skills: `.github/skills/` (Copilot). `.claude/skills` là symlink tới đó — chỉ sửa ở `.github/skills/`.
- Custom agent của Copilot: `.github/agents/`.
