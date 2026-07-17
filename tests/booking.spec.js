import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

async function resetBookingState(page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
}

test.describe('Museum Booking dialog', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await resetBookingState(page);
  });

  test('opens with synchronized ticket data, locks scrolling, and restores focus', async ({ page }) => {
    const tickets = page.locator('#tickets');
    const openButton = tickets.getByRole('button', { name: 'Buy Now' });
    await tickets.getByLabel('Combined Admission').check();
    await tickets.getByLabel('Increase Basic tickets').click();
    await openButton.click();

    const dialog = page.getByRole('dialog', { name: 'Booking tickets' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('data-state', 'open');
    await expect(page.locator('body')).toHaveClass(/booking-open/);
    await expect(dialog.locator('[data-booking-total]')).toHaveText('100 €');
    await expect(dialog.locator('[data-booking-basic-count]')).toHaveText('2');
    await expect(dialog.locator('#booking-type')).toHaveValue('combined');
    await expect(dialog.locator('#booking-date')).toBeFocused();

    await mkdir('test-results/artifacts', { recursive: true });
    await dialog.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/booking-1920.png',
      scale: 'css',
    });

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/booking-open/);
    await expect(openButton).toBeFocused();
  });

  test('keeps modal and page calculators synchronized', async ({ page }) => {
    await page.getByRole('button', { name: 'Buy Now' }).click();
    const dialog = page.getByRole('dialog', { name: 'Booking tickets' });

    await dialog.locator('#booking-type').selectOption('temporary');
    await dialog.getByLabel('Increase Senior booking tickets').click();
    await expect(dialog.locator('[data-booking-total]')).toHaveText('50 €');
    await expect(page.locator('#tickets').getByLabel('Temporary exhibition')).toBeChecked();
    await expect(page.locator('#tickets [data-ticket-count="senior"]')).toHaveValue('2');
    await expect(page.locator('#tickets [data-ticket-total]')).toHaveText('50');

    await dialog.locator('#booking-date').fill('2030-06-15');
    await dialog.locator('#booking-time').selectOption('11:30');
    await expect(dialog.locator('[data-booking-date-summary]')).toContainText('June 15');
    await expect(dialog.locator('[data-booking-time-summary]')).toHaveText('11:30');
  });

  test('reports field errors and accepts values matching the task rules', async ({ page }) => {
    await page.getByRole('button', { name: 'Buy Now' }).click();
    const dialog = page.getByRole('dialog', { name: 'Booking tickets' });
    const submit = dialog.getByRole('button', { name: 'Book', exact: true });

    await submit.click();
    await expect(dialog.locator('[aria-invalid="true"]')).toHaveCount(5);
    await expect(dialog.locator('#booking-name-error')).not.toBeEmpty();
    await expect(dialog.locator('#booking-email-error')).not.toBeEmpty();
    await expect(dialog.locator('#booking-phone-error')).not.toBeEmpty();

    const today = await dialog.locator('#booking-date').getAttribute('min');
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await dialog.locator('#booking-date').fill('2000-01-01');
    await dialog.locator('#booking-date').blur();
    await expect(dialog.locator('#booking-date-error')).toContainText('past');

    await dialog.locator('#booking-date').fill(today);
    await dialog.locator('#booking-time').selectOption('09:00');
    await dialog.locator('#booking-name').fill('Иван Иванов');
    await dialog.locator('#booking-email').fill('test_user@example.com');
    await dialog.locator('#booking-phone').fill('12 345 678');
    await submit.click();

    await expect(dialog.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(dialog.locator('.booking__status')).toHaveText('Booking details are valid.');
  });

  test('does not emit unhandled console errors during dialog interactions', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.getByRole('button', { name: 'Buy Now' }).click();
    await page.getByRole('dialog').getByLabel('Close booking form').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
