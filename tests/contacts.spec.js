import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.describe('Museum Contacts section', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 963 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
  });

  test('matches desktop geometry and initializes an interactive map', async ({ page }) => {
    const contacts = page.locator('#contacts');
    const map = contacts.locator('[data-map]');
    await contacts.scrollIntoViewIfNeeded();

    await expect(contacts.getByRole('heading', { name: 'Contacts' })).toBeVisible();
    await expect(contacts.locator('a[href^="tel:"]')).toHaveAttribute('href', 'tel:+330140205050');
    await expect(contacts.locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:info@louvre.fr');
    await expect(map).toHaveAttribute('data-map-ready', 'true');
    await expect(map.locator('.leaflet-marker-icon')).toHaveCount(5);

    const geometry = await contacts.evaluate((element) => {
      const section = element.getBoundingClientRect();
      const mapBox = element.querySelector('[data-map]').getBoundingClientRect();
      return {
        height: section.height,
        map: {
          x: mapBox.x,
          y: mapBox.y - section.y,
          width: mapBox.width,
          height: mapBox.height,
        },
      };
    });

    expect(geometry).toEqual({
      height: 963,
      map: { x: 720, y: 268, width: 960, height: 620 },
    });

    await mkdir('test-results/artifacts', { recursive: true });
    await expect.poll(() => map.locator('.leaflet-tile-loaded').count(), { timeout: 10_000 })
      .toBeGreaterThan(0);
    await contacts.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/contacts-1920.png',
      scale: 'css',
    });

    const zoomBefore = await map.getAttribute('data-map-zoom');
    await map.getByRole('button', { name: 'Zoom in' }).click();
    await expect(map).not.toHaveAttribute('data-map-zoom', zoomBefore);
  });

  test('is keyboard operable and does not overflow the minimum viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const map = page.locator('[data-map]');
    await map.scrollIntoViewIfNeeded();
    await expect(map).toHaveAttribute('data-map-ready', 'true');

    await map.focus();
    await page.keyboard.press('+');
    expect(await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )).toBe(true);
  });

  test('does not throw when external tiles are unavailable', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
    await page.reload();
    const map = page.locator('[data-map]');
    await map.scrollIntoViewIfNeeded();
    await expect(map).toHaveAttribute('data-map-ready', 'true');
    await expect(map.locator('.leaflet-marker-icon')).toHaveCount(5);
    expect(errors).toEqual([]);
  });
});
