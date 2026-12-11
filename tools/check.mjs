#!/usr/bin/env node
// Kiểm tra chất lượng giáo trình (cổng chất lượng sau mỗi đợt biên soạn).
//
//   node tools/check.mjs               Kiểm tra toàn bộ
//   node tools/check.mjs 2.8 2.9       Chỉ kiểm tra các mục chỉ định (vẫn kiểm tra dữ liệu chung)
//   node tools/check.mjs --write-plan  Cập nhật bảng đợt biên soạn trong docs/PLAN.md
//
// Lỗi (ERROR) làm lệnh thoát với mã 1. Cảnh báo (WARN) cần người biên soạn xem xét.
import { writeFileSync, existsSync } from "node:fs";
import { join, dirname, normalize } from "node:path";
import { ROOT, loadCurriculum, readIfExists, articleOf, toText, countWords } from "./lib.mjs";

const args = process.argv.slice(2);
const C = loadCurriculum();
let errors = 0, warns = 0;
const err = (id, msg) => { errors++; console.log(`  ERROR ${id ? `[${id}] ` : ""}${msg}`); };
const warn = (id, msg) => { warns++; console.log(`  WARN  ${id ? `[${id}] ` : ""}${msg}`); };

/* ---------- 1. Dữ liệu curriculum ---------- */
console.log("1. Kiểm tra curriculum.js");
const ids = new Set();
for (const it of C.items) {
  if (ids.has(it.id)) err(it.id, "mã bị trùng");
  ids.add(it.id);
  if (!it.title || !it.question) err(it.id, "thiếu tiêu đề hoặc câu hỏi trọng tâm");
  if (it.kind === "chapter" && it.topics.length < 4) warn(it.id, "đề cương có ít hơn 4 nội dung cốt lõi");
  for (const p of it.pre) {
    const d = C.byId[p];
    if (!d) err(it.id, `tiên quyết không tồn tại: ${p}`);
    else if (d.index >= it.index) err(it.id, `tiên quyết ${p} không đứng trước trong trình tự`);
  }
  if (!["planned", "written"].includes(it.status)) err(it.id, `trạng thái lạ: ${it.status}`);
}
for (const t of C.threads) for (const id of t.path) if (!C.byId[id]) err(null, `mạch ${t.id} trỏ tới mục không tồn tại ${id}`);

/* ---------- 2. Từng mục đã biên soạn ---------- */
const REQUIRED = ["objectives", "overview", "concepts", "visualization", "examples", "pros-cons",
  "tradeoffs", "mistakes", "knowledge-check", "exercise", "summary", "references"];
const QTYPES = ["concept", "distinguish", "principle", "scenario", "evaluate"];
const PLACEHOLDER = /(sẽ bổ sung sau|sẽ được bổ sung|đang cập nhật|\bTODO\b|\bTBD\b|lorem ipsum|tpl-guide|…<\/(p|li|td|dd)>)/i;
const MIN_WORDS_CHAPTER = 5000;

const only = args.filter((a) => !a.startsWith("--"));
const targets = C.items.filter((it) => it.status === "written" && (!only.length || only.includes(it.id)));
console.log(`2. Kiểm tra ${targets.length} mục đã biên soạn`);

