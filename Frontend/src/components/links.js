export function destination(value) {
  const s = value?.trim() || '';
  if (!/^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(s)) return '';
  try {
    new URL(s, 'https://example.org');
    return s;
  } catch {
    return '';
  }
}
export function postTarget(value) {
  const s = destination(value);
  return /^(https:\/\/|\/|http:\/\/(localhost|127\.0\.0\.1)(:|\/|$))/i.test(s) ? s : '';
}
