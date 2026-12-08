const { chromium, test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

const BASE_URL = 'http://localhost:8081';

test('Date input formats DD/MM/YYYY with automatic slashes', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  await page.goto(`${BASE_URL}/onboarding?authenticated=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });

  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await dateInput.click();

  // Type 07122026 one digit at a time
  const digits = '07122026';
  for (const d of digits) {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }

  const finalValue = await dateInput.inputValue();
  console.log(`DATE TEST: typing 07122026 → "${finalValue}"`);
  expect(finalValue).toBe('07/12/2026');

  // Test cursor position remains usable
  const cursorPos = await dateInput.evaluate(el => el.selectionStart);
  console.log(`DATE TEST: cursor position = ${cursorPos}`);

  // Test backspace deletion
  await dateInput.press('Backspace');
  const afterDelete = await dateInput.inputValue();
  console.log(`DATE TEST: after backspace → "${afterDelete}"`);

  // Test invalid date 31/02/2026
  await dateInput.fill('');
  for (const d of '31022026') {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }
  const invalidValue = await dateInput.inputValue();
  console.log(`DATE TEST: invalid date 31022026 → "${invalidValue}"`);
  expect(invalidValue).toBe('31/02/2026');

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});

test('Footer button shows Finish on last step', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  await page.goto(`${BASE_URL}/onboarding?authenticated=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });

  // Fill date on step 1
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await dateInput.click();
  for (const d of '07122026') {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }

  // Click Continue to advance - step 1 → step 2
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 2 (help): select something, then Continue
  await page.locator('text=Managing symptoms').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 3 (conditions): select Endometriosis, then Continue
  await page.locator('text=Endometriosis').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 4 (dietary): select something, then Continue
  await page.locator('text=Vegetarian').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 5 (age): select something, then Continue
  await page.locator('text=18–25').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 6 (location): type something, then Continue
  await page.locator('input[placeholder*="India"]').first().fill('India');
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 7 (notifications, last step): button should say Finish
  const finishButton = page.locator('text=Finish').first();
  await finishButton.waitFor({ state: 'visible', timeout: 5000 });
  const buttonText = await finishButton.textContent();
  console.log(`BUTTON TEST: last step button text = "${buttonText}"`);
  expect(buttonText).toContain('Finish');

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});
