import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.join(__dirname, 'temporary screenshots');

if (!fs.existsSync(screenshotsDir)) {
  fs.mkdirSync(screenshotsDir, { recursive: true });
}

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || 'scroll';
const stepPx = parseInt(process.argv[4] || '600');   // px per step
const waitMs = parseInt(process.argv[5] || '600');    // ms to wait after each scroll (for animations)

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

// Let page fully render before starting
await new Promise(r => setTimeout(r, 1200));

const totalHeight = await page.evaluate(() => document.body.scrollHeight);
console.log(`Page height: ${totalHeight}px — steps of ${stepPx}px — wait ${waitMs}ms each`);

// Find next available screenshot number
const existing = fs.readdirSync(screenshotsDir).filter(f => f.endsWith('.png'));
const numbers = existing.map(f => parseInt(f.match(/^screenshot-(\d+)/)?.[1] || '0')).filter(n => !isNaN(n));
let nextNum = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;

let scrollY = 0;
let step = 0;

while (scrollY <= totalHeight) {
  await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), scrollY);
  await new Promise(r => setTimeout(r, waitMs));

  const filename = `screenshot-${nextNum}-${label}-${String(step).padStart(3, '0')}-y${scrollY}.png`;
  const outputPath = path.join(screenshotsDir, filename);
  await page.screenshot({ path: outputPath });
  console.log(`  ✓ ${filename}`);

  nextNum++;
  step++;
  scrollY += stepPx;
}

await browser.close();
console.log(`\nDone — ${step} screenshots saved to ./temporary screenshots/`);
