import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH);
const server = spawn('python3', ['-m', 'http.server', '8766', '--bind', '127.0.0.1'], { cwd: new URL('.', import.meta.url).pathname, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.error(e.message));
  await page.goto('http://127.0.0.1:8766/public/avatar.html');
  await page.waitForFunction('window.READY === true', null, { timeout: 60000 });
  const png = await page.evaluate(() => window.PNG);
  writeFileSync(process.argv[2], Buffer.from(png.split(',')[1], 'base64'));
} finally { await browser.close(); server.kill(); }
