// Usage:
//   node render.mjs stills <outDir> <t1,t2,...> [scale]
//   node render.mjs video <out.mp4> [fps] [scale]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(require_path());
function require_path() { return process.env.PW_PATH || 'playwright'; }
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [mode, out, arg3, arg4] = process.argv.slice(2);
const PORT = Number(process.env.PORT || 8765);

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: new URL('.', import.meta.url).pathname, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
page.on('pageerror', e => console.error('[pageerror]', e.message));
const scale = mode === 'stills' ? (arg4 || '0.5') : (arg4 || '1');
await page.goto(`http://127.0.0.1:${PORT}/public/index.html?scale=${scale}&ep=${process.env.EP || '1'}`);
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });

const grab = async t => Buffer.from((await page.evaluate(t => window.renderFrame(t), t)).split(',')[1], 'base64');

try {
  if (mode === 'stills') {
    mkdirSync(out, { recursive: true });
    const times = arg3 === 'mid'
      ? (await page.evaluate(() => window.SHOTS)).map(([a, b]) => +(a + (b - a) * 0.6).toFixed(2))
      : arg3.split(',').map(Number);
    for (const t of times) {
      const t0 = Date.now();
      writeFileSync(join(out, `f_${String(t.toFixed(2)).padStart(6, "0")}.jpg`), await grab(t));
      console.log('frame', t, Date.now() - t0, 'ms');
    }
  } else {
    const fps = Number(arg3 || 30);
    const total = Number(process.env.TOTAL || 150);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(total * fps);
    const first = Math.round(Number(process.env.START || 0) * fps);
    const t0 = Date.now();
    for (let i = first; i < n; i++) {
      const buf = await grab(i / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
} finally {
  await browser.close();
  server.kill();
}
