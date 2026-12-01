import { test, expect } from '@playwright/test';
async function login(page) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('admin@cinema.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Demo@12345');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.locator('header')).toBeVisible();
}
async function nav(page, name) {
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name, exact: true })
    .click();
}
test('movie catalog closes without choosing and duration can be cleared', async ({ page }) => {
  await login(page);
  await nav(page, 'Phim');
  await page.getByRole('button', { name: /Thêm phim/i }).click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByPlaceholder('2D, 3D, IMAX...');
  await input.focus();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.click();
  await dialog.getByRole('heading').click();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  const duration = dialog.getByRole('spinbutton').first();
  await duration.fill('');
  await expect(duration).toHaveValue('');
  await duration.fill('120');
  await expect(duration).toHaveValue('120');
});
test('coupon has one close button and editable zero-valued money fields', async ({ page }) => {
  await login(page);
  await nav(page, 'Mã giảm giá');
  await page.getByRole('button', { name: 'Sửa mã 1', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Đóng', exact: true })).toHaveCount(1);
  const minimum = dialog.getByLabel('Giá trị đơn tối thiểu (VND)');
  await minimum.fill('');
  await expect(minimum).toHaveValue('');
  await minimum.fill('0');
  await expect(minimum).toHaveValue('0');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});
test('POS creates a pending guest order and displays VND', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('staff@cinema.test');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('Demo@12345');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await nav(page, 'Đơn hàng và vé');
  const total = page
    .getByRole('region', { name: 'Tổng số đơn hàng', exact: true })
    .locator('[data-stat-value]');
  await expect(total).toHaveText('16');
  await page.getByRole('button', { name: 'Tạo hóa đơn', exact: true }).click();
  await page
    .getByRole('button', { name: /P\.\d+.*\d{4}-\d{2}-\d{2}/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'D10', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp theo', exact: true }).click();
  await expect(
    page.getByText('Khách lẻ có thể tiếp tục thanh toán.', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục thanh toán', exact: true }).click();
  await expect(page.getByText('Vui lòng chọn khách hàng', { exact: true })).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('$80');
  await page.getByRole('button', { name: 'Tạo đơn hàng', exact: true }).click();
  await expect(total).toHaveText('17');
});
test('report filter changes the actual showtime rows and statistic icons have backgrounds', async ({
  page,
}) => {
  await login(page);
  await nav(page, 'Báo cáo');
  await page.getByRole('button', { name: 'Lọc suất chiếu', exact: true }).click();
  await page.getByLabel('Ngày chiếu', { exact: true }).fill('1900-01-01');
  await expect(page.getByText('Không có suất chiếu phù hợp.')).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  const icons = page.locator('.shadow-inner.group-hover\\:scale-110');
  await expect(icons).toHaveCount(4);
  for (const icon of await icons.all())
    expect(await icon.evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
});
