# Bộ Agent Kit — Hướng dẫn sử dụng

Bộ kit chuẩn cho **Claude Code** và **Antigravity/Gemini**, chắt lọc từ 12 repo trong `Agents/` (xem [NOTICE.md](NOTICE.md)).
Skill viết bằng tiếng Anh (tiết kiệm token, agent làm theo chính xác hơn); agent luôn trả lời bạn bằng tiếng Việt.

## 1. Cấu trúc

```
AGENTS.md              Luật lõi luôn nạp: không đoán · làm đúng yêu cầu · thay đổi nhỏ nhất · bằng chứng
                       trước khi tuyên bố · bộ nhớ dự án · review liên tục
CLAUDE.md / GEMINI.md  Trỏ về AGENTS.md
.agents/
  workflows/*.md       8 quy trình, gọi bằng /tên (Antigravity: workflow; Claude Code: command)
  skills/<tên>/        14 skill, chỉ nạp khi cần; references/ chỉ đọc khi bước yêu cầu
  agents/*.md          6 subagent
  scripts/             install · sync-claude · check-kit
docs/ai/               Bộ nhớ dự án (sinh ra ở mỗi project): STATE.md · DECISIONS.md · log/YYYY-MM.md
.claude/               Bản sao sinh tự động cho Claude Code + hook SessionStart (đừng sửa skills/agents/commands ở đây)
```

## 2. Workflow — từ ý tưởng đến sản phẩm

```
/new-project ─► setup ─► spec ⛔ ─► architecture ─► plan ⛔ ─► /build ─► /release-check ⛔ ─► ship
/feature     ─► spec ⛔ ─► plan ⛔ ─► /build ─► review cuối (agent mới) ─► verify ─► ship (khi bạn chọn)
/build       ─► mỗi task: TDD ─► review task ─► ghi STATE + log ─► (3 task) checkpoint toàn bộ
/bugfix      ─► debug (tái hiện, nguyên nhân gốc) ─► test hồi quy đỏ ─► sửa ─► review ─► verify
/release-check ─► code-reviewer ‖ security-auditor ‖ test-engineer (‖ ui-designer) ─► GO / NO-GO + rollback
/resume · /handoff · /retro   tiếp tục từ bộ nhớ · chốt phiên cho phiên sau · cải tiến kit sau mỗi đợt
/update-kit  (chỉ Tuhoc) cập nhật kit từ các repo vừa pull trong Agents/
```
⛔ = cổng chờ bạn duyệt (được ghi vào log; duyệt không có trong log coi như chưa duyệt).

## 3. Review liên tục

| Cổng | Khi nào | Cách làm |
|---|---|---|
| Spec | trước khi lập plan | bạn duyệt tiêu chí nghiệm thu |
| Plan | trước khi code | tự kiểm checklist + bạn duyệt |
| Test | mỗi lát cắt | test đỏ trước, xanh sau; cả suite xanh |
| Review task | sau mỗi task | skill `review` trên diff của task; sửa hết Critical/Important |
| Checkpoint | ~3 task/lần | test + lint + typecheck + build |
| Review cuối | trước khi xong/merge | `code-reviewer` context mới (+ security/UI khi liên quan) |
| Done | trước mọi tuyên bố "xong" | `verify` — Definition of Done có bằng chứng |

## 4. Bộ nhớ phiên & audit (chống mất dữ liệu)

- `docs/ai/STATE.md` — ảnh chụp hiện tại: mục tiêu, spec/plan đang làm, checklist task, **bước tiếp theo**, baseline kiểm chứng, câu hỏi mở.
- `docs/ai/DECISIONS.md` — mọi quyết định (ID, lý do, giá phải trả nếu sai, ai quyết), chỉ thêm không sửa.
- `docs/ai/log/YYYY-MM.md` — nhật ký audit có giờ: start, change, verify, review, decision, approval, risk, blocker, handoff. Tự che secret.
- **Claude Code:** hook `SessionStart` (startup/resume/clear/compact) tự nạp lại STATE + 10 log gần nhất + `git status` (thấy cả việc chưa kịp ghi checkpoint); hook `PreCompact` ghi mốc compact vào log. Cần `python` trên PATH.
- **Antigravity:** luật trong `AGENTS.md` bắt agent đọc STATE đầu phiên; dùng `/resume`.
- **Bảo vệ dữ liệu:** trước thao tác phá hủy (reset, clean, xóa, force push, migration) phải hỏi bạn + snapshot (WIP commit/stash/backup) + ghi log vị trí snapshot.

```bash
python .agents/skills/session/scripts/memory.py init
python .agents/skills/session/scripts/memory.py log verify "npm test -> 42 passed"
python .agents/skills/session/scripts/memory.py decide "Dùng Postgres" --why "dữ liệu quan hệ" --by user
python .agents/skills/session/scripts/memory.py show --tail 10
```

## 5. Skills

