export function mediaUrl(value, apiBase = '/api', origin = window.location.origin) {
  if (typeof value !== 'string' || !value.trim()) return '';
  if (/^data:image\/(png|jpeg|webp);base64,/i.test(value) || value.startsWith('blob:'))
    return value;
  try {
    const server = new URL(apiBase || '/api', origin);
    const url = new URL(value, server.origin + '/');
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : '';
  } catch {
    return '';
  }
}
