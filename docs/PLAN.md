# Kế hoạch biên soạn

Tài liệu điều phối quá trình biên soạn giáo trình. Đề cương chi tiết từng chương nằm trong
`assets/js/curriculum.js` (nguồn sự thật duy nhất) và hiển thị ở `syllabus.html?id=<mã>`.

## 1. Ba giai đoạn

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| 1. Thiết kế cấu trúc | Cây thư mục; khung HTML + 12 tính năng tương tác; đề cương 149 chương (câu hỏi trọng tâm, nội dung bắt buộc, tiên quyết, ranh giới phạm vi, điểm chạm case study); 10 mạch kiến thức; quy ước biên soạn; công cụ kiểm tra | ✅ Xong (2026-12-11) |
| 2. Biên soạn nội dung | 61 đợt chương + 8 đợt bài kiểm tra phần + 2 đợt đồ án, theo bảng ở mục 4 | 🔄 Đang thực hiện (từ 2026-12-11) |
| 3. Tích hợp và nghiệm thu | Rà liên kết chéo, bảng thuật ngữ, Mermaid, LocalStorage, bài kiểm tra, đồ án; kiểm thử trên Chrome/Firefox/Safari và Desktop/Tablet/Mobile; đối chiếu tiêu chuẩn nghiệm thu | ⬜ |

## 2. Quy trình một đợt biên soạn (Giai đoạn 2)

Mỗi đợt có 2–3 chương. Chương nặng tính 1,5 đơn vị, mỗi đợt tối đa 3 đơn vị. Một đợt không vượt qua ranh giới phần.

1. **Phân tích trước khi viết.** Với mỗi chương, tạo `docs/notes/<mã>.md` theo mẫu ở `docs/STYLE-GUIDE.md` §2:
   kiến thức cần truyền đạt, kiến thức tiên quyết thực sự cần, hiểu nhầm cần xử lý, phương án/trade-off,
   ví dụ dự kiến, ranh giới với các chương liên quan, nguồn tham khảo cần đối chiếu.
2. **Đọc lại `docs/CONTINUITY.md`.** Mục này chứa trạng thái hiện tại của case study EAP, các thuật ngữ đã định nghĩa
   và các ví dụ đã dùng, để không lặp lại và không mâu thuẫn với chương trước.
3. **Kiểm chứng thông tin.** Thông tin kỹ thuật không chắc chắn (hành vi cụ thể của PostgreSQL, Redis, đặc tả MCP,
   RFC, số liệu) phải được đối chiếu với tài liệu chính thức trước khi viết. Nếu không đối chiếu được, ghi rõ mức độ chắc chắn.
4. **Viết chương** theo `chapters/_template/chapter-template.html` (11 phần + tài liệu tham khảo).
5. **Tự review** theo checklist ở `docs/STYLE-GUIDE.md` §6.
6. **Cổng chất lượng tự động:**
   ```bash
   # đổi s:"planned" → s:"written" cho các chương trong curriculum.js rồi chạy
   node tools/build-search-index.mjs
   node tools/check.mjs <mã-1> <mã-2> <mã-3>
   node tools/check.mjs --write-plan
   ```
   Không còn ERROR. Mỗi WARN phải được sửa hoặc ghi lý do giữ nguyên trong ghi chú chương.
7. **Kiểm tra hiển thị** trong trình duyệt: sơ đồ Mermaid render được, cả Light và Dark mode.
   `node tools/render-check.mjs file://$PWD/chapters/pN/cNN.html` (đếm sơ đồ render, lỗi JS); `node tools/shot.mjs <url> <tiền-tố-ảnh> light|dark` (chụp từng sơ đồ để soát bằng mắt).
8. **Cập nhật `docs/CONTINUITY.md`:** thuật ngữ mới, thay đổi của EAP, ví dụ đã dùng, các liên kết “sẽ học ở chương X” cần kiểm tra lại.
   Đổi các liên kết `../../syllabus.html?id=<mã>` trỏ tới chương vừa viết (thường ở mục “Chương tiếp theo” của chương trước) thành liên kết trực tiếp `cNN.html`. Bổ sung nguồn mới vào `references.html`.
9. **Người học duyệt** đợt này trước khi sang đợt tiếp theo.

## 3. Quyết định thiết kế ở Giai đoạn 1

