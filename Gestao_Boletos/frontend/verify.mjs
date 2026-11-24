import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.setDefaultTimeout(15000);

const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(err.message));

// 1. Login page redirect
await page.goto('http://localhost:5173');
await page.waitForURL('**/login');
console.log('STEP 1: Redirected to /login OK');
await page.screenshot({ path: 'ss_login.png', fullPage: true });

// 2. Login
await page.fill('input[type="email"]', 'admin@boletos.com');
await page.fill('input[type="password"]', 'admin123');
await page.click('button[type="submit"]');
await page.waitForURL('http://localhost:5173/', { timeout: 10000 });
console.log('STEP 2: Login OK, redirected to /');
await page.screenshot({ path: 'ss_after_login.png', fullPage: true });

// 3. KPI cards
await page.waitForSelector('text=Concluidos', { timeout: 12000 }).catch(() =>
  page.waitForSelector('text=Conclu', { timeout: 5000 })
);
console.log('STEP 3: KPI cards visible OK');

// 4. Dashboard full render
await page.waitForTimeout(2500);
await page.screenshot({ path: 'ss_dashboard.png', fullPage: true });
console.log('STEP 4: Dashboard screenshot saved -> ss_dashboard.png');

// 5. Check elements
const totalClientes = await page.locator('text=Total de Clientes').first().isVisible();
const carteira1 = await page.locator('text=CARTEIRA 1').first().isVisible();
const charts = await page.locator('.recharts-wrapper').count();
console.log('STEP 5: Total de Clientes visible:', totalClientes);
console.log('STEP 5: CARTEIRA 1 visible:', carteira1);
console.log('STEP 5: Recharts charts on page:', charts);

// 6. Sidebar nav
const navItems = await page.locator('nav a').allTextContents();
console.log('STEP 6: Nav items:', navItems.join(' | '));

// 7. PROBE: navigate Clientes
await page.click('text=Clientes');
await page.waitForURL('**/clientes');
const h1 = await page.locator('h1').textContent();
console.log('STEP 7 probe: Clientes page h1:', h1);
await page.screenshot({ path: 'ss_clientes.png' });

// 8. Back to dashboard
await page.click('text=Dashboard');
await page.waitForURL('http://localhost:5173/');
console.log('STEP 8: Back to dashboard OK');

// 9. PROBE: month selector change
const monthInput = page.locator('input[type="month"]');
if (await monthInput.count() > 0) {
  await monthInput.fill('2026-04');
  await page.waitForTimeout(2000);
  console.log('STEP 9 probe: Month changed to 2026-04');
  await page.screenshot({ path: 'ss_month_2026_04.png', fullPage: true });
}

// 10. PROBE: logout
await page.click('text=Sair');
await page.waitForURL('**/login');
console.log('STEP 10 probe: Logout -> back to /login OK');

console.log('\nConsole errors during session:', errors.length > 0 ? errors.join('\n') : 'none');
await browser.close();
