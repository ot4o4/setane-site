// Capture la version web SETANE dans un vrai format téléphone (Chromium headless + CDP).
// usage : node shot.mjs <jeton> <sortie.png> [onglet] [largeur] [hauteur]
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const [tok, out, tab = 'une', W = '412', H = '915'] = process.argv.slice(2);
const port = 9377;
const chrome = spawn('/usr/bin/chromium', ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run',
  '--disable-gpu', '--disable-blink-features=AutomationControlled', '--user-data-dir=/tmp/setane-shot-profile', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await cdp('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 2.625, mobile: true });
await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
await cdp("Page.navigate", { url: process.env.URL || "https://hermes11.vps.webdock.cloud/setane/app/" });
await sleep(2500);
await cdp('Runtime.evaluate', { expression: `localStorage.setItem('setane_tok','${tok}');localStorage.setItem('setane_tab','${tab}');location.reload();1` });
await sleep(9000);
const info = await cdp("Runtime.evaluate", { returnByValue: true, expression: `JSON.stringify({dbg:{cardW:document.documentElement.style.getPropertyValue("--cardW"),wrapTop:document.querySelector("#stageWrap").style.top,wrapH:document.querySelector("#stageWrap").style.height,infoTop:Math.round(document.querySelector("#info").getBoundingClientRect().top),topB:Math.round(document.querySelector("#top").getBoundingClientRect().bottom),slotW:document.querySelector(".slot").offsetWidth},w:innerWidth,h:innerHeight,filled:document.querySelectorAll('.slot .poster').length,over:document.documentElement.scrollWidth>innerWidth,meta:document.querySelector('#meta').textContent,plate:(()=>{const p=document.querySelector('.slot .plate');const a=document.querySelector('.slot .art');if(!p)return null;const r=p.getBoundingClientRect(),q=a.getBoundingClientRect();return {plateTop:Math.round(r.top-q.top),plateBottom:Math.round(q.bottom-r.bottom),artH:Math.round(q.height)}})()})` });
console.log(info.result.result.value);
const shot = await cdp('Page.captureScreenshot', { format: 'png' });
(await import('node:fs')).writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log('capture', out);
ws.close(); chrome.kill();
