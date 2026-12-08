export const contactStatuses = {
  UNREAD: 'Chưa đọc',
  READ: 'Đã đọc',
  REPLIED: 'Đã phản hồi (thủ công)',
};
export function validateContactStatus(body) {
  if (!body || Object.keys(body).length !== 1 || !Object.hasOwn(contactStatuses, body.status))
    throw new Error('Trạng thái liên hệ không hợp lệ.');
  return body;
}
export function validateContactSubmission(data) {
  const fields = { fullName: 160, email: 254, phone: 30, subject: 250, content: 5000 };
  const labels = {
    fullName: 'họ tên',
    email: 'email',
    phone: 'số điện thoại',
    subject: 'chủ đề',
    content: 'nội dung',
  };
  if (!data || typeof data !== 'object' || Object.keys(data).some((k) => !Object.hasOwn(fields, k)))
    throw new Error('Dữ liệu liên hệ không hợp lệ.');
  for (const [key, max] of Object.entries(fields))
    if (
      typeof data[key] !== 'string' ||
      data[key].length > max ||
      (key !== 'phone' && !data[key].trim())
    )
      throw new Error('Thông tin liên hệ thiếu hoặc vượt độ dài: ' + (labels[key] || key));
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
    (data.phone && !/^[+\d\s().-]{6,30}$/.test(data.phone))
  )
    throw new Error('Email hoặc điện thoại không hợp lệ.');
  return { ...data };
}
export function contactDto(data, id) {
  if (
    !data ||
    !Number.isSafeInteger(data.id) ||
    data.id < 1 ||
    (id != null && String(data.id) !== String(id)) ||
    !Object.hasOwn(contactStatuses, data.status) ||
    !Number.isFinite(Date.parse(data.createdAt))
  )
    throw new Error('Chưa thể xác nhận thông tin liên hệ.');
  const labels = {
    fullName: 'họ tên',
    email: 'email',
    phone: 'số điện thoại',
    subject: 'chủ đề',
    content: 'nội dung',
  };
  for (const key of ['fullName', 'email', 'phone', 'subject', 'content'])
    if (typeof data[key] !== 'string')
      throw new Error('Thông tin liên hệ còn thiếu: ' + (labels[key] || key));
  return data;
}
