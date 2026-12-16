// Release journeys (Dec 2026): period start (F5), tip swap (F7), Daily Log
// status (D6), log sheet sliders (D8). Local-only mode against the Expo dev
// server started by playwright.config.js.
const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:8081';

function isoDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const LOGS = {
  [isoDaysAgo(5)]: { moods: ['calm'], notes: 'five days ago', updatedAt: '2026-01-01T00:00:00.000Z' },
  [isoDaysAgo(12)]: { moods: ['tired'], sleep: 'Poor', updatedAt: '2026-01-01T00:00:00.000Z' },
};

async function seed(page, lastPeriodDaysAgo, logs = LOGS) {
  await page.goto(`${BASE_URL}/discover`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([s, l]) => {
    localStorage.clear();
    localStorage.setItem('moonii:settings:local', JSON.stringify(s));
    localStorage.setItem('moonii:logs:local', JSON.stringify(l));
  }, [{ name: 'Test', region: '', language: 'en', country: 'TH', cycleLength: 28, periodLength: 5, lastPeriodStart: isoDaysAgo(lastPeriodDaysAgo), notificationsEnabled: false }, logs]);
}

test('F5: recording a period start resets the cycle and keeps every past log', async ({ page }) => {
  await seed(page, 20);
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('phase-position')).toContainText('Phase 4', { timeout: 30000 });

  await page.getByTestId('period-started').click();
  await expect(page.getByTestId('period-sheet')).toBeVisible();
  await page.getByTestId('period-offset-2').click();
  await page.getByTestId('period-confirm').click();

  await expect(page.getByTestId('phase-position')).toHaveText(/Phase 1 · Day 3 of 5/i);
  const stored = await page.evaluate(() => ({
    s: JSON.parse(localStorage.getItem('moonii:settings:local')),
    l: JSON.parse(localStorage.getItem('moonii:logs:local')),
  }));
  expect(stored.s.lastPeriodStart).toBe(isoDaysAgo(2));
  expect(stored.l).toEqual(LOGS);

  // Survives a reload.
  await page.reload();
  await expect(page.getByTestId('phase-position')).toHaveText(/Phase 1 · Day 3 of 5/i, { timeout: 30000 });
});

test('F5: the period sheet offers only today and the previous 7 days', async ({ page }) => {
  await seed(page, 20);
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('period-started').click({ timeout: 30000 });
  await expect(page.getByTestId('period-offset-0')).toBeVisible();
  await expect(page.getByTestId('period-offset-7')).toBeVisible();
  await expect(page.getByTestId('period-offset-8')).toHaveCount(0);
  // Cancel changes nothing.
  await page.getByRole('button', { name: 'Cancel' }).click();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('moonii:settings:local')));
  expect(s.lastPeriodStart).toBe(isoDaysAgo(20));
});

test('F7: swapping a tip changes it, matches on Pillars and survives a restart', async ({ page }) => {
  await seed(page, 8);
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  const nudge = page.getByTestId('tip-nudge-movement').first();
  await expect(nudge).toBeVisible({ timeout: 30000 });
  const before = await nudge.innerText();

  await page.getByTestId('swap-tip-movement').first().click();
  await expect(nudge).not.toHaveText(before);
  const after = await nudge.innerText();

  await page.goto(`${BASE_URL}/pillars`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('tip-nudge-movement').first()).toHaveText(after, { timeout: 30000 });

  await page.reload();
  await expect(page.getByTestId('tip-nudge-movement').first()).toHaveText(after, { timeout: 30000 });

  // Swapping through the whole pool never repeats a tip before all were seen.
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  const seen = new Set([before, after]);
  const sel = await page.evaluate(() => JSON.parse(localStorage.getItem('moonii:tip-selection')));
  const slot = Object.keys(sel.picks).find((k) => k.endsWith(':Movement'));
  expect(sel.picks[slot].seen.length).toBe(2);
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('swap-tip-movement').first().click();
    const text = await page.getByTestId('tip-nudge-movement').first().innerText();
    expect(seen.has(text)).toBe(false);
    seen.add(text);
  }
});

