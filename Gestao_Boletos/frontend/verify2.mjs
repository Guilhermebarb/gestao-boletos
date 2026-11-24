import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(20000);

const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(err.message));

// 1. Go to root - check what's there
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
const url1 = page.url();
const title = await page.title();
console.log('STEP 1: URL =', url1, '| title =', title);
await page.screenshot({ path: 'ss_root.png', fullPage: true });

// 2. Go directly to login
await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle' });
console.log('STEP 2: at /login, URL =', page.url());
const loginH1 = await page.locator('h1').textContent().catch(() => 'not found');
const emailInput = await page.locator('input[type="email"]').count();
console.log('STEP 2: h1 =', loginH1, '| email inputs =', emailInput);
await page.screenshot({ path: 'ss_login.png', fullPage: true });

// 3. Fill credentials and login
await page.fill('input[type="email"]', 'admin@boletos.com');
await page.fill('input[type="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForTimeout(4000);
const url3 = page.url();
console.log('STEP 3: After login URL =', url3);
await page.screenshot({ path: 'ss_post_login.png', fullPage: true });

// 4. Check dashboard content
await page.waitForTimeout(3000);
const allText = await page.locator('body').textContent();
console.log('STEP 4: Body snippet:', allText.slice(0, 300));
const charts = await page.locator('.recharts-wrapper').count();
console.log('STEP 4: Charts rendered:', charts);
await page.screenshot({ path: 'ss_dashboard.png', fullPage: true });

console.log('\nConsole errors:', errors.length ? errors.join('\n') : 'none');
await browser.close();
