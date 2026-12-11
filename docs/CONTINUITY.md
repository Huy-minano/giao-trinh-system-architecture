# Nhật ký nhất quán (Continuity Log)

Đọc file này trước khi viết mỗi đợt; cập nhật ngay sau khi viết xong.
Mục đích: các chương được viết ở nhiều phiên làm việc khác nhau vẫn khớp nhau về case study, thuật ngữ và ví dụ.

## 1. Trạng thái hiện tại của Enterprise AI Platform (EAP)

Phiên bản xuất phát (trước Chương 1.1):

- **Tổ chức:** công ty SaaS giả lập, đội kỹ thuật 6 người (2 frontend, 3 backend/full-stack, 1 DevOps kiêm SRE).
- **Khách hàng:** doanh nghiệp vừa và lớn (tenant). Mục tiêu năm đầu: 500 tenant, khoảng 50.000 người dùng.
- **Người dùng:** nhân viên tenant (hỏi đáp, tra cứu), admin tenant (tài liệu, quyền, gói dịch vụ), đội vận hành nền tảng.
- **13 khối chức năng:** User Management; Authentication & Authorization; Organization & Tenant Management; Knowledge Base;
  Document Management; AI Chatbot; RAG System; AI Agent; Tool Integration; Notification; Analytics; Admin Dashboard; Logging & Monitoring.
- **Ngăn xếp công nghệ giả định:** Vue 3 + TypeScript (SPA); Node.js + TypeScript (backend); PostgreSQL; sau này thêm Redis,
  object storage S3-compatible, message broker, vector index. Nhà cung cấp LLM bên ngoài qua API.
- **Ràng buộc chính:** dữ liệu giữa các tenant phải cách ly; chi phí LLM chiếm phần lớn chi phí biến đổi;
  một số tenant yêu cầu SSO và lưu dữ liệu trong khu vực địa lý nhất định.

Thay đổi theo chương (ghi khi biên soạn):

