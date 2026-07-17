import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const VIEWPORTS = [1600, 1440, 1280, 1024, 900, 768, 600, 500, 420, 390, 360, 320];

test.describe('Museum responsive constraints', () => {
  test('keeps every required viewport free of horizontal overflow', async ({ page }) => {
    const audit = [];
    await page.goto('/');

    for (const width of VIEWPORTS) {
      await page.setViewportSize({ width, height: 900 });
      const metrics = await page.evaluate(() => {
        const sectionIds = ['welcome', 'visiting', 'explore', 'video', 'gallery', 'tickets', 'contacts'];
        return {
          width: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          sections: Object.fromEntries(sectionIds.map((id) => {
            const element = document.getElementById(id);
            return [id, Math.round(element.getBoundingClientRect().height)];
          })),
          offenders: [...document.querySelectorAll('body *')]
            .filter((element) => {
              const box = element.getBoundingClientRect();
              return box.right > document.documentElement.clientWidth + 1 || box.left < -1;
            })
            .slice(0, 8)
            .map((element) => `${element.tagName.toLowerCase()}.${element.className}`),
        };
      });
      audit.push(metrics);
    }

    console.log(`RESPONSIVE_AUDIT ${JSON.stringify(audit)}`);
    audit.forEach((metrics) => {
      expect(metrics.scrollWidth, `overflow at ${metrics.width}px: ${metrics.offenders.join(', ')}`)
        .toBeLessThanOrEqual(metrics.width);
    });
  });

  test('switches grids at the documented control widths', async ({ page }) => {
    await page.goto('/');
    const cases = [
      { width: 1024, gallery: 3, visiting: 2 },
      { width: 768, gallery: 2, visiting: 2 },
      { width: 420, gallery: 2, visiting: 1 },
    ];

    for (const item of cases) {
      await page.setViewportSize({ width: item.width, height: 900 });
      const columns = await page.evaluate(() => ({
        gallery: getComputedStyle(document.querySelector('.gallery__columns'))
          .gridTemplateColumns.split(' ').length,
        visiting: getComputedStyle(document.querySelector('.visiting__grid'))
          .gridTemplateColumns.split(' ').length,
      }));
      expect(columns).toEqual({ gallery: item.gallery, visiting: item.visiting });
    }
  });

  test('opens and closes the accessible off-canvas navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto('/');
    const button = page.locator('.header__menu-button');
    const navigation = page.locator('#primary-navigation');

    await expect(button).toBeVisible();
    await expect(navigation).toHaveAttribute('aria-hidden', 'true');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(navigation).toHaveAttribute('data-state', 'open');
    await expect(navigation.getByRole('link', { name: 'Visiting' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();

    await button.click();
    await page.locator('#welcome').click({ position: { x: 900, y: 500 } });
    await expect(navigation).toHaveAttribute('data-state', 'closed');

    await page.setViewportSize({ width: 1025, height: 900 });
    await expect(button).toBeHidden();
    await expect(navigation).toHaveAttribute('aria-hidden', 'false');
  });

  test('keeps the Booking dialog within every adaptive viewport', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const width of [1024, 768, 420, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.getByRole('button', { name: 'Buy Now' }).click();
      const dialog = page.locator('dialog.booking');
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      )).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(dialog).not.toHaveAttribute('open', '');
    }
  });

  test('captures the official adaptive control widths', async ({ page }) => {
    await mkdir('test-results/artifacts', { recursive: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [1024, 768, 420]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await page.locator('#gallery').scrollIntoViewIfNeeded();
      await expect(page.locator('.gallery__item img').first()).toBeVisible();
      await page.locator('#contacts').scrollIntoViewIfNeeded();
      await expect(page.locator('[data-map]')).toHaveAttribute('data-map-ready', 'true');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
        fullPage: true,
        path: `test-results/artifacts/page-${width}.png`,
        scale: 'css',
      });
    }
  });
});
