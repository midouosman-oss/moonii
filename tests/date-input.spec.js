const { chromium, test, expect } = require('@playwright/test');

test.use({ ignoreHTTPSErrors: true });

test('Date input formats DD/MM/YYYY with automatic slashes', async ({ page }) => {
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  // Navigate to onboarding with authenticated=1 to bypass auth check
  await page.goto('http://localhost:8081/onboarding?authenticated=1', { waitUntil: 'networkidle', timeout: 30000 });
  console.log('HTTP Status: 200 (assumed)');
  console.log('Page title:', await page.title());

  // Find the date input field
  const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  await dateInput.waitFor({ state: 'visible', timeout: 10000 });

  // Focus the input
  await dateInput.click();

  // Type 07122026 one digit at a time
  const digits = '07122026';
  for (const d of digits) {
    await dateInput.type(d, { delay: 50 });
    await page.waitForTimeout(100);
    const value = await dateInput.inputValue();
    console.log(`After typing "${d}": value="${value}"`);
  }

  const finalValue = await dateInput.inputValue();
  console.log(`Final value: "${finalValue}"`);
  expect(finalValue).toBe('07/12/2026');

  // Test deletion
  await dateInput.press('Backspace');
  const afterDelete = await dateInput.inputValue();
  console.log(`After backspace: "${afterDelete}"`);

  // Test invalid date 31/02/2026
  await dateInput.fill('');
  for (const d of '31022026') {
    await dateInput.type(d, { delay: 50 });
    await page.waitForTimeout(50);
  }
  const invalidValue = await dateInput.inputValue();
  console.log(`Invalid date value: "${invalidValue}"`);
  expect(invalidValue).toBe('31/02/2026');

  console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
});
