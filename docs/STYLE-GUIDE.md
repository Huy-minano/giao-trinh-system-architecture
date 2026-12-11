# Quy ước biên soạn

Áp dụng cho mọi chương, bài kiểm tra và đồ án. Nếu quy ước này mâu thuẫn với tài liệu gốc
(`giao-trinh-kien-truc-he-thong-context.md`), tài liệu gốc được ưu tiên.

## 1. Nguyên tắc chất lượng

- Ưu tiên chất lượng học thuật, tính chính xác và chiều sâu hơn tốc độ. **Không rút gọn lý thuyết để tiết kiệm độ dài.**
- Giảng **Why → How → What**: mở đầu bằng vấn đề, rồi tới cơ chế, cuối cùng mới tới định nghĩa và công cụ.
- Đi từ ví dụ đơn giản tới tình huống phức tạp. Không giả định người học đã biết điều chưa được dạy.
  Nếu buộc phải dùng trước, giải thích ngắn và ghi “học kỹ ở chương X”.
- Không biến chương thành danh sách công nghệ. Công cụ cụ thể (Kafka, Redis…) chỉ là ví dụ minh họa cho nguyên lý.
- Mỗi quy tắc phải có **lý do tồn tại** và **ngoại lệ**.
- Không tạo nội dung chỉ để lấp đầy cấu trúc. Nếu một phần của template không có gì thực chất để nói, viết ngắn và nêu lý do. Không được bịa ra cho đủ.
- Khi không chắc chắn về một thông tin kỹ thuật, đối chiếu tài liệu chính thức. Nếu không đối chiếu được, nói rõ mức độ chắc chắn. Không suy đoán.

## 2. Phân tích trước khi viết — `docs/notes/<mã>.md`

```markdown
# <mã> <tiêu đề> — phiếu phân tích
- Câu hỏi trọng tâm (từ curriculum.js):
- Người học cần hiểu được gì (3–6 ý, xếp theo thứ tự xây dựng):
- Tiên quyết thực sự dùng đến (chương + khái niệm cụ thể):
- Hiểu nhầm phổ biến cần xử lý:
- Các phương án / trade-off sẽ so sánh:
- Ví dụ: EAP (trạng thái hiện tại theo CONTINUITY.md) + 1–2 hệ thống khác:
- Sơ đồ dự kiến (loại + mục đích):
- Ranh giới: KHÔNG dạy … (đã/sẽ dạy ở …):
- Nguồn cần đối chiếu:
- Sau khi viết: kết quả tự review, cảnh báo giữ nguyên và lý do:
```

## 3. Phân loại phát biểu (bắt buộc dùng đúng loại callout)

| `data-kind` | Nhãn hiển thị | Dùng khi |
|---|---|---|
| `foundation` | Kiến thức nền tảng | Định nghĩa, cơ chế được đặc tả, sự thật kỹ thuật |
| `principle` | Nguyên lý kiến trúc | Nguyên lý thiết kế có lý do và ngoại lệ |
| `practice` | Best practice | Cách làm được thừa nhận rộng rãi, có nguồn |
| `opinion` | Kinh nghiệm / quan điểm | Quan điểm của người biên soạn; người khác có thể làm khác |
| `context` | Phụ thuộc bối cảnh | Kết luận chỉ đúng trong điều kiện nhất định |
| `misconception` | Hiểu nhầm phổ biến | Hiểu nhầm + vì sao sai + hệ quả |
| `term` | Thuật ngữ | Định nghĩa thuật ngữ lần đầu (được trích vào Bảng thuật ngữ) |
| `case` | Case study · EAP | Áp dụng vào Enterprise AI Platform |

Khối thuật ngữ:
```html
<aside class="callout" data-kind="term" data-term="Idempotency" data-vi="Tính lũy đẳng">
  <p><strong>Tính lũy đẳng (Idempotency)</strong> — định nghĩa ngắn, chính xác.</p>
</aside>
```

## 4. Thuật ngữ chuẩn (giữ nhất quán toàn giáo trình)

Lần đầu xuất hiện trong giáo trình: **tiếng Việt (English)** kèm giải thích. Các lần sau có thể dùng tiếng Anh.
Từ nào tiếng Việt dễ gây hiểu sai thì giữ tiếng Anh (ghi “giữ nguyên”).

| English | Tiếng Việt chuẩn | Ghi chú |
|---|---|---|
| System Architecture | Kiến trúc hệ thống | |
| Scalability | Khả năng mở rộng quy mô | Phân biệt với Extensibility |
| Extensibility | Khả năng mở rộng chức năng | Không viết tắt thành “khả năng mở rộng” |
| Availability | Tính sẵn sàng | |
| Reliability | Độ tin cậy | |
| Durability | Độ bền dữ liệu | |
| Maintainability | Khả năng bảo trì | |
| Observability | Khả năng quan sát | |
| Data Consistency | Tính nhất quán dữ liệu | Phân biệt C (ACID) và C (CAP) |
| Eventual Consistency | Nhất quán cuối cùng | |
| Latency / Throughput | Độ trễ / Thông lượng | |
| Bottleneck | Điểm nghẽn | |
| Single Point of Failure (SPOF) | Điểm lỗi đơn lẻ | |
| Trade-off | Sự đánh đổi | Thường giữ nguyên “trade-off” |
| Technical Debt | Nợ kỹ thuật | |
| Coupling / Cohesion | Độ ghép nối / Độ gắn kết | |
| Separation of Concerns | Phân tách mối quan tâm | |
| Fault Tolerance | Khả năng chịu lỗi | |
| Fault / Error / Failure | Khiếm khuyết / Lỗi / Sự cố | Phân biệt rõ ở 4.18 |
| Idempotency | Tính lũy đẳng | |
| Replication / Partitioning / Sharding | Sao chép / Phân vùng / Phân mảnh dữ liệu | |
| Load Balancer | Bộ cân bằng tải | |
| Message Broker / Queue | Trung gian thông điệp / Hàng đợi | |
| Bounded Context | Ngữ cảnh giới hạn | Thường giữ nguyên |
| Aggregate, Embedding, Agent, Prompt, Token | giữ nguyên | |
| Guardrails | Rào chắn an toàn | |
| Human-in-the-loop | Con người trong vòng lặp | |
| Workflow | Luồng công việc (workflow) | Phân biệt với Agent ở 8.14 |
| Request Lifecycle | Vòng đời request | |

