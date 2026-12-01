import { test, expect } from '@playwright/test';
const user = {
  id: 'NV1',
  name: 'Quản trị',
  role: 'ADMIN',
  branchId: 1,
  permissions: ['*'],
  csrfToken: 'csrf-test',
};
const ok = (data) => ({
  contentType: 'application/json',
  body: JSON.stringify({ success: true, data }),
});
test('showtime deletion confirmation is above the drawer and retains a useful server rejection', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-01T08:00:00+07:00') });
  let deletes = 0;
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/me') return route.fulfill(ok(user));
    if (path === '/api/showtimes/1' && route.request().method() === 'DELETE') {
      deletes++;
      return route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, error: 'Suất chiếu đã có vé, không thể xóa.' }),
      });
    }
    if (path === '/api/branches') return route.fulfill(ok([{ branchId: 1, bName: 'Rạp 1' }]));
    if (path === '/api/movies')
      return route.fulfill(ok([{ movieId: 1, mName: 'Phim kiểm thử', runTime: 100 }]));
    if (path === '/api/showtimes')
      return route.fulfill(
        ok([
          {
            timeId: 1,
            movieId: 1,
            movieName: 'Phim kiểm thử',
            branchId: 1,
            roomId: 1,
            day: '2026-12-01',
            endDate: '2026-12-01',
            startTime: '18:00:00',
            endTime: '19:40:00',
            status: 'SCHEDULED',
            formatName: '2D',
          },
        ]),
      );
    if (path === '/api/rooms') return route.fulfill(ok([{ branchId: 1, roomId: 1, rType: '2D' }]));
    return route.fulfill(ok([]));
  });
  await page.goto('/showtimes');
  await page.locator('[data-calendar-event="1"]').click();
  await page.getByRole('button', { name: 'Xóa lịch chiếu', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Xác nhận xóa suất chiếu' });
  const confirm = dialog.getByRole('button', { name: 'Xác nhận', exact: true });
  await expect(confirm).toBeInViewport();
  expect(
    await confirm.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return node.contains(
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
      );
    }),
  ).toBe(true);
  await confirm.click();
  await expect(dialog.getByRole('alert')).toContainText('Suất chiếu đã có vé');
  expect(deletes).toBe(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Xóa lịch chiếu', exact: true })).toBeVisible();
});
test('customer avatar is shown in list and detail, with a fallback on image failure', async ({
  page,
}) => {
  await page.route('**/api/**', (route) => {
    if (route.request().url().endsWith('/auth/me')) return route.fulfill(ok(user));
    if (route.request().url().endsWith('/customers'))
      return route.fulfill(
        ok([
          { cUserId: 'KH1', cName: 'Khách Ảnh', avatarUrl: '/uploads/avatar.png', isActive: true },
        ]),
      );
    return route.fulfill(ok([]));
  });
  await page.route('**/uploads/avatar.png', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
        'base64',
      ),
    }),
  );
  await page.goto('/customers');
  await expect(page.locator('tbody img')).toHaveAttribute('src', /\/uploads\/avatar.png$/);
  await page.getByRole('button', { name: 'Chi tiết', exact: true }).click();
  await expect(page.getByRole('dialog').locator('img')).toBeVisible();
  await page
    .getByRole('dialog')
    .locator('img')
    .evaluate((node) => node.dispatchEvent(new Event('error')));
  await expect(page.getByRole('dialog').getByRole('img')).toHaveText('KẢ');
});
