import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const waitForIdle = async (slider) => {
  await expect(slider).toHaveAttribute('data-state', 'idle');
};

test.describe('Welcome carousel', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
  });

  test('exposes five official slides and synchronized accessible controls', async ({ page }) => {
    const slider = page.locator('.welcome-slider');
    const originals = slider.locator('.welcome-slider__slide:not([data-clone])');

    await expect(originals).toHaveCount(5);
    await expect(slider.locator('[data-clone]')).toHaveCount(2);
    expect(await slider.locator('[data-clone] img').evaluateAll((images) => images.every(
      (image) => !image.hasAttribute('srcset') && image.currentSrc === image.src,
    ))).toBe(true);
    await expect(originals.locator('img')).toHaveCount(5);
    await expect(originals.first().locator('img')).toHaveAttribute('fetchpriority', 'high');
    await expect(originals.first().locator('img')).toHaveAttribute('srcset', /1-420\.webp 420w/);
    await expect(originals.nth(1).locator('img')).toHaveAttribute('loading', 'lazy');
    expect(await originals.locator('img').evaluateAll((images) => images.every(
      (image) => image.getAttribute('width') === '1000'
        && image.getAttribute('height') === '750'
        && image.alt.length > 0,
    ))).toBe(true);
    await expect(slider.locator('[data-welcome-current]')).toHaveText('01');
    await expect(slider.locator('.welcome-slider__bullets [aria-current="true"]'))
      .toHaveAttribute('aria-label', 'Slide 1');
    await expect(slider.locator('.welcome-slider__slide:not([data-clone])[aria-hidden="false"]'))
      .toHaveCount(1);
  });

  test('cycles with arrows, bullets, and keyboard while keeping one active slide', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const slider = page.locator('.welcome-slider');
    const current = slider.locator('[data-welcome-current]');

    await slider.getByRole('button', { name: 'Next slide' }).click();
    await waitForIdle(slider);
    await expect(current).toHaveText('02');

    await slider.getByRole('button', { name: 'Slide 4' }).click();
    await waitForIdle(slider);
    await expect(current).toHaveText('04');

    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await waitForIdle(slider);
    await expect(current).toHaveText('05');

    await slider.getByRole('button', { name: 'Next slide' }).click();
    await waitForIdle(slider);
    await expect(current).toHaveText('01');
    await slider.getByRole('button', { name: 'Previous slide' }).click();
    await waitForIdle(slider);
    await expect(current).toHaveText('05');
    await expect(slider.locator('.welcome-slider__bullets [aria-current="true"]')).toHaveCount(1);
  });

  test('supports mouse and touch pointer swipes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const slider = page.locator('.welcome-slider');
    const viewport = slider.locator('.welcome-slider__viewport');
    const box = await viewport.boundingBox();

    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await waitForIdle(slider);
    await expect(slider.locator('[data-welcome-current]')).toHaveText('02');

    const touch = {
      pointerId: 42,
      pointerType: 'touch',
      isPrimary: true,
      bubbles: true,
    };
    await viewport.dispatchEvent('pointerdown', { ...touch, clientX: 200, clientY: 200 });
    await viewport.dispatchEvent('pointermove', { ...touch, clientX: 340, clientY: 200 });
    await viewport.dispatchEvent('pointerup', { ...touch, clientX: 340, clientY: 200 });
    await waitForIdle(slider);
    await expect(slider.locator('[data-welcome-current]')).toHaveText('01');
  });

  test('coalesces rapid actions and always settles on a full slide', async ({ page }) => {
    const slider = page.locator('.welcome-slider');
    const next = slider.getByRole('button', { name: 'Next slide' });

    await next.evaluate((button) => {
      for (let index = 0; index < 13; index += 1) button.click();
    });
    await waitForIdle(slider);
    await expect(slider.locator('[data-welcome-current]')).toHaveText('04');
    await expect(slider.locator('.welcome-slider__bullets [aria-current="true"]')).toHaveCount(1);

    const alignment = await slider.evaluate((element) => {
      const viewport = element.querySelector('.welcome-slider__viewport');
      const track = element.querySelector('.welcome-slider__track');
      const matrix = new DOMMatrixReadOnly(getComputedStyle(track).transform);
      const ratio = Math.abs(matrix.m41) / viewport.clientWidth;
      return {
        delta: Math.abs(ratio - Math.round(ratio)),
        visibleWidth: viewport.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });
    expect(alignment.delta).toBeLessThan(0.01);
    expect(alignment.visibleWidth).toBeGreaterThan(0);
    expect(alignment.documentWidth).toBeLessThanOrEqual(alignment.clientWidth);
  });

  test('captures a deterministic second-slide visual state', async ({ page }) => {
    await mkdir('test-results/artifacts', { recursive: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const slider = page.locator('.welcome-slider');
    await slider.getByRole('button', { name: 'Next slide' }).click();
    await waitForIdle(slider);
    await page.locator('#welcome').screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/welcome-slide-2-1920.png',
      scale: 'css',
    });
  });
});
