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
  await page.locator('text=18–25').first().click();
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

test('Community lists all 10 articles instead of "Articles coming soon"', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));
  await completeOnboarding(page);

  await page.goto(`${BASE_URL}/community`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);

  await expect(page.locator('text=Articles coming soon')).toHaveCount(0);
  for (const title of TITLES) {
    await expect(page.locator(`text=${title}`).first()).toBeVisible();
  }
  // Phase/pillar tags are shown on the cards.
  await expect(page.locator('text=MENSTRUAL').first()).toBeVisible();
  await expect(page.locator('text=ALL PHASES').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('Opening an article shows the full text, disclaimer and next article', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push('PAGEERROR: ' + err.message));
  await completeOnboarding(page);

  await page.goto(`${BASE_URL}/community`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await page.locator('text=Understanding Your Four Phases').first().click();
  await page.waitForTimeout(1000);

  await expect(page).toHaveURL(/\/article\?id=understanding-your-four-phases/);
  await expect(
    page.locator('text=Your cycle is not one long stretch >> visible=true').first()
  ).toBeVisible();
  await expect(
    page.locator('text=This article shares general wellbeing information >> visible=true').first()
  ).toBeVisible();
  await expect(page.locator('text=NEXT ARTICLE >> visible=true').first()).toBeVisible();
  await expect(
    page.locator('text=Moving Gently Through Your Period >> visible=true').first()
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('When to See a Doctor renders its bullet list and disclaimer', async ({ page }) => {
  await completeOnboarding(page);
  await page.goto(`${BASE_URL}/article?id=when-to-see-a-doctor`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForTimeout(1000);
  await expect(page.locator('text=When to See a Doctor').first()).toBeVisible();
  await expect(
    page.locator('text=Your periods suddenly change').first()
  ).toBeVisible();
  await expect(
    page.locator('text=It is not medical advice').first()
  ).toBeVisible();
});
