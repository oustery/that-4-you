import { expect } from '@playwright/test';

export const isMobileProject = (testInfo) => testInfo.project.name === 'mobile-chromium';

export async function activate(locator, mobile) {
  if (mobile) await locator.tap();
  else await locator.click();
}

export async function openPlayer(page, mobile) {
  const player = page.locator('.music-player');
  // The route-level lazy chunk may not have rendered immediately after `load`.
  await page.locator('.music-player, .music-fab').first().waitFor({ state: 'visible' });
  if (!await player.isVisible()) {
    await activate(page.locator('.music-fab'), mobile);
  }
  await expect(player).toBeVisible();
}

export async function expectNoHorizontalOverflow(page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth
  ))).toBeLessThanOrEqual(1);
}

export async function waitForAudioMetadata(page) {
  await expect.poll(() => page.locator('.background-audio').evaluate((audio) => (
    Number.isFinite(audio.duration) && audio.duration > 0
  )), { timeout: 15_000 }).toBe(true);
}
