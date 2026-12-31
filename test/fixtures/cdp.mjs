// Trình điều khiển Chrome/Edge Headless qua Chrome DevTools Protocol (CDP).
// Không cần gói ngoài: dùng WebSocket + fetch có sẵn trong Node >= 22.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

export function findBrowser() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = process.platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      ]
    : process.platform === 'win32'
      ? [
          path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.PROGRAMFILES || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

export async function launchBrowser({ width = 1440, height = 960 } = {}) {
  const bin = findBrowser();
  if (!bin) throw new Error('Không tìm thấy Chrome/Edge. Đặt biến môi trường CHROME_PATH để chỉ định.');

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'web-e2e-chrome-'));
  const proc = spawn(bin, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${width},${height}`,
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsBrowserUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error(`Timeout chờ Chrome khởi động:\n${buf}`)), 15000);
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome thoát sớm (${code}):\n${buf}`)); });
  });

  const debugBase = wsBrowserUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*/, '');
  const targets = await (await fetch(`${debugBase}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || await (await fetch(`${debugBase}/json/new?about:blank`, { method: 'PUT' })).json();

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  const pageErrors = [];
  const consoleErrors = [];
  const dialogs = [];
  let dialogAccept = true;

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      msg.error ? p.reject(new Error(`${p.method}: ${msg.error.message}`)) : p.resolve(msg.result);
    } else if (msg.method) {
      for (const fn of listeners.get(msg.method) || []) fn(msg.params);
    }
  });

  function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, method });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  function on(method, fn) {
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
    return () => listeners.get(method)?.delete(fn);
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails;
    pageErrors.push(d.exception?.description || d.text || JSON.stringify(d));
  });
  on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
  });
  on('Page.javascriptDialogOpening', (p) => {
    dialogs.push({ type: p.type, message: p.message });
    send('Page.handleJavaScriptDialog', { accept: dialogAccept }).catch(() => {});
  });

  async function evaluate(fnOrExpr, ...args) {
    const expression = typeof fnOrExpr === 'function'
      ? `(${fnOrExpr.toString()})(${args.map((a) => JSON.stringify(a)).join(',')})`
      : fnOrExpr;
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'Evaluate error');
    }
    return r.result?.value;
  }

  async function waitFor(predicateFn, { timeout = 15000, interval = 100, label = 'condition', args = [] } = {}) {
    const end = Date.now() + timeout;
    let lastErr;
    for (;;) {
      try {
        const val = await evaluate(predicateFn, ...args);
        if (val) return val;
      } catch (e) { lastErr = e; }
      if (Date.now() > end) throw new Error(`Timeout chờ ${label} (${timeout}ms)${lastErr ? `: ${lastErr.message}` : ''}`);
      await new Promise((r) => setTimeout(r, interval));
    }
  }

  async function goto(url) {
    const loaded = new Promise((resolve) => {
      const done = () => { offLoad(); offHash(); resolve(); };
      const offLoad = on('Page.loadEventFired', done);
      const offHash = on('Page.navigatedWithinDocument', done);
    });
    await send('Page.navigate', { url });
    await Promise.race([loaded, new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout tải ${url}`)), 15000))]);
  }

  async function click(selector) {
    await waitFor((sel) => !!document.querySelector(sel), { args: [selector], label: `selector ${selector}` });
    const ok = await evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      el.click();
      return true;
    }, selector);
    if (!ok) throw new Error(`Không click được ${selector}`);
  }

  async function fill(selector, value) {
    await waitFor((sel) => !!document.querySelector(sel), { args: [selector], label: `input ${selector}` });
    await evaluate((sel, val) => {
      const el = document.querySelector(sel);
      el.focus();
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, selector, value);
  }

  async function select(selector, value) {
    await waitFor((sel, val) => {
      const el = document.querySelector(sel);
      return !!el && [...el.options].some((o) => o.value === val);
    }, { args: [selector, value], label: `select ${selector}=${value}` });
    await evaluate((sel, val) => {
      const el = document.querySelector(sel);
      el.value = val;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, selector, value);
  }

  async function pressKey(key) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
  }

  async function screenshot(filePath) {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
  }

  async function close() {
    try { ws.close(); } catch {}
    try { proc.kill(); } catch {}
    await new Promise((r) => setTimeout(r, 200));
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  return {
    send, on, evaluate, waitFor, goto, click, fill, select, pressKey, screenshot, close,
    pageErrors, consoleErrors, dialogs,
    setDialogAccept(v) { dialogAccept = v; },
  };
}
