import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const seriousViolations = (results) => results.violations
  .filter(({ impact }) => impact === 'critical' || impact === 'serious')
  .map(({ id, impact, nodes }) => ({
    id,
    impact,
    targets: nodes.map((node) => node.target.join(' ')),
  }));

async function scan(page) {
  return new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
}

test.describe('Automated accessibility audit', () => {
  test('has no serious axe violations in the desktop document', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const results = await scan(page);

    expect(seriousViolations(results)).toEqual([]);
  });

  test('has no serious axe violations in the open mobile navigation', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('.header__menu-button').click();
    const results = await scan(page);

    expect(seriousViolations(results)).toEqual([]);
  });

  test('has no serious axe violations in the open booking dialog', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('[data-booking-open]').click();
    await expect(page.locator('dialog.booking')).toBeVisible();
    const results = await scan(page);

    expect(seriousViolations(results)).toEqual([]);
  });
});
