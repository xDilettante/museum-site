import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

async function openVideoSection(page, { reducedMotion = true } = {}) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#video').scrollIntoViewIfNeeded();
  await expect(page.locator('.video-player__media')).toHaveJSProperty('readyState', 4);
}

test.describe('Museum Video section', () => {
  test('loads local media, preserves layout, and has no local console or network errors', async ({ page }) => {
    const consoleErrors = [];
    const localRequestFailures = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    page.on('requestfailed', (request) => {
      if (request.url().startsWith('http://127.0.0.1:4173')) {
        const errorText = request.failure()?.errorText;
        const cancelledMediaRange = request.url().endsWith('.mp4') && errorText === 'net::ERR_ABORTED';
        if (!cancelledMediaRange) localRequestFailures.push(`${request.url()}: ${errorText}`);
      }
    });

    await openVideoSection(page);

    const section = page.locator('#video');
    const player = section.locator('.video-player');
    const video = player.locator('video');
    const cards = section.locator('.video-slide');

    await expect(section).toBeVisible();
    await expect(video).toHaveAttribute('src', /video0(?:-[\w-]+)?\.mp4$/);
    await expect(video).toHaveAttribute('poster', /poster0(?:-[\w-]+)?\.jpg$/);
    await expect(cards).toHaveCount(5);
    await expect(cards.locator('img')).toHaveCount(5);

    const mediaState = await video.evaluate((element) => ({
      duration: element.duration,
      error: element.error?.message ?? null,
      readyState: element.readyState,
    }));
    expect(Number.isFinite(mediaState.duration)).toBe(true);
    expect(mediaState.duration).toBeGreaterThan(0);
    expect(mediaState.error).toBeNull();
    expect(mediaState.readyState).toBeGreaterThanOrEqual(1);

    const before = await player.boundingBox();
    await page.waitForTimeout(250);
    const after = await player.boundingBox();
    expect(after).toEqual(before);

    const geometry = await section.evaluate((element) => {
      const sectionBox = element.getBoundingClientRect();
      const playerBox = element.querySelector('.video-player').getBoundingClientRect();
      const stageBox = element.querySelector('.video-player__stage').getBoundingClientRect();
      return {
        section: { width: sectionBox.width, height: sectionBox.height },
        player: {
          x: playerBox.x,
          y: playerBox.y - sectionBox.y,
          width: playerBox.width,
          height: playerBox.height,
        },
        stageHeight: stageBox.height,
      };
    });
    expect(geometry).toEqual({
      section: { width: 1920, height: 1392 },
      player: { x: 240, y: 235, width: 1440, height: 740 },
      stageHeight: 650,
    });

    const overflow = await section.evaluate(
      (element) => element.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(localRequestFailures).toEqual([]);

    await mkdir('test-results/artifacts', { recursive: true });
    await section.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/video-1920.png',
      scale: 'css',
    });

    await page.setViewportSize({ width: 1920, height: 2257 });
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#explore').offsetTop));
    await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/explore-video-1920.png',
      scale: 'css',
    });
  });

  test('keeps custom controls synchronized with the HTMLVideoElement', async ({ page }) => {
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    await openVideoSection(page);

    const player = page.locator('.video-player');
    const video = player.locator('video');
    const centralPlay = player.locator('.video-player__central-play');
    const panelPlay = player.locator('.video-control--play');
    const progress = player.locator('.video-range--progress');
    const mute = player.locator('.video-control--mute');
    const volume = player.locator('.video-range--volume');
    const speed = player.locator('.video-player__speed');

    await centralPlay.click();
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(false);
    await expect(player).toHaveAttribute('data-player-state', 'playing');
    await expect(panelPlay).toHaveAttribute('aria-label', 'Pause video');
    await expect(panelPlay).toHaveAttribute('aria-pressed', 'true');
    await expect(centralPlay).toBeHidden();

    await video.click({ position: { x: 40, y: 40 } });
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(true);
    await expect(centralPlay).toBeVisible();

    await panelPlay.click();
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(false);
    await panelPlay.click();
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(true);

    const progressState = await progress.evaluate((element) => ({
      fill: element.style.getPropertyValue('--range-progress'),
      value: element.value,
    }));
    expect(progressState.fill).not.toContain('NaN');
    expect(progressState.value).not.toBe('NaN');

    const duration = await video.evaluate((element) => element.duration);
    await progress.fill('50');
    await expect.poll(() => video.evaluate((element) => element.currentTime)).toBeGreaterThan(duration * 0.45);
    await expect.poll(() => video.evaluate((element) => element.currentTime)).toBeLessThan(duration * 0.55);

    await mute.click();
    await expect.poll(() => video.evaluate((element) => element.muted)).toBe(true);
    await expect(player).toHaveClass(/is-muted/);
    await volume.fill('0');
    await expect(mute).toHaveAttribute('aria-label', 'Unmute video');
    await volume.fill('0.55');
    await expect.poll(() => video.evaluate((element) => ({ muted: element.muted, volume: element.volume })))
      .toEqual({ muted: false, volume: 0.55 });

    await page.locator('#video-title').click();
    await page.keyboard.press('Space');
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(false);
    await page.keyboard.press('Space');
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(true);

    const mutedBeforeKey = await video.evaluate((element) => element.muted);
    await page.keyboard.press('KeyM');
    await expect.poll(() => video.evaluate((element) => element.muted)).toBe(!mutedBeforeKey);

    await page.keyboard.press('Shift+Comma');
    await expect.poll(() => video.evaluate((element) => element.playbackRate)).toBe(1.25);
    await expect(speed).toHaveClass(/is-visible/);
    await expect(speed).toHaveText('1.25×');
    await page.waitForTimeout(1000);
    await expect(speed).not.toHaveClass(/is-visible/);
    await page.keyboard.press('Shift+Period');
    await expect.poll(() => video.evaluate((element) => element.playbackRate)).toBe(1);

    const fullscreen = player.locator('.video-control--fullscreen');
    await fullscreen.click();
    await expect(fullscreen).toHaveAttribute('aria-label', 'Exit fullscreen');
    await fullscreen.click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
    await expect(fullscreen).toHaveAttribute('aria-label', 'Enter fullscreen');

    await expect(speed).not.toHaveClass(/is-visible/, { timeout: 1500 });

    await panelPlay.click();
    await expect.poll(() => video.evaluate((element) => element.paused)).toBe(false);
    await mkdir('test-results/artifacts', { recursive: true });
    await player.screenshot({
      animations: 'disabled',
      caret: 'hide',
      path: 'test-results/artifacts/video-controls-playing-1920.png',
      scale: 'css',
    });
    await panelPlay.click();

    expect(errors).toEqual([]);
  });

  test('keeps the selected thumbnail, main video and pagination in one state', async ({ page }) => {
    await openVideoSection(page);

    const slider = page.locator('.video-slider');
    const video = page.locator('.video-player__media');
    const thirdThumbnail = slider.locator('.video-slide[data-video-index="2"] .video-slide__button');

    await thirdThumbnail.click();

    await expect(slider).toHaveAttribute('data-active-index', '2');
    await expect(video).toHaveAttribute('src', /video2(?:-[\w-]+)?\.mp4$/);
    await expect(slider.locator('[data-video-bullet="2"]')).toHaveAttribute('aria-current', 'true');
    const selectedButton = slider.locator('.video-slide[data-video-index="2"] .video-slide__button');
    await selectedButton.click();
    await expect(selectedButton).toHaveAttribute('aria-pressed', 'true');
    await expect(selectedButton).toHaveAttribute('aria-label', /^Pause /);

    await slider.locator('[data-video-slide="next"]').click();
    await expect(slider).toHaveAttribute('data-active-index', '3');
    await expect.poll(() => slider.locator('.video-slide__button').evaluateAll((buttons) => (
      buttons.every((button) => button.getAttribute('aria-pressed') === 'false')
    ))).toBe(true);
    await expect(slider.locator('.video-slide[data-video-index="2"] .video-slide__button')).toHaveAttribute('aria-label', /^Play /);
    await expect(slider.locator('iframe')).toHaveCount(0);
  });

  test('cycles the thumbnail strip without desynchronizing the main player', async ({ page }) => {
    await openVideoSection(page, { reducedMotion: false });

    const slider = page.locator('.video-slider');
    const cards = slider.locator('.video-slide');
    const visibleCards = slider.locator('.video-slide:not([hidden])');
    const bullets = slider.locator('[data-video-bullet]');
    const video = page.locator('.video-player__media');

    await expect(cards).toHaveCount(5);
    await expect(visibleCards).toHaveCount(3);
    await slider.locator('[data-video-slide="next"]').click();
    await expect.poll(() => slider.getAttribute('data-slider-state')).toBe('idle');
    await expect(slider).toHaveAttribute('data-active-index', '1');
    await expect(video).toHaveAttribute('src', /video1(?:-[\w-]+)?\.mp4$/);
    await expect(bullets.nth(1)).toHaveAttribute('aria-current', 'true');

    await bullets.nth(3).click();
    await expect.poll(() => slider.getAttribute('data-slider-state')).toBe('idle');
    await expect(slider).toHaveAttribute('data-active-index', '3');
    await expect(video).toHaveAttribute('src', /video3(?:-[\w-]+)?\.mp4$/);
    await expect(slider.locator('.video-slide.is-active')).toHaveAttribute('data-video-index', '3');
    await expect(slider.locator('iframe')).toHaveCount(0);

    const overflow = await page.locator('#video').evaluate(
      (element) => element.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});
