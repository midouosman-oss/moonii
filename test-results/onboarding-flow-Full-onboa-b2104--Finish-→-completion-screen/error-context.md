# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: onboarding-flow.spec.js >> Full onboarding flow: all 7 steps → Finish → completion screen
- Location: tests/onboarding-flow.spec.js:69:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "Your Moonii is ready"
Received string:    ""
```

# Page snapshot

```yaml
- generic [ref=e10]:
  - generic [ref=e11]:
    - generic [ref=e12] [cursor=pointer]: 
    - generic [ref=e14] [cursor=pointer]: EN
    - generic [ref=e18]: 7/7
  - generic [ref=e22]:
    - generic [ref=e23]: Stay in the loop
    - generic [ref=e24]: moonii sends a gentle daily check-in — never more than one a day. You can turn this off anytime in Settings.
    - generic [ref=e25]:
      - generic [ref=e26] [cursor=pointer]: Yes, remind me — “How are you feeling today?”
      - generic [ref=e28] [cursor=pointer]: Not right now
  - generic [ref=e30]:
    - generic [ref=e31]: Please sign in before completing onboarding.
    - generic [active] [ref=e32] [cursor=pointer]: Finish
```

# Test source

```ts
  34  |   const cursorPos = await dateInput.evaluate(el => el.selectionStart);
  35  |   console.log(`DATE TEST: cursor position = ${cursorPos}`);
  36  | 
  37  |   // Test backspace deletion
  38  |   await dateInput.press('Backspace');
  39  |   const afterDelete = await dateInput.inputValue();
  40  |   console.log(`DATE TEST: after backspace → "${afterDelete}"`);
  41  | 
  42  |   // Test invalid date 31/02/2026 formats but validates on submit
  43  |   await dateInput.fill('');
  44  |   for (const d of '31022026') {
  45  |     await dateInput.type(d, { delay: 30 });
  46  |     await page.waitForTimeout(20);
  47  |   }
  48  |   const invalidValue = await dateInput.inputValue();
  49  |   console.log(`DATE TEST: invalid date 31022026 → "${invalidValue}"`);
  50  |   expect(invalidValue).toBe('31/02/2026');
  51  | 
  52  |   // Test future date rejection on next
  53  |   await dateInput.fill('');
  54  |   const today = new Date();
  55  |   const futureYear = today.getFullYear() + 1;
  56  |   const futureDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${futureYear}`;
  57  |   const futureDigits = String(today.getDate()).padStart(2, '0') + String(today.getMonth() + 1).padStart(2, '0') + String(futureYear);
  58  |   for (const d of futureDigits) {
  59  |     await dateInput.type(d, { delay: 30 });
  60  |     await page.waitForTimeout(20);
  61  |   }
  62  |   const futureValue = await dateInput.inputValue();
  63  |   console.log(`DATE TEST: future date → "${futureValue}"`);
  64  |   expect(futureValue).toBe(futureDate);
  65  | 
  66  |   console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
  67  | });
  68  | 
  69  | test('Full onboarding flow: all 7 steps → Finish → completion screen', async ({ page }) => {
  70  |   const errors = [];
  71  |   page.on('console', msg => {
  72  |     if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  73  |   });
  74  |   page.on('pageerror', err => {
  75  |     errors.push(`PAGE ERROR: ${err.message}`);
  76  |   });
  77  | 
  78  |   await page.goto(`${BASE_URL}/onboarding?authenticated=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  79  | 
  80  |   // Step 1: Period - enter date
  81  |   const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  82  |   await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  83  |   await dateInput.click();
  84  |   for (const d of '07122026') {
  85  |     await dateInput.type(d, { delay: 30 });
  86  |     await page.waitForTimeout(20);
  87  |   }
  88  |   await page.locator('text=Continue').first().click();
  89  |   await page.waitForTimeout(500);
  90  | 
  91  |   // Step 2: Help - select option
  92  |   await page.locator('text=Managing symptoms').first().click();
  93  |   await page.waitForTimeout(200);
  94  |   await page.locator('text=Continue').first().click();
  95  |   await page.waitForTimeout(500);
  96  | 
  97  |   // Step 3: Conditions - select Endometriosis
  98  |   await page.locator('text=Endometriosis').first().click();
  99  |   await page.waitForTimeout(200);
  100 |   await page.locator('text=Continue').first().click();
  101 |   await page.waitForTimeout(500);
  102 | 
  103 |   // Step 4: Dietary - select option
  104 |   await page.locator('text=Vegetarian').first().click();
  105 |   await page.waitForTimeout(200);
  106 |   await page.locator('text=Continue').first().click();
  107 |   await page.waitForTimeout(500);
  108 | 
  109 |   // Step 5: Age - select option
  110 |   await page.locator('text=18–25').first().click();
  111 |   await page.waitForTimeout(200);
  112 |   await page.locator('text=Continue').first().click();
  113 |   await page.waitForTimeout(500);
  114 | 
  115 |   // Step 6: Location - type region
  116 |   await page.locator('input[placeholder*="India"]').first().fill('India');
  117 |   await page.waitForTimeout(200);
  118 |   await page.locator('text=Continue').first().click();
  119 |   await page.waitForTimeout(500);
  120 | 
  121 |   // Step 7: Notifications - last step, button should say Finish
  122 |   const finishButton = page.locator('text=Finish').first();
  123 |   await finishButton.waitFor({ state: 'visible', timeout: 5000 });
  124 |   const buttonText = await finishButton.textContent();
  125 |   console.log(`BUTTON TEST: last step button = "${buttonText}"`);
  126 |   expect(buttonText).toContain('Finish');
  127 | 
  128 |   // Click Finish - should show "Your Moonii is ready" completion screen
  129 |   await finishButton.click();
  130 |   await page.waitForTimeout(1000);
  131 | 
  132 |   const completionTitle = await page.locator('text=Your Moonii is ready').first().textContent().catch(() => '');
  133 |   console.log(`COMPLETION SCREEN: "${completionTitle}"`);