| Chương | Thay đổi / quyết định với EAP |
|---|---|
| 1.1 | Giới thiệu EAP v0.1: Vue SPA + 1 API Node.js + 1 PostgreSQL trên **cùng một máy chủ**; đăng nhập bằng session; file upload lưu trên ổ đĩa server; 1 nhà cung cấp LLM; dịch vụ email. SPOF: API, DB, LLM, ổ đĩa. Luồng upload **đồng bộ** (trích text → chia đoạn → embedding → lưu đoạn + vector vào PostgreSQL trong 1 request); PDF tới 50 MB / ~300 trang. Bài tập: phân tích rủi ro luồng này. Lộ trình v0.1 (Phần I) → v1.0 (Phần VIII). LLM nên đặt sau interface `LLMClient` (mục 7.1). |
| 1.2 | Kế hoạch v0.1: 10 tuần, Scrum Sprint 2 tuần + “Vòng 0” (spike PDF đa ngôn ngữ, spike độ trễ/chi phí LLM, walking skeleton lên staging); Vòng 1 tenant + đăng nhập + phân quyền; Vòng 2 upload; Vòng 3 hỏi đáp có trích dẫn; Vòng 4 gia cố + đo tải; dùng thử với **20 tenant**. MVP: tenant/người dùng, upload PDF/DOCX, hỏi đáp có trích dẫn, thích/không thích. Để sau: Agent, Tool Integration, Analytics nâng cao, **SSO**. Quyết định sớm: mô hình cách ly tenant, khu vực dữ liệu; trì hoãn: message broker; LLM sau interface. DoD mẫu có: test cách ly tenant, p95 < 300 ms (không tính LLM), log có correlation ID + tenant ID, không secret trong code, migration tương thích ngược, ADR. |
| 1.3 | Repo đơn (`web/` + `api/`), backend chia **theo tính năng** (`documents/ chat/ identity/ shared/ notifications/`), `.nvmrc`, `package-lock.json`, `migrations/`, `docs/adr/`. Cấu hình: `DATABASE_URL`, `LLM_API_KEY`, `SESSION_SECRET`, `FILE_STORAGE_PATH`, `MAX_UPLOAD_MB` (mặc định 50), kiểm tra trong `loadConfig()` lúc khởi động. **Session lưu trong PostgreSQL** (không dùng MemoryStore). Process API stateless; state: PostgreSQL (tenant, user, documents, chunks + vector, hội thoại, session), ổ đĩa (file gốc). Prompt hệ thống nằm trong code ở v0.1. Bảng `chunks` chứa text + vector. Bài tập: module Notification → bảng `email_outbox` trong PostgreSQL + bảng “ngày đã gửi digest” (unique tenant+ngày); dự định chạy **2 instance API trong quý tới**. |
| 1.4 | Quyết định: **Vue SPA phục vụ file tĩnh + REST API**, không SSR (sau đăng nhập, không cần SEO). Quy tắc ranh giới tin cậy (ADR): tenant/user chỉ lấy từ session; repository luôn lọc tenant; kiểm tra quyền theo từng đối tượng, trả 404 cho cả “không có” và “không có quyền”; body kiểm tra theo schema, danh sách trường được phép; quota đếm ở server. Lệch phiên bản: API chỉ thêm trường, giữ trường cũ ≥ 1 tuần; SPA bắt `vite:preloadError`; hosting giữ 2 phiên bản. Chat: streaming câu trả lời (SSE/streaming response, chi tiết 1.6). Trạng thái xử lý tài liệu khi chuyển async: short polling. Bài tập: thêm cổng trợ giúp công khai (SSG/SSR, tenant theo tên miền), app di động (token), bot Microsoft Teams. |
| 1.5 | Mạng v0.1: 1 máy chủ IP công khai `198.51.100.20`; **Nginx** nghe 0.0.0.0:443/:80 (TLS, file tĩnh SPA, `/api/` → app); Node.js nghe **127.0.0.1:3000**; PostgreSQL **127.0.0.1:5432**; firewall chặn mặc định, mở 443/80, 22 chỉ IP quản trị; chiều ra 443 (LLM), 587 (SMTP). Nginx: `client_max_body_size 55m`, `proxy_read_timeout 300s` (tạm, vì upload đồng bộ; ghi ADR). Express `trust proxy = loopback`. Bài tập (≈60 tenant): tách PostgreSQL sang **db-1 10.0.1.20**, app-1 10.0.1.10, mạng riêng `10.0.1.0/24`, RTT 0,4 ms; app-1 làm bastion; lộ ra N+1 trên trang danh sách tài liệu. |
| 1.6 | Tên miền **`app.eap.example`** (A → 198.51.100.20, TTL 300). TLS kết thúc ở Nginx, chứng chỉ ACME tự động (HTTP-01 qua port 80), gửi full chain; HSTS. Trình duyệt ↔ Nginx dùng HTTP/2; Nginx ↔ Node qua loopback HTTP/1.x. **SPA và API cùng origin → không cần CORS**; dev dùng proxy của Vite. Cookie session: `sid`, `Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800`. Cache: file có mã băm `public, max-age=31536000, immutable`; `index.html` `no-cache`; API dữ liệu người dùng `no-store`. **Streaming:** `POST /api/v1/conversations/{id}/messages` + `Accept: text/event-stream`; sự kiện `status`, `token`, `citation`, `done` (`messageId`, `usage`), `error` (`code`); heartbeat `: ping` mỗi 15 s; `X-Accel-Buffering: no`; tắt nén cho stream; client dùng `fetch` + ReadableStream (không EventSource); hủy truyền `AbortSignal` tới client LLM; lỗi kiểm tra (401/403/404/422/429) trả trước khi stream; `Accept: application/json` → 201 tin nhắn hoàn chỉnh (cho bot Teams). Mất kết nối giữa chừng → người dùng hỏi lại (v0.1). Chỉ số: thời gian tới token đầu tiên p95 đo ở client. |
| 1.7 | **API v1** `/api/v1` (v0.1 chạy song song tới khi app di động cũ hết người dùng): bậc 2 Richardson; tài nguyên `knowledge-bases` (`kb_`), `documents` (`d_`), `reindex-jobs` (`job_`, 202), `conversations` (`c_`), `messages` (`m_`), `feedback` (PUT, một đánh giá/người/tin nhắn); ID ngẫu nhiên có tiền tố; lồng 1 cấp khi tạo/liệt kê, đường ngắn cho phần tử; tenant không trong URL; JSON `camelCase`, thời gian RFC 3339 UTC, tập hợp trả `{data, nextCursor, links.next}`; lỗi RFC 9457 + `requestId` + `errors[{pointer, code, message}]`; quy ước 400 (không đọc được) vs 422 (vi phạm quy tắc); 404 cho tài nguyên ngoài phạm vi; cursor keyset `(created_at, id)`, `limit` mặc định 20 tối đa 100; ETag + `If-Match` bắt buộc khi PATCH knowledge base/tài liệu (412/428); `Idempotency-Key` cho gửi tin nhắn (409 đang xử lý, 422 khác body, khóa theo user); enum `status` tài liệu `uploaded/processing/ready/failed` ghi rõ “có thể thêm giá trị”; client phải là tolerant reader; phiên bản trong URL; OpenAPI **spec-first**, sinh type TS cho SPA, CI chặn thay đổi phá vỡ; `Deprecation`/`Sunset` khi bỏ trường. Câu chuyện mở đầu: API v0.1 `POST /api/getDocuments` (5.000 tài liệu), `deleteDoc`, đổi `docName` → `title` làm vỡ app di động. Có **app di động cho nhân viên hiện trường** (đội thứ hai). Bài tập: API v1 cho users / invitations / audit-events (`last-admin`, lời mời `pending` duy nhất theo email). |
| 1.8 | Backend v1: **Express 5** (tự chuyển lỗi async), TypeScript, **node-postgres**, **zod**, **express-session** + `PgSessionStore` (cookie `sid`, HttpOnly, Secure, SameSite=Lax, 8 giờ). Thứ tự middleware: `trust proxy=loopback` → requestContext (requestId) → accessLog → `express.json({limit:"100kb"})` → session → authRouter → `/api/v1` + requireAuth → notFound → errorHandler. Ba lớp **Controller / Service / Repository** (chỉ repository import `pg`); `toDocumentDto`. Pool: `max: 10`, `idleTimeoutMillis: 30_000`, `connectionTimeoutMillis: 5_000`; ngân sách kết nối 2×10 + 5 + 10 = 35 ≤ `max_connections` 100; **không giữ kết nối qua lời gọi LLM**; helper `withTransaction`. Đăng nhập: Argon2id, thông báo chung + `DUMMY_ARGON2_HASH`, `regenerate`/`destroy`, rate limit. `AppError` + `errorHandler` (problem+json, ẩn chi tiết 5xx, `headersSent`). multer **diskStorage**; `DocumentService.upload` 3 pha (kiểm tra → việc chậm ngoài DB → transaction ngắn). Nợ kỹ thuật ghi nhận: file mồ côi, race quota. Token kiosk băm SHA-256. Bài tập: `ChatService.ask(): AsyncIterable<AskEvent>` |
| 1.9 | Máy chủ v0.1: **2 vCPU / 4 GB RAM**, chạy bằng **systemd** (unit `eap-api`, `User=eap`). Sự cố OOM: upload giữ trong Buffer (memoryStorage), RSS idle ~190 MB → đỉnh ~690 MB/upload (minh họa), OOM killer chọn node. Sửa: diskStorage; **semaphore 2** việc xử lý tài liệu + hàng đợi trong bộ nhớ **10**, đầy thì **503**; `MemoryMax=1536M`, `--max-old-space-size=1024`, `LimitNOFILE=65536`, `Restart=on-failure`; dọn thư mục tạm `/var/lib/eap/tmp` khi khởi động. Ngân sách RAM: OS+Nginx ~0,3–0,4 / PostgreSQL ~1,3–1,4 / API 1,5 / dự phòng. **Graceful shutdown**: SIGTERM → `shuttingDown` (/health 503) → `server.close` + `closeIdleConnections` → SSE gửi `server_restarting` trước 20 s → `pool.end` → exit 0; hạn chót ứng dụng 25 s, `TimeoutStopSec=30` (bài tập: 40 s / 45 s). Một instance → chưa zero-downtime. ADR: “mọi thao tác có chi phí tỉ lệ kích thước đầu vào phải có giới hạn đồng thời và giới hạn kích thước” |
| 1.10 | Đo event loop: `api/src/observability/runtime-metrics.ts` (`monitorEventLoopDelay` + ELU). Sự cố PDF chặn event loop 7,4 s → tách sang **Piscina** pool (`maxThreads: 1`, `maxQueue: 4`, `resourceLimits.maxOldGenerationSizeMb 512`; `pdf-worker.ts`, `extractor.ts`) → độ trễ vòng lặp ~30 ms. Lớp **`Semaphore`** dùng chung (`api/src/shared/semaphore.ts`, `acquire()` trả hàm release, vượt `maxQueue` → `AppError("busy", 503)`); single-flight cache token. Race quota: bảng **`tenant_usage`**, `tryIncrementDocuments` = UPDATE có điều kiện `WHERE documents_used < $2` trong transaction pha (3). Job xuất hội thoại `exportMessages`: cursor pg-query-stream lô 500 + gzip qua `pipeline`. Bài tập: digest qua `email_outbox` với `dedup_key` UNIQUE `digest:ngày:userId`, lô 500/transaction, `Semaphore(10, 1000)` mỗi instance (2 instance). |
| 1.11 | **Container hóa**: `deploy/compose.yaml` 3 service — `web` (Nginx, publish 80/443, volume `certs`, `resolver 127.0.0.11` + biến trong `proxy_pass`), `api` (image `node:24-bookworm-slim` multi-stage, `USER node`, `CMD` exec, HEALTHCHECK `dist/healthcheck.js`; `env_file /etc/eap/api.env`, `HOST=0.0.0.0`, **`TRUST_PROXY=1`** (ADR), volume `eap-files`, `init: true`, `stop_grace_period 30s`, `mem_limit 1536m`, `nofile 65536`), `postgres` (`postgres:17-bookworm`, `POSTGRES_PASSWORD_FILE` secret, volume `pg-data`, healthcheck `pg_isready`, grace 60 s, **không publish port**). Tag image = git SHA ngắn, registry; `${EAP_VERSION:?…}`; deploy: pull → `run --rm api node dist/migrate.js` → `up -d` → kiểm tra /health; rollback = tag trước (dữ liệu cần expand/contract). Log json-file `max-size 50m`, `max-file 5`. Container chạy UTC, lịch theo múi giờ tenant trong code. Vẫn 1 máy, 1 instance → deploy gián đoạn vài giây; build/deploy còn chạy tay. Bài tập: service `mailer` riêng (mem 256m, grace 30 s, không publish port). |
| 1.12 | **Môi trường**: máy dev (`deploy/compose.dev.yaml`: build target `build`, bind mount `src`, HTTPS bằng chứng chỉ tự ký, `postgres:17-bookworm`, Mailpit, `TRUST_PROXY=1`), CI (seed, LLM giả lập), staging (1 máy như production, dữ liệu **tổng hợp** 40 tenant, project LLM riêng hạn mức **200 USD/tháng**, cùng model, email chỉ tới tên miền công ty), production (2 người có quyền ghi, mọi người đọc log). Sự cố “staging dùng nhầm key production” (429, hóa đơn ×3, minh họa) + phát hiện staging chứa bản sao DB production → xóa, báo pháp lý. Cấu hình: `APP_ENV` (local/ci/staging/production, chỉ gắn nhãn), `NODE_ENV=production` mọi môi trường đã deploy, `EMAIL_ALLOWED_DOMAINS`; script `deploy/new-env.sh` sinh secret mới; **hàng rào môi trường** `ALTER DATABASE eap SET eap.environment` + `assertDatabaseMatchesEnvironment` (API, migration, seed). **Feature flag**: bảng `feature_flags` (key, kind release/experiment/ops/permission, enabled, owner, remove_by) + `feature_flag_overrides` (theo tenant), lớp `FeatureFlags` cache 30 s, đánh giá một lần mỗi request, mặc định tắt. Promotion: build → staging (migration, smoke, bộ câu hỏi đánh giá) → người duyệt → production cùng digest → sổ deploy. Bài tập: tóm tắt tài liệu tự động (`documents.summary`, cờ `documents.auto-summary` + `documents.summary-generation`, `tenants.ai_summary_allowed`, ~120.000 tài liệu, ~1.200 USD backfill). |

