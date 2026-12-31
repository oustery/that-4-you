import { expect, test } from '@playwright/test';
import {
  activate,
  expectNoHorizontalOverflow,
  isMobileProject,
  openPlayer,
  waitForAudioMetadata,
} from './helpers.js';

test('the accordion opens one reason at a time and can close it', async ({ page }, testInfo) => {
  await page.goto('/');
  const items = page.locator('#reasons .accordion-item');
  const buttons = items.locator('button');
  await expect(items).toHaveCount(4);
  await expect(buttons.nth(0)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#reason-panel-0')).toBeVisible();
  const mobile = isMobileProject(testInfo);

  for (let index = 0; index < 4; index += 1) {
    const button = buttons.nth(index);
    await button.scrollIntoViewIfNeeded();
    if (await button.getAttribute('aria-expanded') === 'false') {
      await activate(button, mobile);
    }
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(`#reason-panel-${index}`)).toBeVisible();
    await expect(page.locator('#reasons .reason-panel')).toHaveCount(1);
    for (let other = 0; other < 4; other += 1) {
      await expect(buttons.nth(other)).toHaveAttribute('aria-expanded', String(other === index));
    }

    await activate(button, mobile);
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#reasons .reason-panel')).toHaveCount(0);
  }
  await expectNoHorizontalOverflow(page);
});

test('the envelope opens and closes the complete letter', async ({ page }, testInfo) => {
  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  const seal = page.locator('.wax-seal');
  await seal.scrollIntoViewIfNeeded();
  await expect(page.locator('.letter-closed')).toBeVisible();
  await expect(page.locator('.open-letter')).toHaveCount(0);

  await activate(seal, mobile);
  await expect(page.locator('.open-letter')).toBeVisible();
  await expect(page.locator('.mini-letter-paper')).toBeVisible();
  await expect(page.locator('.letter-closed')).toHaveCount(0);
  await expect(page.locator('.letter-signature')).toContainText('Тот, кто безумно тебя любит');
  await expect(page.locator('.letter-signature')).toContainText('навсегда с тобой');
  await expect(seal).toHaveAttribute('aria-label', 'Свернуть письмо');

  await activate(page.locator('.open-letter .text-button'), mobile);
  await expect(page.locator('.letter-closed')).toBeVisible();
  await expect(page.locator('.open-letter')).toHaveCount(0);
  await expect(seal).toHaveAttribute('aria-label', 'Вскрыть письмо');
});

test('the real MP3 plays, pauses, seeks and resumes', async ({ page }, testInfo) => {
  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  await openPlayer(page, mobile);
  const audio = page.locator('.background-audio');
  await expect(audio).toHaveAttribute('src', '/audio/nemereno.mp3');

  // Opening the mobile player is itself the first gesture and may unlock audio.
  // Establish a known paused state through the visible player control.
  if (!await audio.evaluate((element) => element.paused)) {
    await activate(page.getByRole('button', { name: 'Пауза', exact: true }), mobile);
  }
  const play = page.getByRole('button', { name: 'Включить песню', exact: true });
  await expect(play).toBeVisible();
  await activate(play, mobile);
  const pause = page.getByRole('button', { name: 'Пауза', exact: true });
  await expect(pause).toBeVisible();
  await waitForAudioMetadata(page);
  await expect.poll(() => audio.evaluate((element) => element.duration)).toBeGreaterThan(200);
  await expect.poll(() => audio.evaluate((element) => !element.paused && element.currentTime > 0), { timeout: 15_000 }).toBe(true);

  await activate(pause, mobile);
  await expect(play).toBeVisible();
  await expect.poll(() => audio.evaluate((element) => element.paused)).toBe(true);

  const range = page.getByRole('slider', { name: 'Позиция воспроизведения' });
  await expect(range).toBeEnabled();
  await range.evaluate((element) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(element, '60');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect.poll(() => audio.evaluate((element) => element.currentTime), { timeout: 10_000 }).toBeGreaterThan(59);
  await expect.poll(() => audio.evaluate((element) => element.currentTime)).toBeLessThan(61);
  await expect(range).toHaveValue('60');

  await activate(play, mobile);
  await expect(pause).toBeVisible();
  await expect.poll(() => audio.evaluate((element) => !element.paused && element.currentTime > 60), { timeout: 15_000 }).toBe(true);
  await activate(pause, mobile);
  await expect(play).toBeVisible();
});

test('a section song plays for real and coordinates with the background track', async ({ page }, testInfo) => {
  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  const songsAudio = page.locator('.songs-audio');
  const backgroundAudio = page.locator('.background-audio');
  const toggle = page.locator('.song-card[data-song-id="vydykhay"] .song-toggle');

  await toggle.scrollIntoViewIfNeeded();
  await activate(toggle, mobile);
  await expect(toggle).toHaveAttribute('aria-label', 'Поставить на паузу «Выдыхай»');
  // The first click belongs to the section, so the background track stays silent.
  await expect.poll(() => backgroundAudio.evaluate((element) => element.paused)).toBe(true);
  expect(await songsAudio.evaluate((element) => decodeURIComponent(new URL(element.src).pathname))).toBe('/audio/Выдыхай.mp3');
  await expect.poll(() => songsAudio.evaluate((element) => (
    Number.isFinite(element.duration) && element.duration > 60
  )), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => songsAudio.evaluate((element) => !element.paused && element.currentTime > 0), { timeout: 15_000 }).toBe(true);
  await expect(page.locator('.song-card[data-song-id="vydykhay"]')).toHaveClass(/is-playing/);

  await activate(toggle, mobile);
  await expect(toggle).toHaveAttribute('aria-label', 'Включить песню «Выдыхай»');
  await expect.poll(() => songsAudio.evaluate((element) => element.paused)).toBe(true);

  // The header sound button takes over: the section stays paused.
  await activate(page.locator('.sound-button'), mobile);
  await waitForAudioMetadata(page);
  await expect.poll(() => backgroundAudio.evaluate((element) => !element.paused && element.currentTime > 0), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => songsAudio.evaluate((element) => element.paused)).toBe(true);

  // Starting the section song pauses the background track in return.
  await activate(toggle, mobile);
  await expect.poll(() => songsAudio.evaluate((element) => !element.paused && element.currentTime > 0), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => backgroundAudio.evaluate((element) => element.paused)).toBe(true);

  await activate(toggle, mobile);
  await expect.poll(() => songsAudio.evaluate((element) => element.paused)).toBe(true);
});

test('confetti is created for a celebration and cleaned up after the burst', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  const celebrate = page.locator('.hero-actions .soft-button');
  await celebrate.scrollIntoViewIfNeeded();
  // Record the short-lived burst in the page so slow software rendering cannot
  // make separate assertions observe different moments of its lifecycle.
  await page.evaluate(() => {
    const layer = document.querySelector('.celebration-layer');
    const state = { maxTotal: 0, hearts: 0, dots: 0 };
    const sample = () => {
      const hearts = layer.querySelectorAll('.confetti-heart').length;
      const dots = layer.querySelectorAll('.confetti-dot').length;
      const total = hearts + dots;
      if (total > state.maxTotal) Object.assign(state, { maxTotal: total, hearts, dots });
    };
    const observer = new MutationObserver(sample);
    observer.observe(layer, { childList: true, subtree: true });
    window.__confettiProbe = { state, observer };
    sample();
  });
  await activate(celebrate, mobile);

  const pieces = page.locator('.celebration-layer .confetti-heart, .celebration-layer .confetti-dot');
  await expect.poll(() => page.evaluate(() => window.__confettiProbe.state.maxTotal)).toBe(mobile ? 24 : 34);
  const observed = await page.evaluate(() => {
    const { state, observer } = window.__confettiProbe;
    observer.disconnect();
    return { ...state };
  });
  expect(observed.hearts).toBeGreaterThan(0);
  expect(observed.dots).toBeGreaterThan(0);
  await expect(page.locator('.love-note p')).toHaveText('Ты — моя тихая гавань и самое яркое приключение.');
  await expect(pieces).toHaveCount(0, { timeout: 6_000 });
  expect(errors).toEqual([]);
});

