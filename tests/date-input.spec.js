const { chromium, test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

test('Date validation: leap years, future dates, and empty input', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  await page.goto('http://localhost:8081/onboarding', { waitUntil: 'networkidle', timeout: 30000 });

  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  const continueButton = page.locator('text=Continue').first();
  const dateError = page.locator('text=Enter a valid date in DD/MM/YYYY format. It cannot be in the future.').first();

  async function typeDate(digits) {
    await dateInput.click();
    await dateInput.fill('');
    for (const d of digits) {
      await dateInput.type(d, { delay: 50 });
      await page.waitForTimeout(50);
    }
  }

  // 29/02/2024 is a valid leap day: no error, step advances to 2/7.
  await typeDate('29022024');
  expect(await dateInput.inputValue()).toBe('29/02/2024');
  await continueButton.click();
  await expect(page.locator('text=2/7').first()).toBeVisible();
  await expect(dateError).not.toBeVisible();

  // Refresh must restore the questionnaire rather than discard the answers.
  await page.reload({waitUntil:'networkidle'});
  await expect(page.locator('text=2/7').first()).toBeVisible();
  await page.getByTestId('onboarding-back').click();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await expect(dateInput).toHaveValue('29/02/2024');

  // 29/02/2025 is not a leap day: error shown, still on step 1.
  await typeDate('29022025');
  expect(await dateInput.inputValue()).toBe('29/02/2025');
  await continueButton.click();
  await expect(dateError).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();

  // A future date (tomorrow) is rejected the same way.
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const futureDigits = String(tomorrow.getDate()).padStart(2, '0') + String(tomorrow.getMonth() + 1).padStart(2, '0') + String(tomorrow.getFullYear());
  await typeDate(futureDigits);
  await continueButton.click();
  await expect(dateError).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();

  // Empty input shows the required-date message, not the generic invalid one.
  await dateInput.fill('');
  await continueButton.click();
  await expect(page.locator('text=Please enter the first day of your last period.').first()).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();

  // 31/02/2026 is impossible: error shown, still on step 1.
  await typeDate('31022026');
  expect(await dateInput.inputValue()).toBe('31/02/2026');
  await continueButton.click();
  await expect(dateError).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});