> 134 |   expect(completionTitle).toContain('Your Moonii is ready');
      |                           ^ Error: expect(received).toContain(expected) // indexOf
  135 | 
  136 |   const goHomeButton = page.locator('text=Go to Home').first();
  137 |   await goHomeButton.waitFor({ state: 'visible', timeout: 5000 });
  138 |   console.log('COMPLETION SCREEN: Go to Home button visible');
  139 | 
  140 |   console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
  141 | });
  142 | 
  143 | test('Invalid date rejected on Next (31/02/2026)', async ({ page }) => {
  144 |   const errors = [];
  145 |   page.on('console', msg => {
  146 |     if (msg.type() === 'error') errors.push(`CONSOLE ERROR: ${msg.text()}`);
  147 |   });
  148 |   page.on('pageerror', err => {
  149 |     errors.push(`PAGE ERROR: ${err.message}`);
  150 |   });
  151 | 
  152 |   await page.goto(`${BASE_URL}/onboarding?authenticated=1`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  153 | 
  154 |   const dateInput = page.locator('input[placeholder="DD/MM/YYYY"]').first();
  155 |   await dateInput.waitFor({ state: 'visible', timeout: 10000 });
  156 |   await dateInput.click();
  157 | 
  158 |   // Type 31/02/2026 (invalid date)
  159 |   for (const d of '31022026') {
  160 |     await dateInput.type(d, { delay: 30 });
  161 |     await page.waitForTimeout(20);
  162 |   }
  163 | 
  164 |   // Click Continue - should show date error, not advance
  165 |   await page.locator('text=Continue').first().click();
  166 |   await page.waitForTimeout(500);
  167 | 
  168 |   // Check we're still on step 1 (date error shown)
  169 |   const dateErrorVisible = await page.locator('text=Enter a valid date').first().isVisible().catch(() => false);
  170 |   const stepCount = await page.locator('text=1/7').first().isVisible().catch(() => false);
  171 |   console.log(`INVALID DATE: error visible = ${dateErrorVisible}, still on step 1 = ${stepCount}`);
  172 | 
  173 |   console.log('Console errors:', errors.length > 0 ? errors.join('\n') : 'None');
  174 | });
  175 | 
```