| # | Quyết định | Lý do |
|---|---|---|
| D1 | ✅ *Đã xác nhận 2026-12-11.* **Đổi thứ tự 5.17 ↔ 5.18**: Distributed Transactions (5.17) học trước Saga Pattern (5.18). Tài liệu gốc xếp Saga trước. | Saga là lời đáp cho giới hạn của 2PC. Học 2PC trước thì người học hiểu được *vì sao* cần saga (nguyên tắc “Why trước How”). |
| D2 | Các chủ đề lặp giữa nhiều phần được **phân ranh giới phạm vi** (trường `out` trong curriculum.js; bảng “chống trùng lặp” ở trang tổng quan). | Đáp ứng yêu cầu “không lặp lại nội dung giữa các chương” mà vẫn giữ đủ 149 chương theo tài liệu gốc. |
| D3 | ✅ *Đã xác nhận 2026-12-11.* Bổ sung các nội dung tài liệu gốc chưa liệt kê nhưng thiếu thì không đạt mục tiêu đầu ra: consensus/leader election (5.8), xác thực cơ bản trong request lifecycle (1.8), multi-tenancy và Row-Level Security (2.15), streaming/SSE (1.6, 4.14), GraphQL/gRPC (1.7, 5.2), full-text search (2.7). | Mục tiêu 3.3–3.7 và case study đa tenant cần các khái niệm này. Bổ sung ngay trong chương phù hợp, không tạo chương mới. |
| D4 | **Kiến trúc HTML nhiều trang**: mỗi chương một file HTML tĩnh; vỏ giao diện (header, sidebar, TOC, footer) do `app.js` dựng từ `curriculum.js`. Tìm kiếm dùng chỉ mục sinh sẵn `search-index.js`. | Chạy được khi mở trực tiếp bằng `file://` (không dùng `fetch`), không cần backend; nội dung chương là HTML thuần, dễ viết và dễ review; một nguồn dữ liệu duy nhất cho điều hướng. |
| D5 | Mermaid nạp qua CDN (jsDelivr, `mermaid@11`). Khi offline, sơ đồ hiển thị dưới dạng mã nguồn kèm cảnh báo. | Đúng quy định kỹ thuật của tài liệu gốc. Có thể chuyển sang bản lưu cục bộ ở Giai đoạn 3 nếu cần học offline. |
| D6 | Ngưỡng cảnh báo độ dài chương: 5.000 từ. | Một chương 11 phần có chiều sâu thường dài 6.000–12.000 từ. Ngưỡng chỉ để phát hiện chương bị viết mỏng, không phải mục tiêu số lượng. |

## 4. Bảng đợt biên soạn

Bảng sinh tự động từ `curriculum.js` bằng `node tools/check.mjs --write-plan`.

