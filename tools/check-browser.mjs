/**
 * Click through a running Kuya at phone size. Reads only: it saves no products and uses no photo allowance.
 *   npm run check:browser -- [address] [folder for screenshots]
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [address = 'http://localhost:8787', folder] = process.argv.slice(2);
let playwright;
try { playwright = createRequire(import.meta.url)('playwright'); } catch {
  console.error('This check needs Playwright. Install it once:\n  npm install --no-save playwright\n  npx playwright install chromium');
  process.exit(2);
}
if (folder) mkdirSync(folder, { recursive: true });
const browser = await playwright.chromium.launch();
const page = await (await browser.newContext({ ...playwright.devices['iPhone 13'] })).newPage();
page.setDefaultTimeout(15000);
const crashes = [];
page.on('pageerror', (e) => crashes.push(e.message));
let failed = 0;
let n = 0;
const step = async (name, run) => {
  try { await run(); console.log('PASS', name); } catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); }
  if (folder) await page.screenshot({ path: join(folder, `${++n}.png`) });
};
const tab = (name) => page.getByRole('tab', { name }).click();

await step('opens on the scan screen', async () => { await page.goto(address); await page.getByText('Scan a barcode').waitFor(); });
await step('explains an incomplete barcode', async () => {
  await page.getByLabel('Barcode number').fill('9352042000327');
  await page.getByText('Look it up').click();
  await page.getByText(/isn’t a complete barcode/).waitFor();
});
await step('remembers an allergen', async () => { await tab(/You/); await page.getByLabel('Milk', { exact: true }).click(); });
await step('suggests products while typing', async () => {
  await tab(/Search/);
  await page.getByPlaceholder('Name, brand or barcode').fill('tim');
  await page.getByRole('button', { name: /Tim Tam.*Score/i }).first().waitFor();
});
await step('warns about the allergen on the product', async () => {
  await page.getByRole('button', { name: /Tim Tam.*Score/i }).first().click();
  await page.getByText(/^Contains milk/).waitFor();
});
await step('explains the score', async () => { await page.getByText('Show how nutrition was worked out').click(); await page.getByText('Points against').first().waitFor(); });
await step('does not scroll sideways', async () => {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (extra > 0) throw new Error(`${extra} px too wide`);
});
await step('has no crashes', async () => { if (crashes.length) throw new Error(crashes.join('; ')); });
await browser.close();
process.exit(failed ? 1 : 0);
