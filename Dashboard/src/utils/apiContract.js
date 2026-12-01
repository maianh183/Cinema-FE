import {normalizeUser} from './permissions';
import {inHomeBranch} from './schedule';
import {normalizeOrderStatus} from './business';

// Shared draft-1.0 read adapters. These do not establish PHP capabilities or enums.
export function fullList(response) {
  const data=response.data, nested=data&&!Array.isArray(data)&&Array.isArray(data.items);
  const rows=nested?data.items:data;
  if(!Array.isArray(rows))throw new Error('Không thể tải danh sách đầy đủ. Vui lòng thử lại.');
  for(const meta of [response.pagination,...(nested?[data]:[])].filter(value=>value!=null)) {
    if(!Number.isSafeInteger(meta.total)||meta.total!==rows.length||(meta.page!=null&&meta.page!==1))
      throw new Error('Danh sách chưa đầy đủ. Vui lòng thử lại sau.');
  }
  return rows;
}
export function sessionUser(data) {
  const value=data?.user??data;
  const user=normalizeUser(value);
  if(!user||typeof user.id!=='string'||!user.id.trim())throw new Error('Hệ thống chưa trả định danh phiên nhân sự hợp lệ.');
  return {...user,csrfToken:data?.csrfToken??user.csrfToken};
}
export function numericId(value,name='ID') {
  if(!Number.isSafeInteger(value)||value<1)throw new Error(`${name} phải là số nguyên dương.`);
  return value;
}
export function orderDto(data,user,expectedId) {
  if(!data||typeof data!=='object')throw new Error('Hệ thống chưa trả đơn hàng hợp lệ.');
  numericId(data.orderId,'orderId');numericId(data.branchId,'branchId');
  if(expectedId!=null&&String(data.orderId)!==String(expectedId))throw new Error('Hệ thống trả sai mã đơn hàng.');
  if(!inHomeBranch(user,data.branchId))throw new Error('Hệ thống trả đơn hàng ngoài phạm vi được cấp quyền.');
  if(!Number.isFinite(data.total)||data.total<0||typeof data.orderStatus!=='string'||!data.orderStatus.trim())throw new Error('Hệ thống chưa xác nhận tổng tiền/trạng thái đơn hàng.');
  for(const ticket of data.ticketDetails||[]) {
    if(ticket.showtimeId!=null)numericId(ticket.showtimeId,'ticket.showtimeId');
    if(ticket.timeId!=null&&ticket.timeId!==ticket.showtimeId)throw new Error('Thông tin suất chiếu trên vé không khớp.');
  }
  // Unknown/legacy statuses remain visible, never inferred from paymentMethod/paymentStatus.
  return {...data,orderStatus:normalizeOrderStatus(data.orderStatus)};
}
export const onlineOrderLabels={AWAITING_PAYMENT:'Chờ thanh toán online',EXPIRED:'Hết hạn thanh toán'};
export const productKey=product=>`${product.itemType}:${product.productId}`;
export const orderBlocksSeat=order=>['PENDING','PAID','AWAITING_PAYMENT'].includes(normalizeOrderStatus(order.orderStatus));
