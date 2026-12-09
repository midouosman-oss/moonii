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

  // Test invalid date 31/02/2026 formats but validates on submit
  await dateInput.fill('');
  for (const d of '31022026') {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }
  const invalidValue = await dateInput.inputValue();
  console.log(`DATE TEST: invalid date 31022026 → "${invalidValue}"`);
  expect(invalidValue).toBe('31/02/2026');

  // Test future date rejection on next
  await dateInput.fill('');
  const today = new Date();
  const futureYear = today.getFullYear() + 1;
  const futureDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${futureYear}`;
  const futureDigits = String(today.getDate()).padStart(2, '0') + String(today.getMonth() + 1).padStart(2, '0') + String(futureYear);
  for (const d of futureDigits) {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }
  const futureValue = await dateInput.inputValue();
  console.log(`DATE TEST: future date → "${futureValue}"`);
  expect(futureValue).toBe(futureDate);

  await page.locator('text=Continue').first().click();
  await expect(page.locator('text=Enter a valid date in DD/MM/YYYY format. It cannot be in the future.').first()).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();
  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});

test('Full onboarding flow: all 7 steps → Finish → completion screen', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  await page.goto(`${BASE_URL}/onboarding?authenticated=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });

  // Step 1: Period - enter date
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  await dateInput.click();
  for (const d of '07122026') {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 2: Help - select option
  await page.locator('text=Managing symptoms').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 3: Conditions - select Endometriosis
  await page.locator('text=Endometriosis').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 4: Dietary - select option
  await page.locator('text=Vegetarian').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 5: Age - select option
  await page.locator('text=18–25').first().click();
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 6: Location - type region
  await page.locator('input[placeholder*="India"]').first().fill('India');
  await page.waitForTimeout(200);
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Step 7: Notifications - last step, button should say Finish
  const finishButton = page.locator('text=Finish').first();
  await finishButton.waitFor({ state: 'visible', timeout: 5000 });
  const buttonText = await finishButton.textContent();
  console.log(`BUTTON TEST: last step button = "${buttonText}"`);
  expect(buttonText).toContain('Finish');

  // Click Finish - should show "Your Moonii is ready" completion screen
  await finishButton.click();
  await page.waitForTimeout(1000);

  const completionTitle = await page.locator('text=Your Moonii is ready').first().textContent().catch(() => '');
  console.log(`COMPLETION SCREEN: "${completionTitle}"`);
  expect(completionTitle).toContain('Your Moonii is ready');

  const goHomeButton = page.locator('text=Go to Home').first();
  await goHomeButton.waitFor({ state: 'visible', timeout: 5000 });
  console.log('COMPLETION SCREEN: Go to Home button visible');

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});

test('Invalid date rejected on Next (31/02/2026)', async ({ page }) => {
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

  // Type 31/02/2026 (invalid date)
  for (const d of '31022026') {
    await dateInput.type(d, { delay: 30 });
    await page.waitForTimeout(20);
  }

  // Click Continue - should show date error, not advance
  await page.locator('text=Continue').first().click();
  await page.waitForTimeout(500);

  // Check we're still on step 1 (date error shown)
  await expect(page.locator('text=Enter a valid date in DD/MM/YYYY format. It cannot be in the future.').first()).toBeVisible();
  await expect(page.locator('text=1/7').first()).toBeVisible();

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});