## 2. Thuật ngữ đã định nghĩa

| Thuật ngữ (EN) | Tiếng Việt | Định nghĩa lần đầu ở |
|---|---|---|
| Software Engineering | Kỹ thuật phần mềm | 1.1 |
| Trade-off | Sự đánh đổi | 1.1 |
| Essential Complexity | Độ phức tạp cốt lõi | 1.1 |
| Accidental Complexity | Độ phức tạp ngẫu nhiên | 1.1 |
| System Thinking | Tư duy hệ thống | 1.1 |
| State | Trạng thái | 1.1 |
| Feedback Loop | Vòng phản hồi | 1.1 |
| Emergent Property | Thuộc tính nổi lên | 1.1 |
| Dependency | Sự phụ thuộc | 1.1 |
| Bottleneck | Điểm nghẽn | 1.1 |
| Single Point of Failure | Điểm lỗi đơn lẻ | 1.1 |
| Cascading Failure | Lỗi dây chuyền | 1.1 |
| Software Development Lifecycle (SDLC) | Vòng đời phát triển phần mềm | 1.2 |
| Waterfall | Mô hình thác nước | 1.2 |
| Iterative and Incremental Development | Phát triển lặp và tăng dần | 1.2 |
| Spike | Thử nghiệm kỹ thuật có giới hạn thời gian | 1.2 |
| Walking Skeleton | Bộ xương chạy được | 1.2 |
| Verification and Validation | Kiểm chứng và thẩm định | 1.2 |
| DevOps | DevOps | 1.2 |
| Definition of Done | Định nghĩa hoàn thành | 1.2 |
| Business Logic | Logic nghiệp vụ | 1.3 |
| Layer vs Tier | Tầng logic và tầng vật lý | 1.3 |
| Module | Mô-đun | 1.3 |
| Information Hiding | Che giấu thông tin | 1.3 |
| Inversion of Control | Đảo ngược quyền điều khiển | 1.3 |
| Configuration | Cấu hình | 1.3 |
| Secret | Thông tin bí mật | 1.3 |
| Transitive Dependency | Dependency bắc cầu | 1.3 |
| Semantic Versioning | Đánh phiên bản ngữ nghĩa | 1.3 |
| Lockfile | File khóa phiên bản | 1.3 |
| Build Artifact | Sản phẩm build | 1.3 |
| Runtime | Môi trường thực thi | 1.3 |
| Stateless vs Stateful | Không giữ trạng thái và giữ trạng thái | 1.3 |
| Client-Server Architecture | Kiến trúc khách–chủ | 1.4 |
| Request–Response | Yêu cầu–phản hồi | 1.4 |
| Thin Client vs Thick Client | Client mỏng và client dày | 1.4 |
| Peer-to-Peer | Ngang hàng | 1.4 |
| Trust Boundary | Ranh giới tin cậy | 1.4 |
| Protocol | Giao thức | 1.5 |
| Encapsulation | Đóng gói | 1.5 |
| IP Address | Địa chỉ IP | 1.5 |
| CIDR | Ký hiệu dải địa chỉ | 1.5 |
| NAT | Chuyển đổi địa chỉ mạng | 1.5 |
| Port | Cổng | 1.5 |
| Socket | Socket | 1.5 |
| TCP | Giao thức điều khiển truyền tải | 1.5 |
| UDP | Giao thức gói dữ liệu người dùng | 1.5 |
| Latency vs Bandwidth vs Throughput | Độ trễ, băng thông và thông lượng | 1.5 |
| Firewall | Tường lửa | 1.5 |
| Reverse Proxy | Proxy ngược | 1.5 |
| Time To First Byte (TTFB) | Thời gian tới byte đầu tiên | 1.6 |
| DNS | Hệ thống tên miền | 1.6 |
| TTL | Thời gian sống của bản ghi | 1.6 |
| Three-way Handshake | Bắt tay ba bước | 1.6 |
| Congestion Control | Điều khiển tắc nghẽn | 1.6 |
| TLS | Bảo mật tầng giao vận | 1.6 |
| Certificate Authority (CA) | Tổ chức cấp chứng chỉ | 1.6 |
| Safe and Idempotent Methods | Method an toàn và idempotent | 1.6 |
| Cookie | Cookie | 1.6 |
| Same-Origin Policy and CORS | Chính sách cùng nguồn gốc và CORS | 1.6 |
| HTTP Caching | Cache của HTTP | 1.6 |
| Server-Sent Events (SSE) | Sự kiện do server gửi | 1.6 |
| REST | Truyền tải trạng thái biểu diễn | 1.7 |
| Resource and Representation | Tài nguyên và biểu diễn | 1.7 |
| Problem Details (RFC 9457) | Chi tiết lỗi theo chuẩn | 1.7 |
| Cursor Pagination (Keyset) | Phân trang bằng con trỏ | 1.7 |
| Idempotency | Tính lũy đẳng | 1.7 |
| Backward Compatibility | Tương thích ngược | 1.7 |
| Expand and Contract | Mở rộng rồi thu hẹp | 1.7 |
| OpenAPI Specification | Đặc tả OpenAPI | 1.7 |
| GraphQL | GraphQL | 1.7 |
| gRPC | gRPC | 1.7 |
| Request Lifecycle | Vòng đời request | 1.8 |
| Middleware | Phần mềm trung gian (trong pipeline request) | 1.8 |
| Service Layer | Lớp dịch vụ (use case) | 1.8 |
| Repository | Kho dữ liệu (lớp truy cập dữ liệu) | 1.8 |
| DTO (Data Transfer Object) | Đối tượng truyền dữ liệu | 1.8 |
| Connection Pool | Bể kết nối | 1.8 |
| Authentication vs Authorization | Xác thực và phân quyền | 1.8 |
| Operational Error vs Programmer Error | Lỗi vận hành và lỗi lập trình | 1.8 |
| Structured Logging | Log có cấu trúc | 1.8 |
| Kernel Space vs User Space | Không gian kernel và không gian người dùng | 1.9 |
| System Call | Lời gọi hệ thống | 1.9 |
| Process vs Thread | Tiến trình và luồng | 1.9 |
| Virtual Memory | Bộ nhớ ảo | 1.9 |
| Context Switch | Chuyển ngữ cảnh | 1.9 |
| File Descriptor | Bộ mô tả file | 1.9 |
| I/O Multiplexing (epoll) | Ghép kênh I/O | 1.9 |
| Signal | Tín hiệu | 1.9 |
| OOM Killer | Cơ chế dừng process khi hết bộ nhớ | 1.9 |
| Graceful Shutdown | Tắt có trật tự | 1.9 |
| Stack vs Heap | Ngăn xếp và vùng nhớ động | 1.10 |
| Garbage Collection | Thu gom rác | 1.10 |
| Memory Leak | Rò rỉ bộ nhớ | 1.10 |
| Concurrency vs Parallelism | Tính đồng thời và tính song song | 1.10 |
| Event Loop | Vòng lặp sự kiện | 1.10 |
| Race Condition | Tình trạng tranh chấp | 1.10 |
| Critical Section | Đoạn găng | 1.10 |
| Mutex and Semaphore | Khóa loại trừ và đèn hiệu | 1.10 |
| Deadlock | Bế tắc | 1.10 |
| Backpressure | Áp lực ngược | 1.10 |
| Worker Threads | Luồng worker | 1.10 |
| Principle of Least Privilege | Nguyên tắc đặc quyền tối thiểu | 1.11 |
| Configuration Drift | Trôi lệch cấu hình | 1.11 |
| Container | Container (giữ nguyên) | 1.11 |
| Namespace | Không gian tên | 1.11 |
| Container Image | Image của container | 1.11 |
| Volume | Volume (giữ nguyên) | 1.11 |
| Multi-stage Build | Build nhiều giai đoạn | 1.11 |
| Immutable Artifact | Artifact bất biến | 1.11 |
| Deployment Environment | Môi trường triển khai | 1.12 |
| Environment Parity | Tương đồng giữa các môi trường | 1.12 |
| Seed Data | Dữ liệu khởi tạo | 1.12 |
| Data Anonymization | Ẩn danh hóa dữ liệu | 1.12 |
| Pseudonymization | Bí danh hóa dữ liệu | 1.12 |
| Feature Flag | Cờ tính năng | 1.12 |
| Release Promotion | Thăng cấp bản phát hành | 1.12 |
| Break-glass Access | Truy cập khẩn cấp | 1.12 |

