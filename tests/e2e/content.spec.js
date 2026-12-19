import { expect, test } from '@playwright/test';
import { POEMS } from '../../src/data/poems.js';
import { activate, expectNoHorizontalOverflow, isMobileProject } from './helpers.js';

test('all sections, poems and lazy images render without browser errors', async ({ page }) => {
  const errors = [];
  const failedResources = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.url().startsWith('http://127.0.0.1:4173') && response.status() >= 400) {
      failedResources.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.goto('/');

  await expect(page).toHaveTitle('Вика, это для тебя ♡');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('.hero-title')).toContainText('Вика, ты —');
  await expect(page.locator('.hero-title')).toContainText('любимое');
  await expect(page.locator('.hero-title')).toContainText('чудо.');
  await expect(page.locator('.hero-description')).toContainText('Здесь — немного моего сердца:');

  for (const id of ['top', 'names', 'photo', 'collage', 'poems', 'reasons', 'letter']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.locator('#names .name-card')).toHaveCount(6);
  await expect(page.locator('.main-nav a')).toHaveCount(5);

  const cards = page.locator('.poem-card');
  await expect(cards).toHaveCount(POEMS.length);
  await expect(page.locator('.poems-nav a')).toHaveCount(POEMS.length);
  for (const [index, poem] of POEMS.entries()) {
    const card = cards.nth(index);
    await expect(card).toHaveAttribute('id', `poem-${poem.id}`);
    await expect(card).toHaveAttribute('lang', poem.language);
    await expect(card.locator('h3')).toContainText(poem.language === 'be' ? 'Верш' : 'Стихотворение');
    await expect(card.locator('h3')).toContainText(`0${poem.id}`);
    expect(await card.locator('.poem-stanza').allTextContents()).toEqual(poem.stanzas);
    await expect(page.locator(`.poems-nav a[href="#poem-${poem.id}"]`)).toContainText(poem.navLabel);
  }

  const images = page.locator('img');
  for (let index = 0; index < await images.count(); index += 1) {
    const image = images.nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
  }

  expect(failedResources).toEqual([]);
  expect(errors).toEqual([]);
  await expectNoHorizontalOverflow(page);
});

test('poem and page anchors navigate to their targets and back to the top', async ({ page }, testInfo) => {
  await page.goto('/');
  const mobile = isMobileProject(testInfo);

  const poemLink = page.locator('.poems-nav a[href="#poem-2"]');
  await poemLink.scrollIntoViewIfNeeded();
  await activate(poemLink, mobile);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#poem-2');
  await expect(page.locator('#poem-2')).toBeInViewport({ ratio: 0.01 });

  const letterLink = page.locator('.hero-actions a[href="#letter"]');
  await letterLink.scrollIntoViewIfNeeded();
  await activate(letterLink, mobile);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#letter');
  await expect(page.locator('#letter')).toBeInViewport({ ratio: 0.01 });

  const back = page.locator('.site-footer a[href="#top"]');
  await back.scrollIntoViewIfNeeded();
  await activate(back, mobile);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#top');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(2);
});

test('the theme toggle persists its choice and updates the browser theme color', async ({ page }, testInfo) => {
  await page.goto('/');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  const mobile = isMobileProject(testInfo);

  await activate(page.getByRole('button', { name: 'Включить тёмную тему' }), mobile);
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Включить светлую тему' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('vika-theme'))).toBe('dark');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#171117');

  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Включить светлую тему' })).toBeVisible();
  await activate(page.getByRole('button', { name: 'Включить светлую тему' }), mobile);
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('vika-theme'))).toBe('light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fff8f5');
});
