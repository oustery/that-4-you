import { expect, test } from '@playwright/test';
import { POEMS } from '../../src/data/poems.js';
import { MEMORY_PHOTOS } from '../../src/data/photos.js';
import { SONG_GROUPS } from '../../src/data/songs.js';
import { activate, expectNoHorizontalOverflow, isMobileProject } from './helpers.js';

async function settleDeferredHeart(page) {
  // Let the idle-loaded WebGL scene finish before testing unrelated main-thread work.
  await page.locator('.heart-canvas canvas').waitFor({ state: 'visible', timeout: 60_000 });
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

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

  for (const id of ['top', 'names', 'photo', 'collage', 'poems', 'songs', 'warm-notes', 'reasons', 'letter']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.locator('#names .name-card')).toHaveCount(6);
  await expect(page.locator('.main-nav a')).toHaveCount(7);
  await expect(page.locator('.main-nav a[href="#warm-notes"]')).toHaveCount(1);
  await expect(page.locator('.main-nav a[href="#songs"]')).toHaveCount(1);
  await expect(page.locator('.memory-photo')).toHaveCount(MEMORY_PHOTOS.length);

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
    expect(await card.locator('.poem-attribution').allTextContents()).toEqual(poem.attribution ? [poem.attribution] : []);
    await expect(card.locator('.poem-page')).toHaveText(`${String(poem.id).padStart(2, '0')} / ${String(POEMS.length).padStart(2, '0')}`);
    await expect(page.locator(`.poems-nav a[href="#poem-${poem.id}"]`)).toContainText(poem.navLabel);
  }

  const groups = page.locator('.song-group');
  await expect(groups).toHaveCount(SONG_GROUPS.length);
  await expect(page.locator('#songs .songs-audio')).toHaveCount(1);
  for (const [index, group] of SONG_GROUPS.entries()) {
    const node = groups.nth(index);
    await expect(node.locator('h3')).toHaveText(group.label);
    await expect(node.locator('.song-group-note')).toContainText(group.note);
    const cards = node.locator('.song-card');
    await expect(cards).toHaveCount(group.songs.length);
    for (const [songIndex, song] of group.songs.entries()) {
      const card = cards.nth(songIndex);
      await expect(card).toHaveAttribute('data-song-id', song.id);
      await expect(card).toHaveAttribute('data-src', song.src);
      await expect(card.locator('.song-artist')).toHaveText(song.artist);
      await expect(card.locator('.song-title')).toHaveText(song.title);
      await expect(card.locator('.song-toggle')).toHaveAttribute('aria-label', `Включить песню «${song.title}»`);
      await expect(card.locator('.song-status')).toHaveText('нажми, чтобы послушать');
      const cover = card.locator('.song-cover img');
      await expect(cover).toHaveAttribute('src', song.cover);
      await expect(cover).toHaveAttribute('alt', song.coverAlt);
      await expect(cover).toHaveAttribute('width', String(song.coverWidth));
      await expect(cover).toHaveAttribute('height', String(song.coverHeight));
      await expect(cover).toHaveAttribute('loading', 'lazy');
      await cover.scrollIntoViewIfNeeded();
      await expect.poll(() => cover.evaluate((element, expected) => (
        element.complete && element.naturalWidth === expected.coverWidth && element.naturalHeight === expected.coverHeight
      ), song)).toBe(true);
    }
  }

  const images = page.locator('img');
  for (let index = 0; index < await images.count(); index += 1) {
    const image = images.nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true);
  }

  for (const [index, photo] of MEMORY_PHOTOS.entries()) {
    const image = page.locator('.memory-photo img').nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute('src', photo.src);
    await expect(image).toHaveAttribute('alt', photo.alt);
    await expect(image).toHaveAttribute('width', String(photo.width));
    await expect(image).toHaveAttribute('height', String(photo.height));
    await expect(image).toHaveAttribute('loading', 'lazy');
    await expect.poll(() => image.evaluate((element, expected) => (
      element.complete && element.naturalWidth === expected.width && element.naturalHeight === expected.height
    ), photo)).toBe(true);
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
  await settleDeferredHeart(page);
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  const mobile = isMobileProject(testInfo);

  await activate(page.getByRole('button', { name: 'Включить тёмную тему' }), mobile);
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Включить светлую тему' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('vika-theme'))).toBe('dark');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#171117');

  await page.reload();
  await settleDeferredHeart(page);
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Включить светлую тему' })).toBeVisible();
  await activate(page.getByRole('button', { name: 'Включить светлую тему' }), mobile);
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('vika-theme'))).toBe('light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fff8f5');
});
