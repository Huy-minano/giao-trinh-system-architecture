#!/usr/bin/env node
// Tạo assets/js/search-index.js từ các chương / bài kiểm tra đã biên soạn.
//   - docs : mỗi mục h2/h3 là một bản ghi tìm kiếm {id, url, title, section, text}
//   - terms: các khối <aside class="callout" data-kind="term" data-term="EN" data-vi="VI"> → Bảng thuật ngữ
// Dùng: node tools/build-search-index.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, loadCurriculum, readIfExists, articleOf, toText, decode } from "./lib.mjs";

const MAX_SECTION_CHARS = 6000;
const C = loadCurriculum();
const docs = [];
const terms = [];
const seenTerm = new Map();

for (const it of C.items) {
  if (it.status !== "written") continue;
  const html = readIfExists(it.file);
  if (!html) { console.warn(`! ${it.id}: trạng thái written nhưng thiếu file ${it.file}`); continue; }
  const art = articleOf(html);
  const title = it.kind === "chapter" ? `Chương ${it.id} · ${it.title}` : it.title;

  // Cắt theo tiêu đề h2/h3 có id
  const re = /<h([23])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
  const marks = [];
  let m;
  while ((m = re.exec(art))) marks.push({ idx: m.index, end: re.lastIndex, id: m[2], heading: toText(m[3]) });
  // Tiêu đề không có id: dùng id của <section> bao quanh gần nhất
  if (!marks.length) {
    const sre = /<section[^>]*\bid="([^"]+)"[^>]*>\s*<h2[^>]*>([\s\S]*?)<\/h2>/g;
    while ((m = sre.exec(art))) marks.push({ idx: m.index, end: sre.lastIndex, id: m[1], heading: toText(m[2]) });
  }
  if (!marks.length) marks.push({ idx: 0, end: 0, id: "", heading: "" });
  marks.forEach((mk, i) => {
    const chunk = art.slice(mk.end, i + 1 < marks.length ? marks[i + 1].idx : art.length);
    const text = toText(chunk).slice(0, MAX_SECTION_CHARS);
    if (!text && !mk.heading) return;
    docs.push({ id: it.id, url: it.file + (mk.id ? "#" + mk.id : ""), title, section: mk.heading, text });
  });

  const tre = /<aside([^>]*data-kind="term"[^>]*)>([\s\S]*?)<\/aside>/g;
  while ((m = tre.exec(art))) {
    const attrs = m[1];
    const en = decode((attrs.match(/data-term="([^"]*)"/) || [])[1] || "").trim();
    const vi = decode((attrs.match(/data-vi="([^"]*)"/) || [])[1] || "").trim();
    if (!en) continue;
    const key = en.toLowerCase();
    if (seenTerm.has(key)) continue; // giữ lần định nghĩa đầu tiên
    const def = toText(m[2]).replace(/^.*?—\s*/, "").slice(0, 400);
    const before = marks.filter((mk) => mk.idx < m.index && mk.id);
    const anchor = before.length ? before[before.length - 1].id : "";
    seenTerm.set(key, true);
    terms.push({ en, vi, def, chapter: it.kind === "chapter" ? it.id : it.title, url: it.file + (anchor ? "#" + anchor : "") });
  }
}

const out = "/* File sinh tự động bởi tools/build-search-index.mjs — không sửa tay. */\n" +
  "window.SEARCH_INDEX = " + JSON.stringify({ generated: new Date().toISOString(), docs, terms }) + ";\n";
writeFileSync(join(ROOT, "assets/js/search-index.js"), out);
console.log(`search-index.js: ${docs.length} mục tìm kiếm, ${terms.length} thuật ngữ, ${(out.length / 1024).toFixed(1)} KB`);