Khái niệm đã giải thích nhưng không có hộp thuật ngữ: Hyrum's Law, Brooks's law (1.1); Little's Law, test pyramid, MVP, shift left, BDUF / emergent / risk-driven (1.2); package, library vs framework, 12-factor III/V/VI (1.3); MPA/SPA/SSR/SSG, version skew, 8 ngộ nhận về điện toán phân tán, two/three/N-tier, polling/long polling/SSE/WebSocket/webhook, BOLA, mass assignment (1.4); OSI vs TCP/IP, loopback, 0.0.0.0, ephemeral port, head-of-line blocking, RTT, forward proxy, X-Forwarded-For (1.5); recursive/authoritative resolver, bản ghi A/AAAA/CNAME/MX/TXT/NS, flow control, HTTP keep-alive vs TCP keepalive, slow start, chuỗi chứng chỉ, trust store, SNI, 0-RTT, ACME, HSTS, chunked transfer, HTTP/2 multiplexing, QUIC, preflight, `no-cache` vs `no-store`, ETag/304, `proxy_buffering`, `X-Accel-Buffering` (1.6); Richardson Maturity Model, HATEOAS, PUT vs PATCH, JSON Merge Patch/JSON Patch, lost update + ETag/If-Match, offset vs keyset, tolerant reader, Hyrum's Law (nhắc lại), `Deprecation`/`Sunset`, spec-first vs code-first, over/under-fetching, DataLoader (1.7). Lưu ý: 5.14 không định nghĩa lại hộp thuật ngữ “Idempotency”, chỉ đi sâu. 1.8: Express 5 vs 4 (lỗi async), parameterized query / SQL injection, Argon2id vs SHA-256, user enumeration, session fixation, MemoryStore, mass assignment qua `.strict()`, pool starvation, “parse, don't validate”, problem+json. 1.9: VSZ/RSS/heapUsed/external, overcommit, page cache, scheduler CFS → EEVDF, load average, CPU-bound vs I/O-bound, thread pool libuv (`UV_THREADPOOL_SIZE` mặc định 4), mã thoát 128+n, V8 OOM vs kernel OOM, rlimit, cgroups, CLOSE-WAIT, ghi file nguyên tử (write rồi rename). 1.10: generational GC (scavenge/mark-compact), heap snapshot, Little's law (nhắc lại), Amdahl, green thread / goroutine / virtual thread (pinning), GIL, microtask vs macrotask, `process.nextTick`, run-to-completion, ELU, điều kiện Coffman, floating promise, `Promise.allSettled`, `AbortSignal.timeout`, `highWaterMark`, single-flight, ReDoS. 1.11: FHS, systemd unit, máy ảo vs container, cgroups (nhắc lại), copy-on-write, registry, tag vs digest, PID 1 / tini, `.dockerignore`, BuildKit secret mount, Docker Compose, healthcheck + `depends_on: condition`, port publish đi vòng ufw, snowflake server, blue/green (nhắc tên, chi tiết 4.7), expand/contract (nhắc tên, chi tiết 2.13), immutable OS image A/B. 1.12: preview/ephemeral environment, UAT, 12-factor III/IV/V/X (ba khoảng cách), Compose nhiều file / `compose.override.yaml` / `docker compose config`, `NODE_ENV` antipattern, dữ liệu tham chiếu vs seed, dữ liệu tổng hợp, tái định danh (Sweeney, Netflix Prize), mail sink, khóa `sk_test_`/`sk_live_`, RFC 2606 `.test`, 4 loại cờ (Hodgson), nợ cờ, kill switch, OpenFeature (nhắc tên), digest vs tag khi promotion, làn sửa gấp, blameless postmortem (nhắc), JIT access.

