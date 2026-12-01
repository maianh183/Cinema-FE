import { test, expect } from '@playwright/test';
test('account menu works with keyboard, outside click, mobile and a direct history refresh', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('customer@cinema.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCinema123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  const trigger = page.locator('.account-link');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Tài khoản', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole('heading', { name: 'Tài khoản của bạn' }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 375, height: 850 });
  await trigger.click();
  const bounds = await page.locator('.account-dropdown').boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(375);
  await page.screenshot({ path: 'test-results/screenshots/account-menu-open-mobile.png' });
  await page.getByRole('link', { name: 'Lịch sử đặt vé', exact: true }).click();
  await expect(page).toHaveURL(/\/account\/orders$/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lịch sử của bạn' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.screenshot({
    path: 'test-results/screenshots/account-menu-mobile.png',
    fullPage: true,
  });
  await trigger.click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
});
test('poster and title are separate accessible links; double click does not duplicate an add', async ({
  page,
}) => {
  await page.goto('/movies');
  const card = page.locator('.movie-card').first();
  const href = await card.locator('h3 a').getAttribute('href');
  await card.locator('.movie-card-poster').click();
  await expect(page).toHaveURL(new RegExp(href + '$'));
  await page.goto('/products/1?type=FOOD_DRINK');
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).dblclick();
  await page.getByRole('link', { name: 'Xem giỏ hàng', exact: true }).click();
  await expect(page.getByLabel('Số lượng')).toHaveValue('1');
});
test('seat draft and hold survive shopping navigation; logout clears both cart and booking', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('customer@cinema.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCinema123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tài khoản của bạn' })).toBeVisible();
  await page.goto('/movie/phim-demo-1');
  await page.locator('.showtime-card').first().click();
  const bookingUrl = page.url();
  await page.getByRole('button', { name: /Ghế A2,/ }).click();
  await page.goto('/products/1?type=FOOD_DRINK');
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click();
  await page.goto(bookingUrl);
  await expect(page.getByRole('button', { name: /Ghế A2,/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Giữ ghế & tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Thanh toán', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Thêm đồ ăn hoặc quà lưu niệm' }).click();
  await page.getByRole('link', { name: 'Quay lại thanh toán' }).click();
  await expect(page.getByText('Ghế: A2')).toBeVisible();
  await page.locator('.account-link').click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  const state = await page.evaluate(async () => {
    const { useBookingStore, useCartStore } = await import('/src/store/cartStore.js');
    return {
      items: useCartStore.getState().items,
      reservation: useBookingStore.getState().reservation,
      draft: useBookingStore.getState().draft,
    };
  });
  expect(state).toEqual({ items: [], reservation: null, draft: null });
});
