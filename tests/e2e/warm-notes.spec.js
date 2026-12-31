import { expect, test } from '@playwright/test';
import { WARM_NOTES } from '../../src/data/warmNotes.js';
import { activate, expectNoHorizontalOverflow, isMobileProject } from './helpers.js';

test('the warm notes jar draws unique notes and keeps a favorite after reload', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  const mobile = isMobileProject(testInfo);
  const section = page.locator('#warm-notes');
  await expect(section).toHaveCount(1);
  await section.scrollIntoViewIfNeeded();

  await expect(section.locator('#warm-notes-title')).toContainText('Когда захочешь');
  await expect(section.locator('#warm-notes-title')).toContainText('немного тепла');
  await expect(section.locator('.warm-notes-steps li')).toHaveCount(3);
  await expect(section.locator('.warm-jar-body > i')).toHaveCount(5);
  await expect(section.locator('.warm-notes-dots i')).toHaveCount(WARM_NOTES.length);

  const paper = section.locator('.warm-note-paper');
  const drawButton = section.getByRole('button', { name: 'Достать записку', exact: true });
  const favoriteButton = section.getByRole('button', { name: 'Сохранить записку в сердечки' });

  await expect(paper.locator('h3')).toHaveText('Здесь ждёт твоя записка');
  await expect(favoriteButton).toBeDisabled();
  await expect(section.locator('.warm-notes-meta')).toContainText(`Открыто 0 из ${WARM_NOTES.length}`);

  await activate(drawButton, mobile);
  await expect(paper.locator('h3')).not.toHaveText('Здесь ждёт твоя записка');
  await expect(section.locator('.warm-notes-meta')).toContainText(`Открыто 1 из ${WARM_NOTES.length}`);
  await expect(favoriteButton).toBeEnabled();
  const firstTitle = (await paper.locator('h3').textContent())?.trim();
  expect(firstTitle).toBeTruthy();

  await activate(favoriteButton, mobile);
  await expect(section.locator('.warm-favorite-button')).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByRole('button', { name: 'Убрать записку из сердечек' })).toBeVisible();
  await expect(section.locator('.warm-notes-meta')).toContainText('в сердечках: 1');
  const favoriteChip = section.locator('.warm-favorites-list button', { hasText: firstTitle });
  await expect(favoriteChip).toBeVisible();

  const nextButton = section.getByRole('button', { name: 'Достать другую записку' });
  await activate(nextButton, mobile);
  await expect(paper.locator('h3')).not.toHaveText(firstTitle);
  await expect(section.locator('.warm-notes-meta')).toContainText(`Открыто 2 из ${WARM_NOTES.length}`);

  await activate(favoriteChip, mobile);
  await expect(paper.locator('h3')).toHaveText(firstTitle);
  await expect(favoriteChip).toHaveClass(/is-active/);

  await page.reload();
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator('.warm-favorites-list button')).toHaveCount(1);
  await expect(section.locator('.warm-favorites-list button')).toContainText(firstTitle);

  await expectNoHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test('the warm notes section pauses its decorative animation off screen', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#warm-notes');
  await section.scrollIntoViewIfNeeded();
  await expect(section).toHaveAttribute('data-in-view', 'true');

  await page.locator('.finale').scrollIntoViewIfNeeded();
  await expect(section).toHaveAttribute('data-in-view', 'false');
});
