/**
 * Zero-dependency headless Chrome CDP visual & PWA audit script.
 * Requires Node 22+ (native WebSocket/fetch) and /usr/bin/google-chrome.
 *
 * Usage:
 *   node scripts/audit-ui.mjs --url http://localhost:3000 --out /tmp/speaq-audit --viewports mobile,desktop
 *   node scripts/audit-ui.mjs --html /path/to/mock.html --out /tmp/swatches --width 1280 --height 860
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[k] = true;
      } else {
        args[k] = next;
        i += 1;
      }
    }
  }
  return args;
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (e) => reject(e));
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {}
  }
}

async function waitForEndpoint(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

export async function launchChrome() {
  const chromeBin = process.env.CHROME_BIN || "/usr/bin/google-chrome";
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "speaq-cdp-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--hide-scrollbars",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const list = await waitForEndpoint(`http://127.0.0.1:${port}/json/list`, 12000);
  const target = list.find((t) => t.type === "page") || list[0];
  if (!target?.webSocketDebuggerUrl) {
    proc.kill("SIGKILL");
    throw new Error("No CDP page target found.");
  }
  const cdp = new CdpClient(target.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("DOM.enable");

  return {
    cdp,
    async close() {
      cdp.close();
      proc.kill("SIGKILL");
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    },
  };
}

export async function setViewport(cdp, { width, height, dpr = 1, mobile = false }) {
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
}

export async function evalJs(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.text || "JS evaluation failed");
  }
  return res.result?.value;
}

export async function capturePng(cdp, outPath, { fullPage = false } = {}) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const shot = await cdp.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: fullPage,
    fromSurface: true,
  });
  fs.writeFileSync(outPath, Buffer.from(shot.data, "base64"));
  return outPath;
}

export async function runDomPwaAudit(cdp) {
  return evalJs(
    cdp,
    `(() => {
      const vw = document.documentElement.clientWidth;
      const sw = document.documentElement.scrollWidth;
      const overflowPx = Math.max(0, sw - vw);
      const smallTargets = [];
      for (const el of document.querySelectorAll('button, a, [role="tab"], input, select')) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') continue;
        if (rect.height < 40 || rect.width < 40) {
          smallTargets.push({
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 32),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
          });
        }
      }
      const smallInputs = [];
      for (const el of document.querySelectorAll('input, textarea, select')) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 16) {
          smallInputs.push({ tag: el.tagName.toLowerCase(), fontSize: fs, placeholder: el.getAttribute('placeholder') || '' });
        }
      }
      const loadedFonts = Array.from(document.fonts || []).filter(f => f.status === 'loaded').map(f => f.family);
      return {
        viewportWidth: vw,
        scrollWidth: sw,
        overflowPx,
        smallTargetsCount: smallTargets.length,
        smallTargets: smallTargets.slice(0, 12),
        smallInputs,
        uniqueLoadedFonts: [...new Set(loadedFonts)],
      };
    })()`
  );
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isCli) {
  (async () => {
    const args = parseArgs(process.argv.slice(2));
    const outDir = args.out || "/tmp/speaq-audit";
    const width = Number(args.width || 1280);
    const height = Number(args.height || 860);
    const dpr = Number(args.dpr || (args.mobile ? 2 : 1));
    const mobile = Boolean(args.mobile);
    const fullPage = Boolean(args.full);

    const browser = await launchChrome();
    try {
      await setViewport(browser.cdp, { width, height, dpr, mobile });
      const targetUrl = args.html ? `file://${path.resolve(args.html)}` : args.url;
      if (!targetUrl) throw new Error("Provide --url or --html");
      await browser.cdp.send("Page.navigate", { url: targetUrl });
      await new Promise((r) => setTimeout(r, Number(args.wait || 1200)));
      const fileName = args.name || "shot.png";
      const outPath = path.join(outDir, fileName);
      await capturePng(browser.cdp, outPath, { fullPage });
      const audit = await runDomPwaAudit(browser.cdp);
      console.log(JSON.stringify({ outPath, audit }, null, 2));
    } finally {
      await browser.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
