import { test, expect } from '@playwright/test';
const customer = {
  cUserId: 'KH1',
  cName: 'Khách kiểm thử',
  email: 'customer@test.local',
  role: 'CUSTOMER',
  csrfToken: 'csrf',
  phoneNumber: '0901234567',
  sex: 'F',
  birthday: '2000-01-01',
};
const order = {
  orderId: 42,
  source: 'CUSTOMER',
  orderStatus: 'AWAITING_PAYMENT',
  total: 90000,
  originalTotal: 100000,
  discountAmount: 10000,
  paymentMethod: 'ONLINE',
  orderTime: '2026-12-01T09:00:00+07:00',
  expiresAt: '2099-01-01T00:00:00+07:00',
  ticketDetails: [
    {
      ticketId: 1,
      showtimeId: 1,
      movieName: 'Phim đã mua',
      branchName: 'Rạp trung tâm',
      roomId: 1,
      seatName: 'A1',
      showtime: '2026-12-02T20:00:00+07:00',
    },
  ],
  addonDetails: [
    {
      itemType: 'MERCHANDISE',
      productId: 9,
      merchName: 'Ly phiên bản cũ',
      quantity: 2,
      price: 20000,
    },
  ],
};
const reply = (route, data) =>
  route.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
async function defaults(page) {
  await page.route('**/api/**', (route) =>
    reply(
      route,
      route.request().url().endsWith('/auth/me')
        ? customer
        : route.request().url().endsWith('/site-content')
          ? {}
          : [],
    ),
  );
}
test('history uses snapshots, direct refresh and background payment refresh preserves the button', async ({
  page,
}) => {
  await defaults(page);
  let status = 'AWAITING_PAYMENT',
    reads = 0;
  await page.route('**/api/customer/orders', (route) => reply(route, [order]));
  await page.route('**/api/customer/orders/42', async (route) => {
    reads++;
    await new Promise((resolve) => setTimeout(resolve, 300));
    await reply(route, { ...order, orderStatus: status });
  });
  await page.goto('/account/orders');
  await expect(page.getByText('Ly phiên bản cũ × 2', { exact: false })).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'Xem chi tiết đơn hàng' }).click();
  const payment = page.getByRole('button', { name: 'Tiếp tục thanh toán', exact: true });
  await expect(payment).toBeVisible();
  await payment.focus();
  await payment.evaluate((node) => {
    window.reviewPaymentButton = node;
  });
  const initialReads = reads;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => reads).toBeGreaterThan(initialReads);
  await expect(payment).toBeVisible();
  await expect(payment).toBeFocused();
  expect(await payment.evaluate((node) => node === window.reviewPaymentButton)).toBe(true);
  await expect(page.getByText('Đang tải dữ liệu…', { exact: true })).toHaveCount(0);
  status = 'PAID';
  await page.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(page.getByRole('heading', { name: 'Thanh toán thành công' })).toBeVisible();
  await expect(payment).toHaveCount(0);
  const terminalReads = reads;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(reads).toBe(terminalReads);
});
test('coupon becomes invalid after quantity reduction, can be removed and never reaches create payload', async ({
  page,
}) => {
  await defaults(page);
  const hold = {
    reservationId: 'held-1',
    timeId: 1,
    branchId: 1,
    roomId: 1,
    seats: [{ sRow: 1, sColumn: 1 }],
    expiresAt: '2099-01-01T00:00:00+07:00',
  };
  const product = {
    itemType: 'FOOD_DRINK',
    productId: 1,
    pName: 'Bắp nước kiểm thử',
    quantity: 20,
    price: 30000,
    startDate: '2020-01-01',
    endDate: '2099-01-01',
  };
  await page.route('**/api/seat-reservations/held-1', (route) => reply(route, hold));
  await page.route('**/api/public/showtimes/1', (route) =>
    reply(route, {
      timeId: 1,
      branchId: 1,
      roomId: 1,
      movieId: 1,
      rPrice: 60000,
      movieName: 'Phim kiểm thử',
    }),
  );
  await page.route('**/api/public/showtimes/1/seats', (route) =>
    reply(route, [
      {
        branchId: 1,
        roomId: 1,
        sRow: 1,
        sColumn: 1,
        sPrice: 0,
        sStatus: true,
        isBooked: false,
        holdStatus: 'OWN',
      },
    ]),
  );
  await page.route('**/api/public/products', (route) => reply(route, [product]));
  await page.route('**/api/public/coupons', (route) =>
    reply(route, [
      {
        couponId: 1,
        saleOff: 10,
        minOrderTotal: 100000,
        maxDiscount: 0,
        availNum: 10,
        releaseNum: 10,
        startDate: '2020-01-01',
        endDate: '2099-01-01',
      },
    ]),
  );
  let payload;
  await page.route('**/api/customer/orders', (route) => {
    payload = route.request().postDataJSON();
    return reply(route, order);
  });
  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Tài khoản của bạn' })).toBeVisible();
  await page.evaluate(
    async ({ hold, product }) => {
      const { useBookingStore, useCartStore } = await import('/src/store/cartStore.js');
      useBookingStore.getState().setReservation(hold);
      useCartStore.getState().add(product, 2);
    },
    { hold, product },
  );
  await page.goto('/checkout');
  await page.getByLabel('Mã giảm giá').selectOption('1');
  await expect(page.getByLabel('Mã giảm giá')).toContainText('Không giới hạn mức giảm');
  await expect(page.getByText('Giảm dự kiến: 12.000 ₫')).toBeVisible();
  await page.getByLabel('Số lượng').fill('1');
  await expect(page.getByRole('alert')).toContainText('100.000');
  await page.getByRole('button', { name: 'Bỏ mã giảm giá' }).click();
  const create = page.getByRole('button', { name: 'Tạo đơn & kiểm tra tổng tiền' });
  await expect(create).toBeEnabled();
  await page.getByRole('link', { name: 'Thêm đồ ăn hoặc quà lưu niệm' }).click();
  await page.getByRole('link', { name: 'Quay lại thanh toán' }).click();
  await expect(page.getByText('Ghế: A1')).toBeVisible();
  await create.click();
  await expect(page.getByRole('heading', { name: 'Đơn #42' })).toBeVisible();
  expect(payload.couponId).toBeUndefined();
  expect(payload.addons).toEqual([{ itemType: 'FOOD_DRINK', productId: 1, quantity: 1 }]);
  expect(payload.reservationId).toBe('held-1');
  expect(payload.total).toBeUndefined();
});
