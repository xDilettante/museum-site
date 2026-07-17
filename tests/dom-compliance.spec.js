import { expect, test } from '@playwright/test';

test.describe('Museum DOM rubric compliance', () => {
  test('reports the mandatory rubric self-assessment without console errors', async ({ page }) => {
    const messages = [];
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'info') messages.push(message.text());
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/');

    expect(messages.some((message) => (
      message.includes('Museum fixed self-assessment: 150/150 capped')
      && message.includes('Museum adaptive self-assessment: 144/150')
      && message.includes('Museum DOM self-assessment: 150/150 mandatory points')
      && message.includes('Welcome slider: 24/24')
      && message.includes('Interactive map: 12/12')
    ))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('serves a valid crawler policy from the production public directory', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.ok()).toBe(true);
    expect(await response.text()).toBe('User-agent: *\nAllow: /\n');
  });

  test('exposes the supplemental video play state as an accessible toggle', async ({ page }) => {
    await page.route('https://www.youtube-nocookie.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>YouTube test stub</title>',
      });
    });
    await page.goto('/');
    const button = page.locator('.video-slide:not([hidden]) .video-slide__button').first();

    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAttribute('aria-label', /^Pause /);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(button).toHaveAttribute('aria-label', /^Play /);
  });
});
