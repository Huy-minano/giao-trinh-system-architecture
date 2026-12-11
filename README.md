# Giáo trình Kiến trúc Hệ thống Phần mềm

Giáo trình cá nhân từ Software Developer tới Software Architect / Technical Lead:
8 phần, 149 chương, 8 bài kiểm tra tổng hợp, 1 đồ án tốt nghiệp. Case study xuyên suốt là Enterprise AI Platform.

## Mở giáo trình

- Cách đơn giản: mở `index.html` bằng Chrome hoặc Edge (chạy được với `file://`).
- Cách ổn định nhất (để LocalStorage hoạt động giống nhau trên mọi trình duyệt):
  ```bash
  cd giao-trinh-system-architecture
  python3 -m http.server 8080
  # mở http://localhost:8080
  ```
- Sơ đồ Mermaid cần Internet (nạp từ cdn.jsdelivr.net). Khi offline, sơ đồ hiển thị dưới dạng mã nguồn.

## Cấu trúc thư mục

```
index.html              Trang tổng quan: cách học, 8 phần, case study, mạch kiến thức, đánh giá, kế hoạch
syllabus.html           Trang đề cương dùng chung: syllabus.html?id=2.9
glossary.html           Bảng thuật ngữ (sinh tự động từ các chương)
references.html         Tài liệu tham khảo
chapters/
  _template/            chapter-template.html: template chương (11 phần bắt buộc + tham khảo)
  p1/ … p8/             c01.html, c02.html … (Giai đoạn 2)
assessments/            p1.html … p8.html, capstone.html (Giai đoạn 2)
assets/
  css/main.css          Giao diện (Light/Dark, responsive, in ấn)
  js/curriculum.js      NGUỒN SỰ THẬT: phần, chương, đề cương, tiên quyết, mạch kiến thức, đợt biên soạn
  js/app.js             Vỏ giao diện: header, sidebar, TOC, tìm kiếm, tiến độ, quiz, copy, Mermaid
  js/theme-init.js      Chọn theme trước khi vẽ trang
  js/search-index.js    Chỉ mục tìm kiếm + thuật ngữ (sinh tự động)
tools/
  build-search-index.mjs  Sinh search-index.js
  check.mjs               Cổng chất lượng: cấu trúc chương, quiz, bài tập, liên kết, tiến độ
docs/
  PLAN.md               Kế hoạch 3 giai đoạn, quy trình mỗi đợt, quyết định thiết kế, bảng đợt
  STYLE-GUIDE.md        Quy ước biên soạn, thuật ngữ chuẩn, checklist tự review
  CONTINUITY.md         Nhật ký nhất quán: trạng thái EAP, thuật ngữ, ví dụ đã dùng
  notes/                Phiếu phân tích từng chương (tạo trước khi viết)
```

## Tính năng

Sidebar có thể thu gọn/mở rộng theo phần, kèm trạng thái hoàn thành · Mục lục chương (scrollspy) ·
Tìm kiếm toàn văn không phân biệt dấu (phím `/` hoặc `Ctrl+K`) · Light/Dark Mode · Thanh đọc và thanh tiến độ học ·
Đánh dấu hoàn thành (lưu trong LocalStorage) · Breadcrumb, chương trước/sau · Đáp án quiz và lời giải bài tập dạng mở/đóng ·
Nút sao chép code · Mermaid (tự vẽ lại khi đổi theme).

## Công cụ

```bash
node tools/build-search-index.mjs   # sau khi thêm/sửa chương
node tools/check.mjs                # kiểm tra toàn bộ; thêm mã chương để kiểm tra riêng
node tools/check.mjs --write-plan   # cập nhật bảng đợt trong docs/PLAN.md
```

Tiến độ học lưu trong LocalStorage với khóa `sa-course:v1`. Xóa khóa này để học lại từ đầu.

## Deploy

Mỗi lần push vào `main`, GitHub Actions (`.github/workflows/pages.yml`) build lại chỉ mục tìm kiếm, chạy `tools/check.mjs`, rồi deploy phần trang web lên GitHub Pages. `docs/` và `tools/` không được đưa lên trang. Cần bật một lần: Settings → Pages → Source: **GitHub Actions**.
