import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.describe('Museum Tickets section', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 893 });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
  });

  test('matches the desktop layout and loads the reference ticket artwork', async ({ page }) => {
    const tickets = page.locator('#tickets');
    await tickets.scrollIntoViewIfNeeded();

    await expect(tickets.getByRole('heading', { name: 'Buy tickets' })).toBeVisible();
    await expect(tickets.locator('input[type="radio"]')).toHaveCount(3);
    await expect(tickets.locator('input[type="number"]')).toHaveCount(2);

    const geometry = await tickets.evaluate((element) => {
      const section = element.getBoundingClientRect();
      const image = element.querySelector('.tickets__image').getBoundingClientRect();
      const type = element.querySelector('.tickets__types').getBoundingClientRect();
      const amount = element.querySelector('.tickets__amount').getBoundingClientRect();
      return {
        height: section.height,
        image: { x: image.x, y: image.y - section.y, width: image.width, height: image.height },
        typeX: type.x,
        amountX: amount.x,
      };
    });

    expect(geometry).toEqual({
      height: 893,
      image: { x: 240, y: 268, width: 720, height: 550 },
      typeX: 1020,
      amountX: 1530,
    });

    const imageLoaded = await tickets.locator('.tickets__image').evaluate(
      (image) => image.complete && image.naturalWidth === 720 && image.naturalHeight === 550,
    );
    expect(imageLoaded).toBe(true);
    expect(await tickets.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

    await mkdir('test-results/artifacts', { recursive: true });
    await tickets.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/tickets-1920.png',
      scale: 'css',
    });
  });

  test('calculates, clamps, and persists the ticket selection', async ({ page }) => {
    const tickets = page.locator('#tickets');
    const total = tickets.locator('[data-ticket-total]');
    const basic = tickets.locator('[data-ticket-count="basic"]');
    const senior = tickets.locator('[data-ticket-count="senior"]');

    await expect(total).toHaveText('30');
    await tickets.getByLabel('Increase Basic tickets').click();
    await expect(basic).toHaveValue('2');
    await expect(total).toHaveText('50');

    await tickets.getByLabel('Combined Admission').check();
    await expect(total).toHaveText('100');

    await senior.fill('0');
    await senior.dispatchEvent('change');
    await expect(total).toHaveText('80');

    await basic.fill('99');
    await basic.dispatchEvent('change');
    await expect(basic).toHaveValue('20');
    await expect(total).toHaveText('800');

    await page.reload();
    await expect(tickets.getByLabel('Combined Admission')).toBeChecked();
    await expect(basic).toHaveValue('20');
    await expect(senior).toHaveValue('0');
    await expect(total).toHaveText('800');
  });

  test('remains free of horizontal overflow at the minimum viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.reload();

    expect(await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )).toBe(true);
  });
});
