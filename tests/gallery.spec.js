import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.describe('Museum Gallery section', () => {
  test('matches the three-column desktop geometry and loads official images', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 2200 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const gallery = page.locator('#gallery');
    await gallery.scrollIntoViewIfNeeded();
    const images = gallery.locator('.gallery__item img');

    await expect(gallery).toBeVisible();
    await expect(images).toHaveCount(15);
    await expect(gallery.locator('.gallery__column')).toHaveCount(3);
    await expect(gallery.locator('.gallery__item.is-visible')).toHaveCount(15);
    await expect.poll(() => images.evaluateAll((elements) => elements.every((image) => image.complete)))
      .toBe(true);
    expect(await images.evaluateAll((elements) => elements.every((image) => image.naturalWidth > 0)))
      .toBe(true);

    const geometry = await gallery.evaluate((element) => {
      const section = element.getBoundingClientRect();
      const columns = [...element.querySelectorAll('.gallery__column')].map((column) => {
        const box = column.getBoundingClientRect();
        const firstImage = column.querySelector('img').getBoundingClientRect();
        return {
          x: box.x,
          width: box.width,
          firstImageY: firstImage.y - section.y,
          firstImageWidth: firstImage.width,
        };
      });
      return { height: section.height, columns };
    });

    expect(geometry).toEqual({
      height: 2200,
      columns: [
        { x: 240, width: 456, firstImageY: 290, firstImageWidth: 456 },
        { x: 732, width: 456, firstImageY: 240, firstImageWidth: 456 },
        { x: 1224, width: 456, firstImageY: 290, firstImageWidth: 456 },
      ],
    });

    const overflow = await gallery.evaluate(
      (element) => element.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await mkdir('test-results/artifacts', { recursive: true });
    await gallery.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/gallery-1920.png',
      scale: 'css',
    });

    await page.setViewportSize({ width: 1920, height: 3592 });
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#video').offsetTop));
    await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/video-gallery-1920.png',
      scale: 'css',
    });
  });

  test('replays the reveal animation after leaving and re-entering the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');

    const firstItem = page.locator('.gallery__item').first();
    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/is-visible/);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(firstItem).not.toHaveClass(/is-visible/);

    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/is-visible/);
    await expect.poll(() => firstItem.evaluate((element) => getComputedStyle(element).opacity))
      .toBe('1');
    expect(await firstItem.evaluate((element) => getComputedStyle(element).transitionDuration))
      .not.toBe('0s');
  });

  test('replays the reveal after a reload when the page is already at the gallery', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');

    const firstItem = page.locator('.gallery__item').first();
    await firstItem.scrollIntoViewIfNeeded();
    await expect(firstItem).toHaveClass(/is-visible/);

    await page.reload();
    await expect(page.locator('.gallery__item').first()).toHaveClass(/is-visible/);
  });

  test('shows images immediately without transitions under reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const items = page.locator('.gallery__item');
    await expect(items.first()).toHaveClass(/is-visible/);
    await expect(page.locator('.gallery__item.is-visible')).toHaveCount(15);
    const reducedDuration = await items.first().evaluate(
      (element) => parseFloat(getComputedStyle(element).transitionDuration),
    );
    expect(reducedDuration).toBeLessThan(0.05);
    await expect.poll(() => items.first().evaluate((element) => getComputedStyle(element).opacity))
      .toBe('1');
  });
});
