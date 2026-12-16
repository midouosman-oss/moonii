const { test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

const BASE_URL = 'http://localhost:8081';

const TITLES = [
  'Understanding Your Four Phases',
  'Moving Gently Through Your Period',
  'Follicular Phase: Riding the Rising Energy',
  'Ovulation: What You Might Notice',
  'Luteal Phase: Taking Care of the Wind-Down',
  'Sleep Across Your Cycle',
  'Eating With Your Phases',
  'Mood, PMS and the Days Before Your Period',
  'Cycle Tracking Basics: Start Where You Are',
  'When to See a Doctor',
];

// Same 7-step onboarding as onboarding-flow.spec.js; lands on Home.
async function completeOnboarding(page) {
  await page.goto(`${BASE_URL}/onboarding`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await dateInput.click();
  for (const d of '07122026') {
    await dateInput.type(d, { delay: 25 });
  }
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Managing symptoms').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Endometriosis').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=Vegetarian').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('text=18–24').first().click();
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  await page.locator('input[placeholder*="India"]').first().fill('India');
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(400);
  const finish = page.locator('text=Finish').first();
  await finish.waitFor({ state: 'visible', timeout: 5000 });
  await finish.click();
  await page.waitForTimeout(800);
  const goHome = page.locator('text=Go to Home').first();
  await goHome.waitFor({ state: 'visible', timeout: 5000 });
  await goHome.click();
  await page.waitForTimeout(1200);
}

// F11 (owner decision, 14 Dec 2026): the 10 articles are drafts that have
// not been approved for publication. They stay in data/articles.ts, but
// Community shows "Articles coming soon" and no draft is reachable, by list
// or by direct link, until its slug is in APPROVED_ARTICLE_SLUGS.
// (The previous version of this test asserted the opposite; it was written
// with the unapproved articles and is not evidence of product approval.)
const SLUGS = [
  'understanding-your-four-phases',
  'when-to-see-a-doctor',
];

test('Community shows "Articles coming soon" and no unapproved article', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));
  await completeOnboarding(page);

  await page.goto(`${BASE_URL}/community`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  await expect(page.getByTestId('community-coming-soon')).toBeVisible();
  await expect(page.locator('text=Articles coming soon').first()).toBeVisible();
  for (const title of TITLES) {
    await expect(page.locator(`text=${title}`)).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('Direct links to unapproved articles render the coming-soon state, not the draft', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));
  await completeOnboarding(page);
  for (const slug of SLUGS) {
    await page.goto(`${BASE_URL}/article?id=${slug}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    await expect(page.getByTestId('article-unavailable')).toBeVisible();
    await expect(page.locator('text=Your cycle is not one long stretch')).toHaveCount(0);
    await expect(page.locator('text=Your periods suddenly change')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