test('D5/D6/D8: rationale line, single Daily Log card with status, unset sliders', async ({ page }) => {
  await seed(page, 8, {});
  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('tip-why-mind').first()).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId('daily-log-status')).toHaveText(/NOT LOGGED YET/i);
  await expect(page.getByText('Pillars ›')).toHaveCount(0);

  await page.getByTestId('daily-log-cta').click();
  await page.getByText('Calm', { exact: true }).first().click();
  await page.getByTestId('daily-log-save').click();
  await expect(page.getByTestId('daily-log-status')).toHaveText(/LOGGED/i);
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('moonii:logs:local')));
  const today = Object.values(logs)[0];
  // Untouched sliders are not stored as a minimum value.
  expect(today.energy).toBeUndefined();
  expect(today.sleep).toBeUndefined();
  expect(today.moods).toEqual(['calm']);
});

test('B4/B5: report shows estimated dots only from tracking start to today, and the renamed metric', async ({ page }) => {
  await seed(page, 8);
  await page.goto(`${BASE_URL}/report`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Days with mood or sleep logged')).toBeVisible({ timeout: 30000 });
  const keys = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^="report-dot-"]')).map((el) => el.getAttribute('data-testid').slice('report-dot-'.length)));
  expect(keys.length).toBeGreaterThan(0);
  const today = isoDaysAgo(0);
  const start = isoDaysAgo(12); // earliest seeded log
  for (const k of keys) {
    expect(k <= today).toBe(true);
    expect(k >= start).toBe(true);
  }
});


test('B8: Download my data produces a JSON file with settings and logs', async ({ page }) => {
  await seed(page, 8);
  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' });
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.getByTestId('export-data').click({ timeout: 30000 }),
  ]);
  expect(download.suggestedFilename()).toMatch(/^moonii-data-\d{4}-\d{2}-\d{2}\.json$/);
  const fs = require('fs');
  const data = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(data.app).toBe('moonii');
  expect(data.cycleSettings.lastPeriodStart).toBe(isoDaysAgo(8));
  expect(Object.keys(data.dailyLogs).sort()).toEqual(Object.keys(LOGS).sort());
  // Internal sync fields are not exported.
  expect(Object.values(data.dailyLogs)[0].updatedAt).toBeUndefined();
});

test('B8: deleting (local-only mode) requires typing DELETE and clears device data', async ({ page }) => {
  await seed(page, 8);
  await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('delete-account').click({ timeout: 30000 });
  await expect(page.getByTestId('delete-confirm')).toBeDisabled();
  await page.getByTestId('delete-confirm-input').fill('delete');
  await page.getByTestId('delete-confirm').click();
  await page.waitForTimeout(1500);
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('moonii:settings') || k.startsWith('moonii:logs')));
  expect(left).toEqual([]);
});

test('B9: tips load per language, switch language, and stay translated when the tip file is unreachable', async ({ page }) => {
  const fetched = [];
  page.on('request', (r) => { const m = /\/tips\/([a-z]{2})\.json/.exec(r.url()); if (m) fetched.push(m[1]); });
  await seed(page, 8);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('moonii:settings:local'));
    s.language = 'ru';
    localStorage.setItem('moonii:settings:local', JSON.stringify(s));
  });
  await page.goto(`${BASE_URL}/pillars`, { waitUntil: 'domcontentloaded' });
  const nudge = page.getByTestId('tip-nudge-mind').first();
  await expect(nudge).toHaveText(/[А-Яа-яЁё]/, { timeout: 30000 });
  expect(fetched).toEqual(['ru']); // only the selected language was downloaded

  // Tip file unreachable (offline): the cached copy on the device is used.
  await page.route('**/tips/*.json', (route) => route.abort());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('tip-nudge-mind').first()).toHaveText(/[А-Яа-яЁё]/, { timeout: 30000 });
  await page.unroute('**/tips/*.json');

  // Switch to French: French file is fetched and shown.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('moonii:settings:local'));
    s.language = 'fr';
    localStorage.setItem('moonii:settings:local', JSON.stringify(s));
  });
  const frResponse = page.waitForResponse((r) => /\/tips\/fr\.json/.test(r.url()), { timeout: 30000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect((await frResponse).ok()).toBe(true);
  const fr = require('fs').readFileSync(require('path').join(__dirname, '..', 'public', 'tips', 'fr.json'), 'utf8');
  const shown = await page.getByTestId('tip-nudge-mind').first().innerText();
  await expect.poll(async () => fr.includes(JSON.stringify(await page.getByTestId('tip-nudge-mind').first().innerText()).slice(1, -1)), { timeout: 15000 }).toBe(true);
  expect(shown).not.toMatch(/[А-Яа-яЁё]/);
});
