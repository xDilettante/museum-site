import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.describe('Museum smoke', () => {
  test('renders Header and Welcome without console errors or desktop overflow', async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    await expect(page).toHaveTitle(/Louvre Museum/);
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('#welcome')).toBeVisible();
    await expect(page.locator('#welcome-title')).toContainText(/Welcome/i);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('#welcome h1')).toBeVisible();
    await expect(page.locator('.header__nav a')).toHaveCount(6);

    const renderingEnvironment = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      devicePixelRatio: window.devicePixelRatio,
      innerWidth: window.innerWidth,
      visualScale: window.visualViewport?.scale ?? 1,
    }));
    expect(renderingEnvironment).toEqual({
      clientWidth: 1920,
      devicePixelRatio: 1,
      innerWidth: 1920,
      visualScale: 1,
    });

    const targets = await page.locator('.header__nav a').evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    for (const target of targets) {
      await expect(page.locator(target)).toHaveCount(1);
    }

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);

    await mkdir('test-results/artifacts', { recursive: true });
    await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/header-welcome-1920.png',
      scale: 'css',
      clip: { x: 0, y: 0, width: 1920, height: 960 },
    });
  });

  test('does not overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');

    const fitsViewport = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(fitsViewport).toBe(true);
  });
});
