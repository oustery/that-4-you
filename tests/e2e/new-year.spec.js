import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers.js';

test('new year section shows a live countdown and the letter in the site style', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  const section = page.locator('#new-year');
  await expect(section).toHaveCount(1);
  await section.scrollIntoViewIfNeeded();

  await expect(section.locator('#new-year-title')).toContainText('До нового года');
  await expect(section.locator('.bulb')).toHaveCount(13);

  const countdown = section.locator('.new-year-countdown');
  await expect(countdown.locator('.countdown-unit')).toHaveCount(4);
  for (const value of await countdown.locator('.countdown-unit strong').allTextContents()) {
    expect(value.trim()).toMatch(/^\d{2,3}$/);
  }
  await expect(countdown).toHaveAttribute('aria-label', /года|С новым \d{4} годом/);
  await expect(section.locator('.new-year-caption')).toContainText(/\d{4}/);

  // Seconds actually tick while the section is on screen.
  const seconds = countdown.locator('.countdown-unit').nth(3).locator('strong');
  const first = await seconds.textContent();
  await expect.poll(async () => seconds.textContent(), { timeout: 5_000 }).not.toBe(first);

  const note = section.locator('.new-year-note');
  await expect(note).toContainText('Викуся, моя маленькая девочка, мой лучик света');
  await expect(note).toContainText('С новым годом, моя ляля');
  await expect(note).toContainText('твой, навсегда');

  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('off-screen animated sections are marked paused', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#new-year');
  await section.scrollIntoViewIfNeeded();
  await expect(section).toHaveAttribute('data-in-view', 'true');

  await page.locator('.finale').scrollIntoViewIfNeeded();
  await expect(section).toHaveAttribute('data-in-view', 'false');
});
