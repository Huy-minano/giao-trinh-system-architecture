// Cần google-chrome. Ví dụ: node tools/shot.mjs file://$PWD/chapters/p1/c02.html /tmp/c02 dark
// node shot.mjs <url> <out-prefix> <theme light|dark>  — chụp từng figure.diagram
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { writeFileSync } from "node:fs";
const [url, out, theme] = process.argv.slice(2);
const PORT = 9335;
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "sa-chrome-"))}`, "--window-size=1440,3000", "about:blank"], { stdio: "ignore" });
let ws, seq = 0; const pending = new Map();
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((r) => pending.set(id, r)); };
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
try {
  let t; for (let i = 0; i < 30; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(300); } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || {}); pending.delete(m.id); } });
  await send("Page.enable");
  await send("Page.navigate", { url }); await sleep(1500);
  await ev(`(()=>{const k='sa-course:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.theme='${theme}';localStorage.setItem(k,JSON.stringify(s));})()`);
  await send("Page.reload"); await sleep(6000);
  // Đo ngay trước khi chụp từng hình (đo một lượt rồi mới chụp dễ lệch toạ độ); cuộn chừa 320px để thanh tìm kiếm dính không che mép trên.
  const n = await ev(`document.querySelectorAll('figure.diagram').length`);
  const rects = [];
  for (let i = 0; i < n; i++) {
    const r = await ev(`(async()=>{const f=document.querySelectorAll('figure.diagram')[${i}];scrollTo(0,f.getBoundingClientRect().top+scrollY-320);await new Promise(r=>setTimeout(r,150));const b=f.getBoundingClientRect();return {x:b.x+scrollX,y:b.y+scrollY,w:b.width,h:b.height}})()`);
    rects.push(r);
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
    writeFileSync(`${out}-${i + 1}.png`, Buffer.from(shot.data, "base64"));
  }
  console.log(`${rects.length} ảnh`);
} finally { ws?.close(); chrome.kill(); }
