// Lecture lancée sans geste (son refusé → muet), puis un vrai toucher sur la vidéo : le message doit partir.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
const tok = process.argv[2], port = 9378;
const chrome = spawn('/usr/bin/chromium', ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu',
  '--disable-blink-features=AutomationControlled', '--autoplay-policy=document-user-activation-required',
  '--user-data-dir=/tmp/setane-sound-profile', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);
const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const P = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (P.has(d.id)) { P.get(d.id)(d); P.delete(d.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
await cdp('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true });
await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S931U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' });
await cdp('Page.navigate', { url: 'https://hermes11.vps.webdock.cloud/setane/app/' }); await sleep(2500);
await ev(`localStorage.setItem('setane_tok','${tok}');localStorage.setItem('setane_tab','trace');localStorage.setItem('setane_inst_off','1');location.reload();1`);
await sleep(8000);
await ev(`document.querySelector('#btnWatch').click();1`);          // clic programmé : pas un geste
await sleep(5000);
console.log('avant le toucher :', await ev(`JSON.stringify({msg:document.querySelector('#pMsg').textContent,muted:document.querySelector('#pStage video').muted,t:+document.querySelector('#pStage video').currentTime.toFixed(1)})`));
for (const type of ['touchStart', 'touchEnd']) await cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 206, y: 460 }] });
await sleep(4000);
console.log('après le toucher :', await ev(`JSON.stringify({msg:document.querySelector('#pMsg').textContent,muted:document.querySelector('#pStage video').muted,t:+document.querySelector('#pStage video').currentTime.toFixed(1)})`));
ws.close(); chrome.kill();