for (const it of targets) {
  const html = readIfExists(it.file);
  if (!html) { err(it.id, `thiếu file ${it.file}`); continue; }
  const art = articleOf(html);
  if (!art) { err(it.id, 'không có <article id="content">'); continue; }

  const idAttr = (html.match(/<body[^>]*data-id="([^"]*)"/) || [])[1];
  if (idAttr !== it.id) err(it.id, `data-id của <body> là "${idAttr}", phải là "${it.id}"`);
  const depth = it.file.split("/").length - 1;
  const rootAttr = (html.match(/<body[^>]*data-root="([^"]*)"/) || [])[1];
  if (rootAttr !== "../".repeat(depth)) err(it.id, `data-root phải là "${"../".repeat(depth)}"`);

  const ph = art.match(PLACEHOLDER);
  if (ph) err(it.id, `còn nội dung giữ chỗ / hướng dẫn template: “${ph[0]}”`);

  if (it.kind === "chapter") {
    for (const sid of REQUIRED) if (!new RegExp(`<section[^>]*\\bid="${sid}"`).test(art)) err(it.id, `thiếu section #${sid}`);
    const mermaids = (art.match(/class="mermaid"/g) || []).length;
    if (mermaids < 2) warn(it.id, `chỉ có ${mermaids} sơ đồ Mermaid (khuyến nghị ≥ 2)`);
    const figs = art.match(/<figure class="diagram">[\s\S]*?<\/figure>/g) || [];
    figs.forEach((f, i) => { if (!/<figcaption>/.test(f)) warn(it.id, `sơ đồ #${i + 1} không có figcaption giải thích`); });
    const qs = [...art.matchAll(/<li[^>]*data-type="([a-z]+)"/g)].map((m) => m[1]);
    for (const t of QTYPES) if (!qs.includes(t)) err(it.id, `Knowledge Check thiếu loại câu hỏi “${t}”`);
    const answers = (art.match(/<details class="answer"/g) || []).length;
    if (answers < qs.length) err(it.id, `có ${qs.length} câu hỏi nhưng chỉ ${answers} đáp án`);
    if (!/data-role="solution"/.test(art)) err(it.id, "Practical Exercise thiếu lời giải tham khảo");
    if (!/data-role="hints"/.test(art)) warn(it.id, "Practical Exercise thiếu gợi ý tiếp cận");
    for (const h of ["Bối cảnh", "Yêu cầu", "Ràng buộc", "Nhiệm vụ", "Tiêu chí đánh giá"]) {
      if (!new RegExp(`<h4>${h}</h4>`).test(art)) err(it.id, `Practical Exercise thiếu mục “${h}”`);
    }
    if (!/data-kind="misconception"/.test(art)) warn(it.id, "không có khối “Hiểu nhầm phổ biến”");
    if (!/data-kind="case"/.test(art)) warn(it.id, "không có khối case study EAP");
    if (!/data-kind="term"/.test(art)) warn(it.id, "không có khối thuật ngữ nào");
    const words = countWords(toText(art));
    if (words < MIN_WORDS_CHAPTER) warn(it.id, `độ dài ${words} từ — dưới ngưỡng ${MIN_WORDS_CHAPTER}; xem lại chiều sâu`);
    else console.log(`  ok    [${it.id}] ${words} từ, ${mermaids} sơ đồ, ${qs.length} câu hỏi`);
  }

  // Liên kết nội bộ
  for (const m of art.matchAll(/href="([^"#?]+)(#[^"]*)?"/g)) {
    const href = m[1];
    if (/^(https?:|mailto:)/.test(href)) continue;
    const target = normalize(join(dirname(it.file), href));
    if (!existsSync(join(ROOT, target))) err(it.id, `liên kết hỏng: ${href}`);
  }
  for (const m of art.matchAll(/href="#([^"]+)"/g)) {
    if (!new RegExp(`id="${m[1]}"`).test(art)) warn(it.id, `liên kết neo không tồn tại: #${m[1]}`);
  }
}

/* ---------- 3. File mồ côi ---------- */
for (const it of C.items) {
  if (it.status === "planned" && readIfExists(it.file)) warn(it.id, `đã có file ${it.file} nhưng trạng thái vẫn là planned`);
}

/* ---------- 4. Tiến độ ---------- */
console.log("3. Tiến độ biên soạn");
for (const p of C.parts) {
  const w = p.chapters.filter((c) => c.status === "written").length;
  console.log(`  Phần ${p.roman.padEnd(4)} ${String(w).padStart(2)}/${p.chapters.length}  ${p.title}`);
}
const nextBatch = C.batches.find((b) => b.ids.some((id) => C.byId[id].status !== "written"));
if (nextBatch) console.log(`  Đợt tiếp theo: ${nextBatch.no} → ${nextBatch.ids.join(", ")}`);

/* ---------- 5. Ghi bảng kế hoạch ---------- */
if (args.includes("--write-plan")) {
  const planPath = join(ROOT, "docs/PLAN.md");
  const md = readIfExists("docs/PLAN.md");
  const rows = C.batches.map((b) => {
    const its = b.ids.map((id) => C.byId[id]);
    const part = b.partId ? "Phần " + C.parts.find((p) => p.id === b.partId).roman : "Đồ án";
    const list = its.map((i) => (i.kind === "chapter" ? `${i.id} ${i.title}` : i.title) + (i.heavy ? " *(nặng)*" : "")).join("<br>");
    const st = its.every((i) => i.status === "written") ? "✅" : "⬜";
    return `| ${b.no} | ${part} | ${list}${b.note ? `<br>_${b.note}_` : ""} | ${st} |`;
  });
  const table = ["| Đợt | Phần | Nội dung | Xong |", "|---:|---|---|:---:|", ...rows].join("\n");
  const start = "<!-- BATCHES:START -->", end = "<!-- BATCHES:END -->";
  if (md && md.includes(start) && md.includes(end)) {
    const next = md.slice(0, md.indexOf(start) + start.length) + "\n" + table + "\n" + md.slice(md.indexOf(end));
    writeFileSync(planPath, next);
    console.log("  Đã cập nhật bảng đợt biên soạn trong docs/PLAN.md");
  } else err(null, "docs/PLAN.md thiếu cặp đánh dấu BATCHES:START / BATCHES:END");
}

console.log(`\nKết quả: ${errors} lỗi, ${warns} cảnh báo.`);
process.exit(errors ? 1 : 0);
