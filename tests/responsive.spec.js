import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const VIEWPORTS = [
  1600, 1440, 1280, 1025, 1024, 900, 769, 768, 767, 721, 720, 719,
  600, 521, 520, 519, 500, 421, 420, 419, 390, 360, 320,
];

const OFFICIAL_LAYOUTS = {
  1024: {
    title: 50,
    sections: {
      header: 130,
      welcome: 585,
      visiting: 1433,
      explore: 1149,
      video: 1001,
      gallery: 1460,
      tickets: 718,
      parallax: 400,
      contacts: 734,
      footer: 368,
    },
  },
  768: {
    title: 40,
    sections: {
      header: 110,
      welcome: 861,
      visiting: 1226,
      explore: 908,
      video: 837,
      gallery: 1220,
      tickets: 633,
      parallax: 300,
      contacts: 925,
      footer: 411,
    },
  },
  420: {
    title: 28,
    sections: {
      header: 90,
      welcome: 544,
      visiting: 2153,
      explore: 551,
      video: 551,
      gallery: 757,
      tickets: 759,
      parallax: 300,
      contacts: 636,
      footer: 400,
    },
  },
};

function expectWithinOfficialTolerance(actual, expected, label) {
  expect(Math.abs(actual - expected), label).toBeLessThanOrEqual(10);
}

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
      { width: 320, gallery: 2, visiting: 1 },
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

  test('keeps critical content inside the 320px minimum layout', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto('/');

    const geometry = await page.evaluate(() => {
      const box = (selector) => {
        const bounds = document.querySelector(selector).getBoundingClientRect();
        return { x: Math.round(bounds.x), width: Math.round(bounds.width) };
      };

      return {
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
        ticketsImage: box('.tickets__image'),
        contactsMap: box('.contacts-map'),
      };
    });

    expect(geometry).toEqual({
      viewport: 320,
      page: 320,
      ticketsImage: { x: 20, width: 280 },
      contactsMap: { x: 20, width: 280 },
    });
  });

  test('matches official section rhythm and critical mobile geometry', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    for (const [viewport, reference] of Object.entries(OFFICIAL_LAYOUTS)) {
      await page.setViewportSize({ width: Number(viewport), height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      const metrics = await page.evaluate(() => {
        const targets = {
          header: document.querySelector('.header'),
          welcome: document.querySelector('#welcome'),
          visiting: document.querySelector('#visiting'),
          explore: document.querySelector('#explore'),
          video: document.querySelector('#video'),
          gallery: document.querySelector('#gallery'),
          tickets: document.querySelector('#tickets'),
          parallax: document.querySelector('.parallax'),
          contacts: document.querySelector('#contacts'),
          footer: document.querySelector('.footer'),
        };
        const box = (selector) => {
          const bounds = document.querySelector(selector).getBoundingClientRect();
          return {
            x: Math.round(bounds.x),
            width: Math.round(bounds.width),
            height: Math.round(bounds.height),
          };
        };

        return {
          title: parseFloat(getComputedStyle(document.querySelector('.section-title')).fontSize),
          sections: Object.fromEntries(Object.entries(targets).map(([name, element]) => (
            [name, Math.round(element.getBoundingClientRect().height)]
          ))),
          ticketsImage: box('.tickets__image'),
          ticketsAmount: box('.tickets__amount'),
          contactsMap: box('.contacts-map'),
          visitingRuleWidth: parseFloat(getComputedStyle(
            document.querySelector('.visiting-card h3'),
            '::after',
          ).width),
          footerColumns: getComputedStyle(document.querySelector('.footer__nav-list'))
            .gridTemplateColumns.split(' ').length,
        };
      });

      expect(metrics.title, `${viewport}px title size`).toBe(reference.title);
      expect(metrics.visitingRuleWidth, `${viewport}px Visiting card rule`).toBe(150);
      for (const [section, expectedHeight] of Object.entries(reference.sections)) {
        expectWithinOfficialTolerance(
          metrics.sections[section],
          expectedHeight,
          `${viewport}px ${section} height`,
        );
      }

      if (viewport === '420') {
        expect(metrics.ticketsImage).toEqual({ x: 20, width: 380, height: 160 });
        expect(metrics.ticketsAmount).toEqual({ x: 123, width: 175, height: 379 });
        expect(metrics.contactsMap).toEqual({ x: 20, width: 380, height: 248 });
        expect(metrics.footerColumns).toBe(3);
      }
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

  test('captures the official adaptive and minimum control widths', async ({ page }) => {
    await mkdir('test-results/artifacts', { recursive: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [1024, 768, 420, 320]) {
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