<!-- BATCHES:START -->
| Đợt | Phần | Nội dung | Xong |
|---:|---|---|:---:|
| 1 | Phần I | 1.1 Tổng quan về Software Engineering<br>1.2 Software Development Lifecycle<br>1.3 Cấu trúc và thành phần của một ứng dụng phần mềm | ✅ |
| 2 | Phần I | 1.4 Client-Server Architecture<br>1.5 Networking Fundamentals | ✅ |
| 3 | Phần I | 1.6 HTTP, HTTPS, DNS, TCP/IP, TLS *(nặng)*<br>1.7 REST API và API Design | ✅ |
| 4 | Phần I | 1.8 Backend Fundamentals<br>1.9 Operating System và Process | ✅ |
| 5 | Phần I | 1.10 Runtime, Memory và Concurrency *(nặng)*<br>1.11 Linux, Docker và cơ bản về Deployment | ⬜ |
| 6 | Phần I | 1.12 Các môi trường Development, Staging và Production | ⬜ |
| 7 | Phần I | Bài kiểm tra tổng hợp Phần I | ⬜ |
| 8 | Phần II | 2.1 Database Fundamentals<br>2.2 Relational Database<br>2.3 Database Schema và Entity Relationship Diagram | ⬜ |
| 9 | Phần II | 2.4 Database Normalization<br>2.5 SQL Fundamentals<br>2.6 Primary Key, Foreign Key và Constraints | ⬜ |
| 10 | Phần II | 2.7 Indexing và Query Optimization *(nặng)*<br>2.8 Transaction và ACID | ⬜ |
| 11 | Phần II | 2.9 Isolation Level và Concurrency Control *(nặng)*<br>2.10 Data Consistency | ⬜ |
| 12 | Phần II | 2.11 NoSQL Database<br>2.12 Relational Database vs NoSQL<br>2.13 Database Migration và Versioning | ⬜ |
| 13 | Phần II | 2.14 Caching và Redis<br>2.15 Data Modeling trong hệ thống lớn | ⬜ |
| 14 | Phần II | Bài kiểm tra tổng hợp Phần II | ⬜ |
| 15 | Phần III | 3.1 Software Architecture là gì?<br>3.2 Phân biệt Software Architecture, System Design và Solution Architecture<br>3.3 Architectural Drivers | ⬜ |
| 16 | Phần III | 3.4 Functional Requirements và Non-functional Requirements<br>3.5 Separation of Concerns<br>3.6 High Cohesion và Loose Coupling | ⬜ |
| 17 | Phần III | 3.7 Abstraction và Encapsulation<br>3.8 Dependency Management<br>3.9 Layered Architecture | ⬜ |
| 18 | Phần III | 3.10 Modular Monolith<br>3.11 Clean Architecture<br>3.12 Hexagonal Architecture / Ports and Adapters | ⬜ |
| 19 | Phần III | 3.13 Domain-Driven Design Fundamentals *(nặng)*<br>3.14 Bounded Context và Context Mapping | ⬜ |
| 20 | Phần III | 3.15 Microservices Architecture *(nặng)*<br>3.16 Event-Driven Architecture *(nặng)* | ⬜ |
| 21 | Phần III | 3.17 Architecture Patterns và Design Patterns<br>3.18 Monolith vs Modular Monolith vs Microservices | ⬜ |
| 22 | Phần III | Bài kiểm tra tổng hợp Phần III | ⬜ |
| 23 | Phần IV | 4.1 System Design Fundamentals<br>4.2 Requirement Analysis<br>4.3 Functional và Non-functional Requirements | ⬜ |
| 24 | Phần IV | 4.4 Capacity Estimation<br>4.5 Scalability<br>4.6 Vertical Scaling và Horizontal Scaling | ⬜ |
| 25 | Phần IV | 4.7 Load Balancing<br>4.8 Caching Strategies *(nặng)* | ⬜ |
| 26 | Phần IV | 4.9 Database Scaling<br>4.10 Replication và Sharding *(nặng)* | ⬜ |
| 27 | Phần IV | 4.11 API Gateway<br>4.12 Message Queue và Event Streaming<br>4.13 Background Jobs | ⬜ |
| 28 | Phần IV | 4.14 Synchronous vs Asynchronous Processing<br>4.15 File Storage và Object Storage<br>4.16 CDN | ⬜ |
| 29 | Phần IV | 4.17 High Availability<br>4.18 Fault Tolerance<br>4.19 Reliability Engineering | ⬜ |
| 30 | Phần IV | 4.20 Performance Optimization | ⬜ |
| 31 | Phần IV | Bài kiểm tra tổng hợp Phần IV | ⬜ |
| 32 | Phần V | 5.1 Distributed Systems Fundamentals<br>5.2 Distributed Communication<br>5.3 Network Failure | ⬜ |
| 33 | Phần V | 5.4 Partial Failure<br>5.5 CAP Theorem | ⬜ |
| 34 | Phần V | 5.6 Consistency Models *(nặng)*<br>5.7 Eventual Consistency | ⬜ |
| 35 | Phần V | 5.8 Replication *(nặng)*<br>5.9 Partitioning | ⬜ |
| 36 | Phần V | 5.10 Sharding<br>5.11 Message Broker *(nặng)* | ⬜ |
| 37 | Phần V | 5.12 Pub/Sub<br>5.13 Event-Driven Communication *(nặng)* | ⬜ |
| 38 | Phần V | 5.14 Idempotency<br>5.15 Retry và Timeout<br>5.16 Circuit Breaker | ⬜ |
| 39 | Phần V | 5.17 Distributed Transactions<br>5.18 Saga Pattern *(nặng)* | ⬜ |
| 40 | Phần V | 5.19 Observability trong Distributed Systems<br>5.20 Những vấn đề thường gặp khi xây dựng Microservices | ⬜ |
| 41 | Phần V | Bài kiểm tra tổng hợp Phần V | ⬜ |
| 42 | Phần VI | 6.1 Quality Attributes<br>6.2 Performance<br>6.3 Scalability | ⬜ |
| 43 | Phần VI | 6.4 Availability<br>6.5 Reliability<br>6.6 Maintainability | ⬜ |
| 44 | Phần VI | 6.7 Extensibility<br>6.8 Security Architecture *(nặng)* | ⬜ |
| 45 | Phần VI | 6.9 Authentication và Authorization *(nặng)*<br>6.10 Rate Limiting | ⬜ |
| 46 | Phần VI | 6.11 Logging<br>6.12 Monitoring<br>6.13 Distributed Tracing | ⬜ |
| 47 | Phần VI | 6.14 Observability<br>6.15 CI/CD<br>6.16 Infrastructure Fundamentals | ⬜ |
| 48 | Phần VI | 6.17 Cloud Architecture Fundamentals<br>6.18 Backup và Disaster Recovery<br>6.19 Cost Optimization | ⬜ |
| 49 | Phần VI | 6.20 Technical Debt và System Evolution | ⬜ |
| 50 | Phần VI | Bài kiểm tra tổng hợp Phần VI | ⬜ |
| 51 | Phần VII | 7.1 Architecture Decision Process<br>7.2 Architectural Trade-offs<br>7.3 Architecture Evaluation | ⬜ |
| 52 | Phần VII | 7.4 Risk Analysis<br>7.5 Impact Analysis<br>7.6 Technical Debt Management | ⬜ |
| 53 | Phần VII | 7.7 Architecture Review<br>7.8 Architecture Documentation<br>7.9 C4 Model | ⬜ |
| 54 | Phần VII | 7.10 Context Diagram<br>7.11 Container Diagram<br>7.12 Component Diagram | ⬜ |
| 55 | Phần VII | 7.13 Sequence Diagram<br>7.14 Data Flow Diagram<br>7.15 Architecture Decision Record (ADR) | ⬜ |
| 56 | Phần VII | 7.16 Design Review và Technical Review<br>7.17 Migration Strategy<br>7.18 Refactoring Large Systems | ⬜ |
| 57 | Phần VII | 7.19 Legacy System Architecture<br>7.20 Đánh giá và phản biện giải pháp do AI đề xuất | ⬜ |
| 58 | Phần VII | Bài kiểm tra tổng hợp Phần VII | ⬜ |
| 59 | Phần VIII | 8.1 Tổng quan về AI Application Architecture<br>8.2 LLM Fundamentals dành cho Software Engineer<br>8.3 Model Selection | ⬜ |
| 60 | Phần VIII | 8.4 Prompt Engineering<br>8.5 Context Engineering<br>8.6 Structured Output | ⬜ |
| 61 | Phần VIII | 8.7 Function Calling và Tool Calling<br>8.8 Embedding<br>8.9 Vector Database | ⬜ |
| 62 | Phần VIII | 8.10 RAG Architecture *(nặng)*<br>8.11 RAG Pipeline *(nặng)* | ⬜ |
| 63 | Phần VIII | 8.12 Agent Architecture<br>8.13 Agent Loop *(nặng)* | ⬜ |
| 64 | Phần VIII | 8.14 Workflow vs Agent<br>8.15 Multi-Agent Architecture | ⬜ |
| 65 | Phần VIII | 8.16 MCP Architecture *(nặng)*<br>8.17 Model Gateway và Model Routing | ⬜ |
| 66 | Phần VIII | 8.18 AI Evaluation<br>8.19 Guardrails và AI Security *(nặng)* | ⬜ |
| 67 | Phần VIII | 8.20 Human-in-the-loop<br>8.21 AI Observability<br>8.22 AI Cost và Latency Optimization | ⬜ |
| 68 | Phần VIII | 8.23 Reliability của AI System<br>8.24 Thiết kế một AI-powered SaaS thực tế *(nặng)* | ⬜ |
| 69 | Phần VIII | Bài kiểm tra tổng hợp Phần VIII | ⬜ |
| 70 | Đồ án | Đồ án tốt nghiệp: Kiến trúc tổng thể Enterprise AI Platform<br>_Đề bài + rubric; đợt sau: lời giải tham khảo_ | ⬜ |
| 71 | Đồ án | Đồ án tốt nghiệp: Kiến trúc tổng thể Enterprise AI Platform<br>_Lời giải tham khảo của đồ án_ | ⬜ |
<!-- BATCHES:END -->

## 5. Rủi ro của quá trình biên soạn và cách kiểm soát

| Rủi ro | Kiểm soát |
|---|---|
| Nội dung mỏng dần ở các đợt sau | Ngưỡng độ dài + checklist chiều sâu; người học duyệt từng đợt; không gộp đợt để “chạy cho xong” |
| Thuật ngữ và case study mâu thuẫn giữa các chương viết ở các phiên khác nhau | `docs/CONTINUITY.md` + bảng thuật ngữ chuẩn trong STYLE-GUIDE + bảng thuật ngữ tự động |
| Thông tin kỹ thuật sai hoặc lỗi thời (nhất là Phần VIII) | Bắt buộc đối chiếu tài liệu chính thức; ghi ngày đối chiếu cho nội dung thay đổi nhanh (MCP, API của nhà cung cấp LLM) |
| Nguồn tham khảo bịa | Chỉ trích dẫn nguồn có trong `references.html` hoặc đã kiểm chứng; không gán nội dung cho sách khi chưa chắc chắn |
| Lặp nội dung giữa các chương cùng chủ đề | Trường `out` (ranh giới phạm vi) là ràng buộc khi viết; chương sau chỉ nhắc lại ngắn và dẫn về chương trước |