## 3. Ví dụ đã dùng (tránh lặp)

| Chương | Ví dụ |
|---|---|
| 1.1 | Chatbot như hệ IPO; chẩn đoán “chatbot trả lời theo chính sách cũ” qua 4 cấp; E-commerce flash sale (điểm nghẽn, lỗi dây chuyền); Floor Map kiosk (ranh giới hệ thống, tìm đường); bài tập luồng upload đồng bộ; phép nhân availability 0,999 × 0,995 × 0,99 ≈ 98,4%; DB 400 req/s |
| 1.2 | Đội A (spec 3 tháng, phát hiện muộn PDF scan + LLM 8 s) vs Đội B (walking skeleton nhưng quên cách ly tenant); kế hoạch EAP v0.1; E-commerce thanh toán PCI DSS → quy trình lai, cô lập thành phần; hai vòng phản hồi cho AI (test nhanh + bộ 100 câu hỏi mẫu); bài tập Floor Map kiosk 40 máy, TTTM 6 tầng, 4 ngôn ngữ, phần cứng cố định 5 tháng, Wi-Fi có trước 3 tuần |
| 1.3 | Ngày đầu tiên của dev mới (Node version, thiếu DATABASE_URL, .env gửi qua chat có key production, chưa migrate, thiếu thư mục upload); giải phẫu EAP v0.1 + bảng cấu hình; giỏ hàng E-commerce đặt ở đâu; Floor Map dữ liệu cửa hàng hardcode trong TS → phân loại code/dữ liệu/cấu hình theo kiosk; left-pad 2016, event-stream 2018; express-session MemoryStore; bài tập `notify.ts` 1.200 dòng |
| 1.4 | Tester đổi `tenantId=12` → 13 đọc được tenant khác (mở đầu); mass assignment trường `role` (hệ thống xác thực); E-commerce theo dõi đơn hàng 100.000 người, polling 2 s = 50.000 req/s; kiosk ở nơi công cộng là client không tin cậy; bài tập 3 kênh mới (cổng công khai, di động, Teams) |
| 1.5 | Upload 12 MB → 413 (Nginx 1 MB mặc định), 40 MB → 504 sau 60 s (mở đầu); mạng EAP v0.1 + cấu hình Nginx; E-commerce checkout Singapore → Mỹ RTT 200 ms; kiosk trong mạng TTTM `10.20.0.0/24` chỉ ra 443; Hà Nội–Tokyo ~3.700 km, RTT tối thiểu ~37 ms; bài tập tách DB (ECONNREFUSED / ETIMEDOUT / N+1 101 truy vấn × 0,35 ms) |
| 1.6 | Ba người dùng streaming (bình thường / proxy ngân hàng gom / `index.html` cũ) (mở đầu); truy vết request chat bằng curl `-w` (dns 12 / tcp 53 / tls 95 / ttfb 140 ms, minh họa) + `-v -N` + DevTools Timing; E-commerce đổi IP `203.0.113.5` → `198.51.100.40`, TTL 86.400 → 300; CORS phản chiếu origin với credentials (company-a/company-b); kiosk đồng hồ sai sau mất điện (6/40) + DST Root CA X3 hết hạn 9/2021; bài tập 4 báo cáo streaming trên staging; câu hỏi: Java thiếu chứng chỉ trung gian, load balancer idle 60 s vs LLM im lặng 70 s, đề xuất WebSocket |
| 1.7 | API v0.1 lộn xộn + đội di động (mở đầu); thiết kế API KB & Conversation (case, luồng ETag v7 → v8 → 412); E-commerce thêm enum `partially_refunded` làm vỡ đối tác kế toán/vận chuyển + báo cáo; kiosk đồng bộ `GET /floors/{id}/map` ETag/304 + `GET /stores/changes?cursor=` (op upsert/delete, cursor theo số thứ tự, `cursor-expired`, 34 GB/ngày → vài MB); câu hỏi: cuộn hội thoại bị trùng (offset), đổi `createdAt` sang RFC 3339, đề xuất GraphQL; bài tập users/invitations/audit (lộ `passwordHash`, `tenantId` trong body) |
| 1.8 | Request upload đi qua toàn bộ backend (mở đầu); case EAP: session + login + upload 3 pha + controller/service/repository, nợ kỹ thuật file mồ côi / race quota; E-commerce transaction giữ kết nối khi gọi cổng thanh toán → cạn pool → tách kiểu Saga; hệ thống xác thực lộ user enumeration qua thông báo và thời gian; kiosk Floor Map xác thực bằng device token băm SHA-256; bài tập refactor handler chat “tất cả trong một” |
| 1.9 | API chết lúc 09:12, journalctl `status=9/KILL` + dmesg OOM (mở đầu, minh họa); case OOM do upload trong Buffer (bảng memoryUsage minh họa); E-commerce deploy gửi SIGTERM làm mất đơn hàng; dịch vụ xác thực Python cạn fd (EMFILE, CLOSE-WAIT); kiosk dùng I/O đồng bộ trên UI thread + ghi file cấu hình nguyên tử; bài tập 3 log (A) OOM, (B) stop-sigterm timeout, (C) EMFILE |
| 1.10 | PDF lớn chặn event loop 7,4 s làm treo mọi luồng chat (mở đầu + case Piscina); race quota upload (2 request cùng vượt hạn mức) → UPDATE có điều kiện; E-commerce gửi lại 20.000 email xác nhận với p-limit(20) theo Little's law (100/s × 0,2 s); dịch vụ xác thực Java cạn thread Tomcat 200 → virtual threads + pinning; kiosk rò listener → AbortController trong `MapView`; câu hỏi thứ tự in trong callback I/O; bài tập digest 2 instance gửi trùng |
| 1.11 | Máy chủ vùng thứ hai mất 2 ngày theo wiki 43 bước, 3 trôi lệch (múi giờ, `LimitNOFILE`, `npm install`) (mở đầu); case container hóa EAP với 4 sự cố (502 do nghe 127.0.0.1, mất cookie do trust proxy, mất file do thiếu volume, Nginx giữ IP cũ); E-commerce image 1,4 GB + lộ khóa thanh toán trong layer; dịch vụ xác thực EACCES trên bind mount + PostgreSQL `5432:5432` đi vòng ufw; kiosk dùng immutable OS image A/B thay vì container; câu hỏi 502 hai phút sau deploy, `docker stop` 10 s mã 137, đề xuất `latest` + tự cập nhật; bài tập review Dockerfile/Compose của `mailer` |
| 1.12 | Test tải staging dùng key LLM production → 429 cho tenant thật lúc 8:10, hóa đơn ×3, staging chứa bản sao DB production (mở đầu + case, minh họa); Knight Capital 1/8/2012 (cờ dùng lại, Power Peg, 1/8 máy chủ, >460 triệu USD, ~45 phút); GitLab 31/1/2017 (xóa dữ liệu db1 thay vì db2, ~300 GB, snapshot 6 giờ); E-commerce staging gửi email nhắc đánh giá cho khách thật; xác thực phát hành passkey bằng release + ops flag, frontend/backend lệch cờ, 47 cờ / 19 quá hạn; kiosk: phòng lab 2 máy + vòng triển khai 1 kiosk → 1 tầng → toàn bộ, nội dung thăng cấp riêng; câu hỏi migration 3 s staging / 14 phút production, xin quyền đọc DB để debug, đề xuất bỏ staging; bài tập tóm tắt tài liệu |
| A1 | Bài kiểm tra Phần I: truy vết câu hỏi chat sau 2 giờ rời tab + curl qua proxy TLS của công ty khách hàng (tcp 148 ms, TLS 2 RTT, ttfb 1,85 s); sự cố A Nginx thiếu `resolver` ở máy khu vực 2 (`113: No route to host`, IP 172.18.0.5 vs .7); sự cố B export hội thoại `res.json` 300.000 dòng chặn event loop (p99 6,84 s, ELU 0,97); sự cố C race hạn mức 1.003/1.000; backend Floor Map của nhà cung cấp cũ (3,2 MB/10 s ≈ 102 Mbit/s, ≈1,1 TB/ngày, 5432 mở, key dùng chung, regex từ input); thiết kế dịch vụ OCR (máy `ocr-1` 10.0.1.30, bảng `ocr_jobs` + `ocr_pages`, lease + `lease_token`, API nội bộ port 3001 publish trên 10.0.1.10, 3.600 trang/giờ, công bằng theo tenant, cờ `documents.ocr` + `documents.ocr-enabled`); phản biện 8 đề xuất của trợ lý AI (microservices + K8s, Kafka, GraphQL nhanh hơn, SSE không hỗ trợ HTTP/2, session trong bộ nhớ + sticky, bỏ staging, `latest`, viết lại bằng Go) + ADR-014 |

