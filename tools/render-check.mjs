// Mở từng trang bằng Chrome headless (CDP), đếm sơ đồ render được / lỗi, và lỗi JS.
// Dùng: node tools/render-check.mjs <url> [url...]
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const urls = process.argv.slice(2);
const PORT = 9334;
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "sa-chrome-"))}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" });
let ws, seq = 0; const pending = new Map(); let errors = [];
const send = (method, params = {}) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); return new Promise((r) => pending.set(id, r)); };
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
try {
  let t; for (let i = 0; i < 30; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(300); } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || {}); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300)); });
  await send("Runtime.enable"); await send("Page.enable");
  for (const u of urls) {
    errors = [];
    await send("Page.navigate", { url: u }); await sleep(6000);
    const r = await ev(`(()=>{const m=[...document.querySelectorAll('.mermaid')];return {total:m.length, svg:m.filter(x=>x.querySelector('svg')).length, err:m.filter(x=>x.classList.contains('mermaid-error')).map(x=>x.textContent.slice(0,160))}})()`);
    console.log(`${u.split("/").slice(-2).join("/")}: sơ đồ ${r.svg}/${r.total}${r.err.length ? "\n  LỖI: " + r.err.join("\n  LỖI: ") : ""}${errors.length ? "\n  JS: " + errors.join("\n  JS: ") : ""}`);
  }
} finally { ws?.close(); chrome.kill(); }