| Skill | Dùng khi | Nguồn chính |
|---|---|---|
| `setup` | Dự án mới / nhận repo: stack, lệnh, CONSTRAINTS.md, CI, bộ nhớ | addy constraint-driven, ci-cd, context-engineering |
| `spec` | Yêu cầu mơ hồ / tính năng mới | superpowers brainstorming, mattpocock grilling, addy spec |
| `plan` | Chia việc thành task nhỏ kiểm chứng được | superpowers writing-plans, addy planning |
| `implement` | Viết code: lát mỏng + TDD + thay đổi nhỏ nhất | superpowers TDD, addy incremental, ponytail, mattpocock tdd |
| `debug` | Bug, test fail/flaky, chậm | superpowers systematic-debugging, mattpocock diagnosing-bugs |
| `review` | Sau mỗi task, trước merge, nhận phản hồi | addy 5-axis, ponytail-review, superpowers review |
| `verify` | Trước mọi tuyên bố "xong" | superpowers verification, addy Definition of Done |
| `frontend` | UI hiện đại, a11y, responsive, chống "AI slop" + tra cứu UI/UX offline | anthropic frontend-design, taste-skill, addy, ui-ux-pro-max |
| `impeccable` | Đẳng cấp Design Director: chống AI slop, 4 surface modes, lệnh shape/critique/audit/polish/bolder/quieter/distill | pbakaus/impeccable |
| `backend` | API contract, validation, DB, idempotency, observability | addy api-design/security/perf |
| `architecture` | Bản đồ phụ thuộc, vòng import, deep modules, ADR | mattpocock codebase-design, graphify/codegraph |
| `ship` | Git, Conventional Commits, PR, release | addy git/shipping, superpowers finishing-branch |
| `session` | Bộ nhớ, quyết định, audit log, resume, handoff | superpowers ledger, addy restartable sessions, mattpocock handoff |
| `learn` | Feynman, Big-O, DSA, system design, phỏng vấn thử | bản deep-learning cũ |

## 6. Subagents

`architect` (thiết kế, chỉ đọc) · `code-reviewer` (review diff, chỉ đọc) · `security-auditor` (OWASP, chỉ đọc) · `test-engineer` (chỉ sửa file test) · `ui-designer` (audit/polish UI) · `debugger` (tìm nguyên nhân gốc).
Chỉ dùng khi cần context mới hoặc chạy song song — mỗi lần gọi tốn token.

## 7. Mang sang project khác

```powershell
powershell -ExecutionPolicy Bypass -File .agents/scripts/install.ps1 -Target D:\Code\MyApp
# Ghi đè AGENTS.md/CLAUDE.md/GEMINI.md đã có ở project đích:
powershell -ExecutionPolicy Bypass -File .agents/scripts/install.ps1 -Target D:\Code\MyApp -Force
```
- File gốc đã có ở project đích được giữ nguyên nếu không `-Force`; `.claude/settings.json` đã có không bao giờ bị sửa (script in đoạn hook để bạn gộp tay).
- Skill/command/agent **trùng tên** của bạn ở project đích không bị xóa: được chuyển vào `.claude/.kit-backup/<giờ>/` hoặc `.agents/.kit-backup/<giờ>/` trước khi chép bản của kit.
- Script từ chối cài vào chính thư mục kit (kể cả qua đường dẫn có `\`, `.`, thư mục con, junction/subst).
- Sau đó trong project đích: gõ `/new-project` (dự án mới) hoặc dùng skill `setup` (repo có sẵn).
- Gemini CLI: thêm `"context": { "fileName": ["AGENTS.md", "GEMINI.md"] }` vào `.gemini/settings.json`.

Sau khi sửa kit: `sync-claude.ps1` rồi `check-kit.ps1` (báo lỗi nếu bản trong `.claude/` lệch với `.agents/`).

## 8. Công cụ đi kèm

- Tra cứu UI/UX offline: `python .agents/skills/frontend/uiux/scripts/search.py "saas dashboard" --design-system --format markdown`
- Đồ thị phụ thuộc + vòng import: `python .agents/skills/architecture/scripts/deps.py src --mermaid deps.md`
- Tùy chọn: `codegraph` / `graphify` cho đồ thị mã nguồn sâu hơn; taste-skill đầy đủ cho landing page marketing.

## 9. Cập nhật kit từ `Agents/` (chỉ ở Tuhoc)

1. Bạn `git pull` các repo trong `Agents/` như thường lệ.
2. Gõ `/update-kit`: agent chạy `upstream.py status` (chỉ đọc, không pull) → đọc phần thay đổi liên quan đến skill (đã lọc ảnh, i18n, test; giới hạn ký tự) → lập bảng đề xuất **Adopt / New skill / Vendored update / Skip** kèm số token tăng-giảm → chờ bạn duyệt từng dòng ⛔ → áp dụng → `sync` + `check-kit` + review → `upstream.py mark` các repo đã xem.
3. Đẩy bản mới sang dự án: `install.ps1 -Target <dự án> -Force` (file bạn đã sửa ở dự án được sao lưu vào `.kit-backup/`).

```bash
python -B .agents/scripts/upstream.py status                    # repo nào đổi từ lần review trước
python -B .agents/scripts/upstream.py diff superpowers --path skills/brainstorming
python -B .agents/scripts/upstream.py mark superpowers          # hoặc --all
```
Mốc đã review lưu ở `.agents/upstream.lock`. `/update-kit` và `upstream.py` không được cài sang dự án khác.

## 10. Sửa / mở rộng kit

- Giữ `AGENTS.md` ngắn — mọi dòng tốn token ở mọi lượt (hiện ~3k token kể cả mô tả skill/workflow/agent).
- Skill mới: `.agents/skills/<kebab-name>/SKILL.md` (frontmatter `name` = tên thư mục + `description`: làm gì + khi nào). Workflow mới: `.agents/workflows/<tên>.md` (frontmatter `description`, tên không trùng skill).
- Chạy `/retro` sau mỗi đợt làm việc để biến lỗi lặp lại thành check tự động.
