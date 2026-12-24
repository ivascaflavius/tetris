// pictures.mjs
// Redraws the cover and the icons from art/, with the game's own tiles.
import { chromium } from 'playwright';
import { serve } from './server.mjs';

const { base, close } = await serve();
const browser = await chromium.launch();
for (const [from, to, width, height] of [
  ['art/cover.html', 'art/cover.png', 1280, 640],
  ...[180, 192, 512].map((n) => ['art/icon.html', `icons/icon-${n}.png`, n, n]),
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(base + from);
  await page.waitForSelector('body[data-ready]', { state: 'attached' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: to });
}
await browser.close();
close();
