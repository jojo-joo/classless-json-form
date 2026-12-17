import { spawn } from 'node:child_process';

const CDP = 'http://127.0.0.1:9224';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PROFILE = 'C:/Users/Administrator/AppData/Local/Temp/cjf-chrome-gapq';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9224', `--user-data-dir=${PROFILE}`, 'about:blank'
], { stdio: 'ignore' });

let version;
for (let i = 0; i < 60; i++) {
  try {
    const res = await fetch(CDP + '/json/version');
    if (res.ok) { version = await res.json(); break; }
  } catch {}
  await sleep(200);
}

let id = 0;
const pending = new Map();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id); pending.delete(m.id);
    m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const msg = { id: ++id, method, params };
  if (sessionId) msg.sessionId = sessionId;
  pending.set(msg.id, { resolve, reject });
  ws.send(JSON.stringify(msg));
});

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);
await send('Page.navigate', { url: 'file:///C:/home/work/github/classless-json-form/example/demo_material/index.html' }, sessionId);
await sleep(700);

const r = await send('Runtime.evaluate', {
  returnByValue: true,
  expression: `(() => {
    const group = document.querySelector('[data-layout=categorization]');
    const details = [...group.querySelectorAll(':scope > details')];
    const out = details.map((d, i) => {
      const s = d.querySelector(':scope > summary');
      const sr = s.getBoundingClientRect();
      const dr = d.getBoundingClientRect();
      const scs = getComputedStyle(s);
      const dcs = getComputedStyle(d);
      return {
        i,
        name: s.textContent,
        open: d.open,
        summary: {top: +sr.top.toFixed(1), bottom: +sr.bottom.toFixed(1), h: +sr.height.toFixed(1), marginTop: scs.marginTop, marginBottom: scs.marginBottom, padding: scs.padding, lineHeight: scs.lineHeight, fontSize: scs.fontSize},
        details: {top: +dr.top.toFixed(1), bottom: +dr.bottom.toFixed(1), h: +dr.height.toFixed(1), marginTop: dcs.marginTop, marginBottom: dcs.marginBottom},
        gapFromPrevSummary: i ? +(sr.top - details[i-1].querySelector(':scope > summary').getBoundingClientRect().bottom).toFixed(1) : null,
        gapFromPrevDetails: i ? +(dr.top - details[i-1].getBoundingClientRect().bottom).toFixed(1) : null
      };
    });
    return JSON.stringify(out, null, 1);
  })()`
}, sessionId);
console.log(r.result.value);

await send('Target.closeTarget', { targetId });
ws.close();
chrome.kill();