test('reduced motion changes the note without creating confetti', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  const celebrate = page.locator('.hero-actions .soft-button');
  await celebrate.scrollIntoViewIfNeeded();
  await activate(celebrate, mobile);
  await expect(page.locator('.celebration-layer')).toBeEmpty();
  await expect(page.locator('.love-note p')).toHaveText('Ты — моя тихая гавань и самое яркое приключение.');

  const replay = page.locator('.finale-button');
  await replay.scrollIntoViewIfNeeded();
  await activate(replay, mobile);
  await expect(page.locator('.celebration-layer')).toBeEmpty();
  await expect(page.locator('.love-note p')).toHaveText('Если бы у любви был адрес, он бы назывался «Вика».');
});

test('the WebGL scene falls back without breaking content when 3D is unavailable', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    window.__webglAttempts = 0;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...args) {
      if (String(type).includes('webgl')) {
        window.__webglAttempts += 1;
        return null;
      }
      return original.call(this, type, ...args);
    };
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.hero-title')).toContainText('Вика, ты —');
  await expect.poll(() => page.evaluate(() => window.__webglAttempts), { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(page.locator('.heart-interactive .heart-fallback')).toBeVisible();
  await expect(page.locator('.heart-canvas')).toHaveCount(0);
  await expect(page.locator('#poems .poem-card').first()).toBeVisible();
  expect(errors).toEqual([]);
  await expectNoHorizontalOverflow(page);
  await openPlayer(page, isMobileProject(testInfo));
});

test('a lost WebGL context also reveals the fallback', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('.heart-canvas canvas');
  await canvas.waitFor({ state: 'attached', timeout: 15_000 });
  const lost = await canvas.evaluate((element) => {
    const gl = element.getContext('webgl2') || element.getContext('webgl');
    const extension = gl?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext();
    return true;
  });
  expect(lost).toBe(true);
  await expect(page.locator('.heart-interactive .heart-fallback')).toBeVisible();
  await expect(page.locator('.heart-canvas')).toHaveCount(0);
  await expect(page.locator('.hero-title')).toContainText('Вика, ты —');
});

test('the site keeps its core interactions when native Observer APIs are absent', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    delete window.IntersectionObserver;
    delete window.ResizeObserver;
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.hero-title')).toContainText('Вика, ты —');
  await expect.poll(() => page.evaluate(() => (
    typeof window.IntersectionObserver === 'function' && typeof window.ResizeObserver === 'function'
  ))).toBe(true);
  await expect(page.locator('#names .name-card').first()).toBeVisible();
  const mobile = isMobileProject(testInfo);
  const button = page.locator('#reasons .accordion-item').nth(1).locator('button');
  await button.scrollIntoViewIfNeeded();
  await activate(button, mobile);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#reason-panel-1')).toBeVisible();
  expect(errors).toEqual([]);
});

test('small mobile and landscape viewports have no horizontal overflow', async ({ page }) => {
  test.skip(page.viewportSize()?.width > 500, 'Dedicated narrow-viewport check runs in the mobile project');
  for (const viewport of [
    { width: 320, height: 720 },
    { width: 390, height: 844 },
    { width: 740, height: 360 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.locator('.hero-title')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    for (const id of ['names', 'photo', 'collage', 'poems', 'songs', 'reasons', 'letter']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await expectNoHorizontalOverflow(page);
    }
  }
});
