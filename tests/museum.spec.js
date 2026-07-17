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

  test('renders a stable three-column Visiting grid at 1920px', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const visiting = page.locator('#visiting');
    const cards = visiting.locator('.visiting-card');
    const links = cards.locator('.visiting-card__link');
    const images = cards.locator('img');

    await expect(visiting).toBeVisible();
    await expect(cards).toHaveCount(6);
    await expect(cards.locator('h3')).toHaveCount(6);
    await expect(links).toHaveCount(6);
    await expect(images).toHaveCount(6);

    const expectedNames = [
      'Royal Palace',
      'Denon Wing',
      'Colonnade Perrault',
      'Greek Hall',
      'Mona Lisa',
      'Night Palace',
    ];

    for (let index = 0; index < expectedNames.length; index += 1) {
      await expect(cards.nth(index).locator('h3')).toHaveCount(1);
      await expect(cards.nth(index).locator('a')).toHaveCount(1);
      await expect(links.nth(index)).toHaveAccessibleName(new RegExp(expectedNames[index], 'i'));
      await expect(images.nth(index)).toHaveAttribute('alt', /\S+/);
    }

    const gridColumns = await visiting.locator('.visiting__grid').evaluate(
      (grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length,
    );
    expect(gridColumns).toBe(3);

    const cardBoxesBefore = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y: y + window.scrollY, width, height };
      }),
    );
    expect(cardBoxesBefore.slice(0, 3).map(({ y }) => y)).toEqual([
      cardBoxesBefore[0].y,
      cardBoxesBefore[0].y,
      cardBoxesBefore[0].y,
    ]);
    expect(new Set(cardBoxesBefore.slice(0, 3).map(({ x }) => x)).size).toBe(3);

    await links.first().hover();
    const cardBoxesAfter = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y: y + window.scrollY, width, height };
      }),
    );
    expect(cardBoxesAfter).toEqual(cardBoxesBefore);
    await page.mouse.move(0, 0);

    const visitingFitsViewport = await visiting.evaluate(
      (section) => section.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(visitingFitsViewport).toBe(true);

    await mkdir('test-results/artifacts', { recursive: true });
    await visiting.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/visiting-1920.png',
      scale: 'css',
    });
    await page.setViewportSize({ width: 1920, height: 2230 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/header-welcome-visiting-1920.png',
      scale: 'css',
      clip: { x: 0, y: 0, width: 1920, height: 2230 },
    });
  });

  test('renders and updates the Explore image comparison', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const explore = page.locator('#explore');
    const comparison = explore.locator('.explore-comparison');
    const range = comparison.locator('input[type="range"]');

    await expect(explore).toBeVisible();
    await expect(comparison.locator('img')).toHaveCount(2);
    await expect(range).toHaveAccessibleName(/compare the painting/i);
    await range.fill('35');
    await expect.poll(() => comparison.evaluate(
      (element) => element.style.getPropertyValue('--comparison-position'),
    )).toBe('35%');
    await range.fill('61.1');
    await range.blur();

    await mkdir('test-results/artifacts', { recursive: true });
    await explore.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/explore-1920.png',
      scale: 'css',
    });
  });
});
