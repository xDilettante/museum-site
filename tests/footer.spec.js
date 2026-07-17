import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.describe('Museum Footer', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 391 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
  });

  test('matches desktop geometry and exposes all navigation and social links', async ({ page }) => {
    const footer = page.locator('.footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(footer.locator('.footer__nav-list a')).toHaveCount(6);
    await expect(footer.locator('.footer__socials a')).toHaveCount(5);
    await expect(footer.getByRole('link', { name: 'The Rolling Scopes School' })).toBeVisible();
    await expect(footer.getByText('© 2021')).toBeVisible();

    const geometry = await footer.evaluate((element) => {
      const footerBox = element.getBoundingClientRect();
      const brand = element.querySelector('.brand').getBoundingClientRect();
      const nav = element.querySelector('.footer__nav').getBoundingClientRect();
      const social = element.querySelector('.footer__socials a').getBoundingClientRect();
      return {
        height: footerBox.height,
        brand: { x: brand.x, y: brand.y - footerBox.y },
        nav: { x: nav.x, y: nav.y - footerBox.y },
        social: { x: social.x, y: social.y - footerBox.y },
      };
    });

    expect(geometry.height).toBe(391);
    expect(geometry.brand.x).toBe(240);
    expect(geometry.nav.x).toBeCloseTo(580, -1);
    expect(geometry.social.y).toBe(160);

    await mkdir('test-results/artifacts', { recursive: true });
    await footer.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/footer-1920.png',
      scale: 'css',
    });
  });

  test('keeps links keyboard-focusable without minimum-width overflow', async ({ page }) => {
    const firstSocial = page.getByRole('link', { name: 'Louvre on YouTube' });
    await firstSocial.focus();
    await expect(firstSocial).toBeFocused();

    await page.setViewportSize({ width: 320, height: 700 });
    expect(await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )).toBe(true);
  });
});
