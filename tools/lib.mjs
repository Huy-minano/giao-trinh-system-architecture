// Tiện ích dùng chung cho các công cụ trong tools/ (không phụ thuộc thư viện ngoài).
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Nạp assets/js/curriculum.js trong sandbox và trả về window.CURRICULUM. */
export function loadCurriculum() {
  const code = readFileSync(join(ROOT, "assets/js/curriculum.js"), "utf8");
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: "curriculum.js" });
  return sandbox.window.CURRICULUM;
}

export function readIfExists(rel) {
  const p = join(ROOT, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
export function decode(s) {
  return s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENTITIES[k])
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

/** Lấy phần <article id="content">…</article>. */
export function articleOf(html) {
  const m = html.match(/<article[^>]*id="content"[^>]*>([\s\S]*?)<\/article>/);
  return m ? m[1] : "";
}

/** HTML → text thuần; bỏ comment, script, style, sơ đồ Mermaid, khối hướng dẫn template. */
export function toText(html) {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, " ")
      .replace(/<pre class="mermaid"[\s\S]*?<\/pre>/g, " ")
      .replace(/<[^>]+>/g, " ")
  ).replace(/\s+/g, " ").trim();
}

export function countWords(text) {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}
