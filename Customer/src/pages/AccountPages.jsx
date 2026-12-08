import Avatar from '../components/shared/Avatar.jsx';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService, checkoutService } from '../services/customer.js';
import { RECOVERY_ENABLED, USE_MOCK } from '../services/api.js';
import { useUserStore } from '../store/userStore.js';
import { money, dateTime, todayVN, safeUrl } from '../lib/business.js';
import {
  Page,
  State,
  Field,
  Feedback,
  Empty,
  Pagination,
  Metadata,
  useResource,
  useMutation,
} from '../components/shared/UI.jsx';
export function AuthPage({ register = false }) {
  const action = useMutation(),
    navigate = useNavigate(),
    [params] = useSearchParams(),
    setUser = useUserStore((s) => s.setUser);
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    await action.run(async () => {
      values.email = values.email.trim();
      if (register) {
        values.fullName = values.fullName.trim();
        if (!values.fullName || values.password !== values.confirm)
          throw Error('Họ tên hoặc mật khẩu xác nhận chưa hợp lệ.');
        delete values.confirm;
      }
      const user = await (register ? authService.register(values) : authService.login(values));
      setUser(user);
      const dest = params.get('next');
      navigate(dest?.startsWith('/') && !dest.startsWith('//') ? dest : '/profile', {
        replace: true,
      });
    });
  }
  return (
    <Page title={register ? 'Tạo tài khoản' : 'Chào mừng trở lại'}>
      <Metadata title={register ? 'Đăng ký' : 'Đăng nhập'} />
      <form className="panel form-width" onSubmit={submit}>
        {USE_MOCK && (
          <p className="notice">
            Tài khoản demo: customer@cinema.test
            <br />
            Mật khẩu: DemoCinema123!
          </p>
        )}
        {register && (
          <>
            <Field label="Họ tên" name="fullName" required maxLength={100} autoComplete="name" />
            <Field
              label="Số điện thoại"
              name="phone"
              required
              type="tel"
              pattern="[+]?[0-9]{8,15}"
            />
            {USE_MOCK && (
              <>
                <Field label="Ngày sinh (tùy chọn)" name="dob" type="date" max={todayVN()} />
              </>
            )}
            <Field label="Giới tính">
              <select name="gender">
                <option value="F">Nữ</option>
                <option value="M">Nam</option>
              </select>
            </Field>
          </>
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={200}
        />
        <Field
          label="Mật khẩu"
          name="password"
          type="password"
          required
          minLength={register ? 10 : 1}
          maxLength={128}
          autoComplete={register ? 'new-password' : 'current-password'}
        />
        {register && (
          <Field
            label="Xác nhận mật khẩu"
            name="confirm"
            type="password"
            required
            minLength={10}
            maxLength={128}
            autoComplete="new-password"
          />
        )}
        <Feedback action={action} />
        <button className="btn" disabled={action.busy}>
          {action.busy ? 'Đang xử lý…' : register ? 'Đăng ký' : 'Đăng nhập'}
        </button>
        <p>
          <Link to={register ? '/login' : '/register'} className="text-button">
            {register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
          </Link>
        </p>
        {RECOVERY_ENABLED && !register && (
          <Link to="/forgot-password" className="text-button">
            Quên mật khẩu?
          </Link>
        )}
      </form>
    </Page>
  );
}
export function RecoveryPage({ reset = false }) {
  const action = useMutation(),
    [params] = useSearchParams();
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    await action.run(async (notify) => {
      if (reset) {
        if (values.password !== values.confirm) throw Error('Mật khẩu xác nhận không khớp.');
        await authService.reset({
          token: params.get('token'),
          newPassword: values.password,
        });
        notify('Mật khẩu đã được cập nhật. Vui lòng đăng nhập.');
      } else {
        const result = await authService.forgot(values.email.trim());
        notify(result.message || 'Nếu email hợp lệ, hướng dẫn khôi phục sẽ được gửi đến bạn.');
      }
    });
  }
  return (
    <Page title={reset ? 'Đặt lại mật khẩu' : 'Khôi phục tài khoản'}>
      <Metadata title={reset ? 'Đặt lại mật khẩu' : 'Quên mật khẩu'} />
      {!RECOVERY_ENABLED ? (
        <Empty>
          Chức năng khôi phục chưa được hỗ trợ. <Link to="/contact">Liên hệ hỗ trợ</Link>.
        </Empty>
      ) : (
        <form className="panel form-width" onSubmit={submit}>
          {reset && !params.get('token') && (
            <p className="notice error" role="alert">
              Liên kết đặt lại mật khẩu thiếu mã xác thực.
            </p>
          )}
          {reset ? (
            <>
              <Field
                label="Mật khẩu mới"
                name="password"
                type="password"
                minLength={10}
                maxLength={128}
                required
              />
              <Field
                label="Xác nhận mật khẩu"
                name="confirm"
                type="password"
                minLength={10}
                maxLength={128}
                required
              />
            </>
          ) : (
            <Field label="Email" name="email" type="email" required />
          )}
          <Feedback action={action} />
          <button className="btn" disabled={action.busy || (reset && !params.get('token'))}>
            Gửi yêu cầu
          </button>
        </form>
      )}
    </Page>
  );
}
export function ProfilePage() {
  const user = useUserStore((s) => s.user),
    setUser = useUserStore((s) => s.setUser),
    logout = useUserStore((s) => s.logout),
    action = useMutation(),
    passwordAction = useMutation(),
    avatarAction = useMutation(),
    navigate = useNavigate();
  async function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    await action.run(async (notify) => {
      data.fullName = data.fullName.trim();
      if (!data.fullName) throw Error('Họ tên không được trống.');
      setUser(await authService.profile(data));
      notify('Đã lưu hồ sơ.');
    });
  }
  return (
    <Page title="Tài khoản của bạn">
      <Metadata title="Hồ sơ" />
      <div className="account-grid">
        <form className="panel" onSubmit={save}>
          <h2>Thông tin cá nhân</h2>
          <p className="muted">{user.email}</p>
          <Field
            label="Họ tên"
            name="fullName"
            defaultValue={user.fullName}
            required
            maxLength={100}
          />
          <Field
            label="Số điện thoại"
            name="phone"
            defaultValue={user.phone}
            type="tel"
            required
            pattern="[+]?[0-9]{8,15}"
          />
          <Field
            label="Ngày sinh (tùy chọn)"
            name="dob"
            type="date"
            defaultValue={user.dob}
            max={todayVN()}
          />
          <Field label="Giới tính">
            <select name="gender" defaultValue={user.gender || 'F'}>
              <option value="F">Nữ</option>
              <option value="M">Nam</option>
            </select>
          </Field>
          <Feedback action={action} />
          <button className="btn" disabled={action.busy}>
            Lưu hồ sơ
          </button>
        </form>
        <div>
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = Object.fromEntries(new FormData(form));
              passwordAction.run(async (notify) => {
                if (data.newPassword !== data.confirm) throw Error('Mật khẩu xác nhận không khớp.');
                await authService.password({
                  oldPassword: data.oldPassword,
                  newPassword: data.newPassword,
                });
                form.reset();
                notify('Đã đổi mật khẩu.');
              });
            }}
          >
            <h2>Đổi mật khẩu</h2>
            <Field
              label="Mật khẩu hiện tại"
              name="oldPassword"
              type="password"
              required
              autoComplete="current-password"
            />
            <Field
              label="Mật khẩu mới"
              name="newPassword"
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
            />
            <Field
              label="Xác nhận mật khẩu mới"
              name="confirm"
              type="password"
              required
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
            />
            <Feedback action={passwordAction} />
            <button className="btn" disabled={passwordAction.busy}>
              Đổi mật khẩu
            </button>
          </form>
          <div className="panel flex flex-wrap items-center gap-3">
            <h2>Ảnh đại diện</h2>
            <Avatar user={user} className="large" />
            <Field
              label="Chọn ảnh JPG, PNG hoặc WebP (tối đa 5 MB)"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={avatarAction.busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file)
                  avatarAction.run(async (notify) => {
                    const result = await authService.avatar(file);
                    if (!result.avatarUrl) throw Error('Máy chủ chưa xác nhận ảnh.');
                    setUser(result);
                    notify('Đã cập nhật ảnh đại diện.');
                  });
              }}
            />
            <Feedback action={avatarAction} />
          </div>
        </div>
      </div>
      <div className="panel flex flex-wrap items-center gap-3">
        <Link className="btn secondary" to="/account/orders">
          Lịch sử đặt vé & thanh toán
        </Link>
        <button
          className="text-button"
          disabled={action.busy}
          onClick={() =>
            action.run(async () => {
              await logout();
              navigate('/login');
            })
          }
        >
          Đăng xuất
        </button>
      </div>
    </Page>
  );
}
const statusLabels = {
  PAID: 'Đã thanh toán',
  PENDING: 'Đơn tại quầy chưa thanh toán',
  AWAITING_PAYMENT: 'Chờ thanh toán trực tuyến',
  CANCELLED: 'Đã hủy',
  FAILED: 'Thanh toán thất bại',
  EXPIRED: 'Đã hết hạn',
  REFUNDED: 'Đã hoàn tiền',
};
const paymentStatusLabels = {
  SUCCESS: 'Thành công',
  PENDING: 'Đang chờ xử lý',
  FAILED: 'Thanh toán thất bại',
  REFUNDED: 'Đã hoàn tiền',
  CANCELLED: 'Đã hủy',
};
function canPay(order) {
  return (
    order.source === 'CUSTOMER' &&
    order.orderStatus === 'AWAITING_PAYMENT' &&
    (!order.expiresAt || Date.parse(order.expiresAt) > Date.now())
  );
}
const paymentMethods = {
  ONLINE: 'Trực tuyến',
  CASH: 'Tiền mặt',
  CREDIT_CARD: 'Thẻ',
  TRANSFER: 'Chuyển khoản',
  DEMO: 'Mô phỏng',
};
function OrderDetails({ order }) {
  return (
    <>
      <p>Ngày tạo: {dateTime(order.orderTime)}</p>
      {order.ticketDetails?.map((ticket, index) => (
        <p key={ticket.ticketId || index}>
          <strong>{ticket.movieName}</strong> · {ticket.branchName} · Phòng {ticket.roomId} · Ghế{' '}
          {ticket.seatName} · {dateTime(ticket.showtime)}
        </p>
      ))}
      {['FOOD_DRINK', 'MERCHANDISE'].map((type) => {
        const items = order.addonDetails?.filter((item) => item.itemType === type) || [];
        return (
          items.length > 0 && (
            <div key={type}>
              <h3>{type === 'FOOD_DRINK' ? 'Bắp nước' : 'Quà lưu niệm'}</h3>
              {items.map((item, index) => (
                <p key={index}>
                  {item.productName} × {item.quantity}
                  {Number.isFinite(item.price) && (
                    <>
                      {' '}
                      · {money(item.price)} / sản phẩm · Thành tiền:{' '}
                      {money(item.price * item.quantity)}
                    </>
                  )}
                </p>
              ))}
            </div>
          )
        );
      })}
      {Number.isFinite(order.originalTotal) && <p>Tổng tiền: {money(order.originalTotal)}</p>}
      {Number.isFinite(order.discountAmount) && <p>Giảm giá: {money(order.discountAmount)}</p>}
      <p>
        <strong>Số tiền thanh toán: {money(order.total)}</strong>
      </p>
      {order.paymentMethod && (
        <p>Phương thức: {paymentMethods[order.paymentMethod] || order.paymentMethod}</p>
      )}
    </>
  );
}
export function HistoryPage() {
  const resource = useResource(checkoutService.orders),
    [page, setPage] = useState(1),
    [status, setStatus] = useState('');
  const rows = (resource.data || []).filter((order) => !status || order.orderStatus === status);
  return (
    <Page title="Lịch sử của bạn">
      <Metadata title="Lịch sử đặt vé và thanh toán" />
      <Field label="Trạng thái đơn hàng">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <State resource={resource}>
        <h2>Đơn đặt vé</h2>
        {rows.slice((page - 1) * 6, page * 6).map((order) => (
          <article className="panel" key={order.orderId}>
            <div className="section-heading">
              <h3>Đơn #{order.orderId}</h3>
              <span className="badge status-badge" data-status={order.orderStatus}>
                {statusLabels[order.orderStatus] || order.orderStatus}
              </span>
            </div>
            <OrderDetails order={order} />
            <Link to={`/checkout/status?orderId=${order.orderId}`} className="text-button">
              Xem chi tiết đơn hàng
            </Link>
            {canPay(order) && (
              <Link to={`/checkout/status?orderId=${order.orderId}`} className="btn secondary">
                Tiếp tục thanh toán
              </Link>
            )}
          </article>
        ))}
        {!rows.length && (
          <Empty>
            {status ? 'Không có đơn hàng với trạng thái này.' : 'Bạn chưa có đơn hàng.'}
          </Empty>
        )}
        <Pagination page={page} setPage={setPage} total={rows.length} pageSize={6} />
      </State>
      <PaymentHistory />
    </Page>
  );
}
function PaymentHistory() {
  const resource = useResource(checkoutService.payments);
  return (
    <section>
      <h2>Lịch sử thanh toán</h2>
      <State resource={resource}>
        {resource.data?.map((payment) => (
          <article className="panel" key={payment.paymentId}>
            <h3>
              Đơn #{payment.orderId} ·{' '}
              {paymentStatusLabels[payment.paymentStatus] || payment.paymentStatus}
            </h3>
            <p>
              {money(payment.amount)} ·{' '}
              {paymentMethods[payment.paymentMethod] || payment.paymentMethod} ·{' '}
              {dateTime(payment.paymentTime)}
            </p>
          </article>
        ))}
        {!resource.data?.length && <Empty>Chưa có giao dịch thanh toán.</Empty>}
      </State>
    </section>
  );
}
export function PaymentStatusPage() {
  const [params] = useSearchParams(),
    orderId = params.get('orderId'),
    resource = useResource(
      () => {
        if (!/^\d+$/.test(orderId || '')) throw Error('Thiếu mã đơn hàng hợp lệ.');
        return checkoutService.order(orderId);
      },
      orderId,
      { refreshOnFocus: false },
    ),
    action = useMutation();
  useEffect(() => {
    if (
      !/^\d+$/.test(orderId || '') ||
      ['PAID', 'FAILED', 'EXPIRED', 'CANCELLED', 'REFUNDED'].includes(resource.data?.orderStatus)
    )
      return;
    let active = true,
      timer,
      polling = false;
    const poll = async () => {
      if (polling) return;
      polling = true;
      clearTimeout(timer);
      if (!document.hidden) await resource.reload();
      polling = false;
      if (active) timer = setTimeout(poll, 10000);
    };
    const visible = () => {
      if (!document.hidden) poll();
    };
    timer = setTimeout(poll, 10000);
    document.addEventListener('visibilitychange', visible);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [orderId, resource.data?.orderStatus, resource.reload]);
  const order = resource.data;
  return (
    <Page title="Trạng thái thanh toán">
      <Metadata title="Trạng thái thanh toán" />
      <State resource={resource}>
        {order && (
          <div className="panel flex flex-wrap items-center gap-3">
            <p className="eyebrow">Đơn #{order.orderId}</p>
            <h2 className="payment-status" data-status={order.orderStatus}>
              {order.orderStatus === 'PAID'
                ? 'Thanh toán thành công'
                : statusLabels[order.orderStatus] || 'Chưa xác nhận thanh toán'}
            </h2>
            <OrderDetails order={order} />
            {order.orderStatus !== 'PAID' && <p>Đơn chưa được xác nhận thanh toán thành công.</p>}
            {USE_MOCK && (
              <p className="notice">Chế độ demo không thu tiền hoặc xác nhận thanh toán thật.</p>
            )}
            <Feedback action={action} />
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {canPay(order) && !USE_MOCK && (
                <button
                  className="btn"
                  disabled={action.busy}
                  onClick={() =>
                    action.run(async () => {
                      const result = await checkoutService.payment(order.orderId),
                        url = safeUrl(result.paymentUrl);
                      if (!url.startsWith('https://'))
                        throw Error('Chưa có liên kết thanh toán hợp lệ.');
                      window.location.assign(url);
                    })
                  }
                >
                  Tiếp tục thanh toán
                </button>
              )}
              <button
                className="btn secondary"
                disabled={resource.refreshing}
                onClick={resource.reload}
              >
                Kiểm tra lại
              </button>
              <Link className="text-button" to="/account/orders">
                Xem lịch sử
              </Link>
            </div>
          </div>
        )}
      </State>
    </Page>
  );
}