Bảng này được mở rộng dần trong quá trình biên soạn (ghi vào CONTINUITY.md trước, rồi chuyển vào đây).

## 5. Quy ước kỹ thuật HTML

- Mỗi section bắt buộc có id: `objectives, overview, concepts, visualization, examples, pros-cons, tradeoffs, mistakes, knowledge-check, exercise, summary, references`.
- Tiêu đề `h2` là các phần lớn; `h3` là mục con (hiện trong TOC). Dùng `h4` cho nội dung chi tiết hơn (không hiện trong TOC).
- **Mermaid:** đặt trong `<figure class="diagram"><pre class="mermaid">…</pre><figcaption>…</figcaption></figure>`.
  Label có dấu câu hoặc tiếng Việt thì đặt trong ngoặc kép `A["…"]`. Xuống dòng dùng `<br/>`. Không dùng `click` (securityLevel strict).
  Ký tự `&` viết là `&amp;`. Mỗi sơ đồ phải có phần giải thích ngay bên dưới.
  `classDef` luôn có `color:#1d2026` (đọc được ở chế độ tối). Gantt: không có dấu `:` trong tên task, tránh `excludes weekends`
  (sọc cuối tuần quá sáng ở chế độ tối), tên section ngắn. Sequence: không dùng `;` trong message.
  Cột nội dung rộng khoảng 780 px: chuỗi trên 5 node nên dùng `TB` thay vì `LR`. Muốn xếp các subgraph theo thứ tự mà vẫn giữ
  `direction` bên trong, nối chính các subgraph (`A ~~~ B`), không nối node của chúng (nối node làm Mermaid bỏ qua `direction`).
  Sau khi viết, chụp ảnh từng sơ đồ ở cả hai chế độ sáng và tối để soát.
- **Code:** `<pre><code>…</code></pre>`; escape `<`, `>`, `&`. Nút Sao chép được thêm tự động.
- **Knowledge Check:** `<ol class="quiz">` với `data-type` thuộc `concept | distinguish | principle | scenario | evaluate` (đủ 5 loại).
  Đáp án đặt trong `<div class="answers">`, mỗi câu một `<details class="answer">`.
- **Practical Exercise:** `<div class="exercise-block">` với các `h4` chính xác: Bối cảnh, Yêu cầu, Ràng buộc, Nhiệm vụ, Tiêu chí đánh giá.
  Sau đó là `<details class="reveal" data-role="hints">` và `<details class="reveal" data-role="solution">`.
- Liên kết tới chương khác dùng đường dẫn tương đối tới file chương nếu đã viết, ngược lại tới `../../syllabus.html?id=<mã>`.

## 6. Checklist tự review (sau mỗi chương)

**Chiều sâu và tính chính xác**
- [ ] Trả lời được trọn vẹn câu hỏi trọng tâm trong curriculum.js.
- [ ] Phủ đủ mọi mục “nội dung cốt lõi bắt buộc” của đề cương.
- [ ] Mỗi khái niệm có: định nghĩa chính xác, bản chất, cách hoạt động, vai trò, thành phần liên quan, ví dụ, hiểu nhầm.
- [ ] Mọi thông tin kỹ thuật không hiển nhiên đã được đối chiếu với nguồn chính thức.
- [ ] Không có câu chung chung kiểu “X giúp hệ thống tốt hơn” mà không nói tốt hơn ở điểm nào và đánh đổi gì.
- [ ] Phân biệt rõ các khái niệm dễ nhầm trong chương.

**Sư phạm**
- [ ] Why → How → What; ví dụ đi từ đơn giản tới phức tạp.
- [ ] Không có thuật ngữ nào được dùng trước khi giải thích.
- [ ] Mỗi quy tắc có lý do và ngoại lệ; mỗi phát biểu nằm đúng loại callout.
- [ ] Trade-off nêu điều kiện lựa chọn, không kết luận tuyệt đối.
- [ ] Sơ đồ có mục đích và có giải thích; không có sơ đồ trang trí.
- [ ] Knowledge Check có đủ 5 loại câu hỏi, đáp án có giải thích vì sao. Bài tập có lời giải và nêu được phương án thay thế.

**Nhất quán**
- [ ] Không lặp nội dung đã dạy ở chương khác (tôn trọng trường `out`). Chỗ nhắc lại chỉ tóm tắt và dẫn về chương gốc.
- [ ] Thuật ngữ dùng theo bảng chuẩn (§4).
- [ ] Trạng thái EAP khớp với CONTINUITY.md; mọi thay đổi của EAP đã được ghi lại.
- [ ] Nguồn tham khảo có thật, ghi đúng tác giả, tên sách, chương hoặc mục.
