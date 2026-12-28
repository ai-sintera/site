import { expect, test } from '@playwright/test';

const expectedOrigin = new URL(
  process.env.PREVIEW_URL ?? 'http://127.0.0.1:4321',
).origin;

test('semantic shell, local assets, and keyboard navigation', async ({
  page,
}, testInfo) => {
  const externalRequests: string[] = [];
  const failedResponses: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      url.origin !== expectedOrigin
    ) {
      externalRequests.push(request.url());
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      failedResponses.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.goto('./', { waitUntil: 'networkidle' });
  await expect(page).toHaveTitle('Sintera');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toBeVisible();
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Sintera turns agent work into a verified engineering system.',
    }),
  ).toBeVisible();

  for (const image of await page.locator('img').all()) {
    await expect(image).toBeVisible();
    expect(
      await image.evaluate(
        (element) => (element as HTMLImageElement).naturalWidth,
      ),
    ).toBeGreaterThan(0);
  }

  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  const focusOutline = await skipLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(focusOutline.style).toBe('solid');
  expect(Number.parseFloat(focusOutline.width)).toBeGreaterThanOrEqual(3);

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator('#main-content')).toBeFocused();

  await page.getByRole('link', { name: 'Foundation', exact: true }).click();
  await expect(page).toHaveURL(/#foundation$/);
  await expect(
    page.getByRole('heading', {
      level: 2,
      name: 'A reproducible starting point.',
    }),
  ).toBeInViewport();

  expect(externalRequests).toEqual([]);
  expect(failedResponses).toEqual([]);

  const screenshot = testInfo.outputPath('shell.png');
  await page.screenshot({ path: screenshot, fullPage: true });
  await testInfo.attach('shell', {
    path: screenshot,
    contentType: 'image/png',
  });
});

test('page reflows without horizontal scrolling', async ({ page }) => {
  await page.goto('./');
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test('reduced motion disables smooth scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const behavior = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollBehavior,
  );
  expect(behavior).toBe('auto');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('content and native navigation remain available', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: 'Foundation', exact: true }).click();
    await expect(page).toHaveURL(/#foundation$/);
    await expect(
      page.getByRole('heading', {
        level: 2,
        name: 'A reproducible starting point.',
      }),
    ).toBeInViewport();
  });
});
