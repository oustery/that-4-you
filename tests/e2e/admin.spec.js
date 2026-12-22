import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers.js';

const PASSWORD = 'playwright-admin-password';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const TABLET_UA = 'Mozilla/5.0 (Linux; Android 15; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function login(page, password = PASSWORD) {
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Войти в панель' }).click();
}

async function openDashboard(page) {
  await page.goto('/admin');
  await expect(page.getByTestId('admin-login')).toBeVisible();
  await login(page);
  await expect(page.getByRole('heading', { name: 'Статистика посещений' })).toBeVisible();
}

test.describe('analytics and admin', () => {
  test.beforeEach(async ({ request }) => {
    const response = await request.post('/api/analytics/reset');
    expect(response.status()).toBe(200);
  });

  test('admin requires a password, persists the HTTP-only session and logs out', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByTestId('admin-login')).toBeVisible();
    expect((await page.request.get('/api/admin/stats?days=7')).status()).toBe(401);

    await login(page, 'definitely-wrong');
    await expect(page.getByRole('alert')).toContainText('Неверный пароль');
    await login(page);
    await expect(page.getByRole('heading', { name: 'Статистика посещений' })).toBeVisible();
    await expect(page.locator('.stat-value').first()).toHaveText('0');

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Статистика посещений' })).toBeVisible();
    await expect(page.getByTestId('admin-login')).toHaveCount(0);
    await page.getByRole('button', { name: 'Выйти', exact: true }).click();
    await expect(page.getByTestId('admin-login')).toBeVisible();
    expect((await page.request.get('/api/admin/stats?days=7')).status()).toBe(401);
  });

  test('dashboard renders aggregates, charts and an anonymised returning-visitor journal', async ({ page, request }) => {
    const visits = [
      { visitorId: 'browser-visitor-a', sessionId: 'browser-session-a1', ua: DESKTOP_UA, country: 'BY' },
      { visitorId: 'browser-visitor-a', sessionId: 'browser-session-a2', ua: MOBILE_UA, country: 'BY' },
      { visitorId: 'browser-visitor-b', sessionId: 'browser-session-b1', ua: TABLET_UA, country: 'US' },
    ];
    for (const [index, visit] of visits.entries()) {
      const response = await request.post('/api/analytics/track', {
        headers: { 'User-Agent': visit.ua, 'x-analytics-test-country': visit.country },
        data: { visitorId: visit.visitorId, sessionId: visit.sessionId, page: '/' },
      });
      expect(response.status()).toBe(201);
      expect((await response.json()).returning).toBe(index === 1);
    }

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openDashboard(page);
    await expect(page.locator('.stat-value')).toHaveText(['3', '2', '1', '2']);
    await expect(page.getByTestId('visit-row')).toHaveCount(3);
    await expect(page.getByTestId('visit-row').filter({ hasText: 'Вернулся' })).toHaveCount(1);
    await expect(page.getByTestId('country-chart')).toContainText('Беларусь');
    await expect(page.getByTestId('country-chart')).toContainText('Соединенные Штаты');
    await expect(page.getByTestId('browser-chart')).toContainText('Chrome');
    await expect(page.getByTestId('browser-chart')).toContainText('Safari');
    await expect(page.getByTestId('device-chart')).toContainText('Компьютер');
    await expect(page.getByTestId('device-chart')).toContainText('Телефон');
    await expect(page.getByTestId('device-chart')).toContainText('Планшет');
    await expect(page.getByTestId('visits-chart')).toBeVisible();
    await expect.poll(() => page.getByTestId('visits-chart').evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    expect(await page.locator('body').innerText()).not.toContain('browser-visitor-a');

    const sevenDays = page.getByRole('button', { name: '7 дней', exact: true });
    await sevenDays.click();
    await expect(sevenDays).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Обновить статистику' }).click();
    await expect(page.getByRole('button', { name: 'Обновить статистику' })).toBeEnabled();
    await expectNoHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test('public tracking sends minimal data once and recognises a returning browser', async ({ page }) => {
    const trackRequests = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/analytics/track') trackRequests.push(request);
    });

    const firstResponsePromise = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/analytics/track');
    await page.goto('/');
    const firstResponse = await firstResponsePromise;
    expect(firstResponse.status()).toBe(201);
    expect((await firstResponse.json()).returning).toBe(false);
    const firstPayload = firstResponse.request().postDataJSON();
    expect(Object.keys(firstPayload).sort()).toEqual(['page', 'sessionId', 'visitorId']);
    expect(firstPayload.page).toBe('/');
    await page.waitForTimeout(250);
    expect(trackRequests).toHaveLength(1);

    const secondResponsePromise = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/analytics/track');
    await page.reload();
    const secondResponse = await secondResponsePromise;
    expect(secondResponse.status()).toBe(201);
    expect((await secondResponse.json()).returning).toBe(true);
    const secondPayload = secondResponse.request().postDataJSON();
    expect(secondPayload.visitorId).toBe(firstPayload.visitorId);
    expect(secondPayload.sessionId).toBe(firstPayload.sessionId);
    expect(trackRequests).toHaveLength(2);

    await page.goto('/admin');
    await expect(page.getByTestId('admin-login')).toBeVisible();
    await page.waitForTimeout(250);
    expect(trackRequests).toHaveLength(2);
  });
});
