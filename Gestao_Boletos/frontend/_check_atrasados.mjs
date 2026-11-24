import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: 'C:\\Users\\guilherme.barbosa\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));

await page.goto('http://localhost:5173/login');
await page.fill('input[type="email"]', 'admin@boletos.com');
await page.fill('input[type="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForTimeout(2000);

await page.goto('http://localhost:5173/dashboard');
await page.waitForTimeout(2000);

await page.click('text=Fora do Prazo');
await page.waitForTimeout(1500);

await page.screenshot({ path: 'ss_atrasados.png', fullPage: false });

await browser.close();