## 4. Liên kết “sẽ học ở chương X” cần kiểm tra ở Giai đoạn 3

| Từ chương | Hứa hẹn | Chương đích |
|---|---|---|
| 1.1 | Đánh đổi availability/consistency | 5.5 |
| 1.1 | Đọc từ bản sao chưa đồng bộ | 5.6 |
| 1.1 | Thiết kế xử lý tài liệu (bất đồng bộ, hàng đợi) | 4.13–4.x |
| 1.1 | Các chương khác được tham chiếu: 1.10, 2.9, 2.10, 3.4, 3.6, 3.7, 3.10, 3.12, 4.4, 4.17, 4.19, 4.20, 5.7, 5.15, 6.4, 6.6, 6.13, 7.5, 7.6, 7.20 | — |
| 1.2 | Architectural driver | 3.3 |
| 1.2 | Conway's Law và quyền quyết định kiến trúc khi nhiều team | 3.1 |
| 1.2 | Little's Law khi ước lượng tải | 4.4 |
| 1.2 | p95 và ngân sách độ trễ | 4.3 |
| 1.2 | Pipeline, chiến lược deploy, feature flag, DORA | 6.15 |
| 1.2 | One-way/two-way door, last responsible moment | 7.1 |
| 1.2 | ADR | 7.15 |
| 1.2 | Nợ kỹ thuật | 6.20 |
| 1.2 | Migration tương thích ngược | 2.13 |
| 1.2 | Staging giống production | 1.12 |
| 1.2 | Đánh giá chất lượng câu trả lời AI | 8.18 |
| 1.3 | Tier chi tiết | 1.4 |
| 1.3 | Layered Architecture đầy đủ | 3.9 |
| 1.3 | Modular Monolith (ranh giới tính năng) | 3.10 |
| 1.3 | Clean / Hexagonal (logic độc lập framework) | 3.11, 3.12 |
| 1.3 | Runtime, bộ nhớ, concurrency | 1.10 |
| 1.3 | Container image | 1.11 |
| 1.3 | Quản lý secret | 6.8 |
| 1.3 | Stateless service và scale | 4.5, 4.6 |
| 1.3 | Mức nhất quán dữ liệu (bản sao) | 2.10 |
| 1.3 | Cắt/tóm tắt lịch sử hội thoại; chi phí token | 8.5, 8.22 |
| 1.3 | `FOR UPDATE SKIP LOCKED`, outbox | Phần II, Phần V |
| 1.3 | Object storage thay ổ đĩa server | Phần II/IV (chưa chốt chương) |
| 1.4 | Retry, timeout, idempotency (không có phản hồi) | 5.14, 5.15 |
| 1.4 | Thiết kế và tiến hóa API, phiên bản | 1.7 |
| 1.4 | Connection pool | 1.8 |
| 1.4 | Streaming câu trả lời (SSE) | 1.6 |
| 1.4 | Async 202 + so sánh cơ chế cập nhật | 4.13, 4.14 |
| 1.4 | Cache, hàng đợi, load balancer trong N-tier | 4.8, 4.12, 4.7 |
| 1.4 | Prompt injection, output LLM không tin cậy | 8.19 |
| 1.4 | Token di động | 6.9 |
| 1.5 | DNS, TCP handshake, TLS, HTTP chi tiết, chứng chỉ, proxy_buffering cho stream | 1.6 |
| 1.5 | L4 vs L7 load balancer | 4.7 |
| 1.5 | VPC, subnet cloud, security group, bastion/VPN | 6.16 |
| 1.5 | Container networking (localhost trong container) | 1.11 |
| 1.5 | Timeout trong hệ phân tán | 5.15 |
| 1.5 | Truy vấn JOIN / tối ưu N+1 | 2.5, 2.7 |
| 1.6 | Percentile p95 thời gian tới token đầu tiên | 4.3 |
| 1.6 | Mã hóa mạng nội bộ | 6.8 |
| 1.6 | Session cookie vs token, chống CSRF | 6.9 |
| 1.6 | Cache dữ liệu riêng nhầm trên CDN | 4.16 |
| 1.6 | Giữ nhiều kết nối rảnh rẻ với event loop | 1.10 |
| 1.6 | Connection pool | 1.8 |
| 1.6 | WebSocket cô lập cho tính năng hai chiều | 4.14 |
| 1.6 | Chi phí token bị hủy | 8.22 |
| 1.7 | Idempotency nhất quán khi ghi khóa + thay đổi | 2.8, 5.14 |
| 1.7 | Optimistic concurrency và khóa DB | 2.9 |
| 1.7 | Index cho keyset pagination | 2.7 |
| 1.7 | Unique constraint (lời mời pending) | 2.6 |
| 1.7 | Expand/contract cho schema | 2.13 |
| 1.7 | Audit log bất biến, lưu trữ lâu | 2.15 |
| 1.7 | Async 202 + job | 4.13, 4.14 |
| 1.7 | BFF / API Gateway | 4.11 |
| 1.7 | gRPC nội bộ, schema evolution | 5.2 |
| 1.7 | Đồng hồ không đồng bộ (cursor theo số thứ tự) | 5.4 |
| 1.7 | Contract test | 5.20 |
| 1.7 | Log + requestId, distributed tracing | 6.11, 6.13 |
| 1.7 | DTO, cài đặt endpoint | 1.8 |
| 1.8 | Race condition (quota, kiểm tra trùng) | 1.10, 2.9 |
| 1.8 | Truy vấn chậm giữ kết nối lâu | 2.7 |
| 1.8 | Transaction | 2.8 |
| 1.8 | Kiểm tra quy tắc import tự động | 3.8 |
| 1.8 | Layered, Clean, Hexagonal, domain model | 3.9, 3.11, 3.12, 3.13 |
| 1.8 | Pool nhiều instance, connection pooler | 4.9 |
| 1.8 | Job dọn file mồ côi / trạng thái processing | 4.13 |
| 1.8 | Thất bại nhanh, timeout | 5.15 |
| 1.8 | Nhất quán qua lời gọi ngoài, Saga | 5.17, 5.18 |
| 1.8 | Kênh rò rỉ thông tin (timing) | 6.8 |
| 1.8 | JWT, OAuth 2.0, OIDC | 6.9 |
| 1.8 | Rate limit đăng nhập | 6.10 |
| 1.8 | Thu thập và lưu log | 6.11 |
| 1.8 | Lưu nội dung câu hỏi/trả lời có kiểm soát | 8.21 |
| 1.9 | Pha event loop, GC, worker threads, race condition, chặn event loop | 1.10 |
| 1.9 | Namespaces, cgroups, container; quản lý file unit như code | 1.11, 1.12 |
| 1.9 | Health check, rolling deploy nhiều instance | 4.7 |
| 1.9 | Hàng đợi bền vững, worker riêng cho xử lý tài liệu | 4.13 |
| 1.9 | ADR giới hạn tài nguyên theo kích thước đầu vào | 7.15 |
| 1.10 | Isolation level, vì sao UPDATE có điều kiện đúng | 2.9 |
| 1.10 | Hàng đợi bền vững trên đĩa | 4.12 |
| 1.10 | Hàng đợi bền vững, worker riêng (xử lý tài liệu, export) | 4.13 |
| 1.10 | “Đúng một lần” qua hệ thống ngoài | 5.14 |
| 1.10 | Timeout mọi lời gọi ra ngoài, circuit breaker | 5.15 |
| 1.10 | Kiểm tra chữ ký token tại chỗ bằng khóa công khai | 6.9 |
| 1.10 | Đo độ trễ đuôi p99 | 6.2 |
| 1.10 | Lấy N tin nhắn gần nhất / tóm tắt lịch sử hội thoại | 8.5 |
| 1.11 | Môi trường dev/staging/prod, build một lần deploy nhiều nơi | 1.12 |
| 1.11 | Expand/contract khi migration | 2.13 |
| 1.11 | Load balancer, blue/green, rolling deploy nhiều instance | 4.7 |
| 1.11 | Ranh giới mạnh hơn container (microVM, gVisor, sandbox) | 6.8, 8.19 |
| 1.11 | Rate limit theo IP phụ thuộc trust proxy đúng | 6.10 |
| 1.11 | Pipeline CI/CD tự động build/deploy | 6.15 |
| 1.11 | Orchestrator (Kubernetes), managed database | 6.16 |
| 1.12 | Migration an toàn trên dữ liệu lớn, `CREATE INDEX CONCURRENTLY`, `lock_timeout` | 2.13 |
| 1.12 | Phát hành dần theo tỉ lệ, canary, A/B, dịch vụ quản lý cờ, OpenFeature, pipeline promotion tự động | 6.15 |
| 1.12 | Secret manager, mã hóa, xoay vòng | 6.8 |
| 1.12 | Dựng môi trường bằng IaC, staging bằng production theo yêu cầu | 6.16 |
| A1 | SKIP LOCKED / nhận việc nguyên tử từ bảng job | 2.9, 4.13 |
| A1 | Nhiều bản API sau load balancer | 4.7 |
| A1 | Retry có backoff và jitter của worker | 5.15 |
| A1 | Quyết định tách service có cơ sở (monolith có module vs microservices) | Phần III |
