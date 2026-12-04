// Only literal user instructions reach this parser. No LLM output or URL guessing.
export function browserIntent(text) {
  if (typeof text !== 'string') return null;
  const match = /^(?:请)?打开浏览器(?:进入|访问|打开)?(?:\s+)?(.*)$/su.exec(text);
  if (!match) return null;
  const url = match[1];
  try { return { url: browserURL(url) }; }
  catch { return { error: '请明确说出以 http:// 或 https:// 开头的网址；仅支持打开网页' }; }
}
export function browserURL(value) {
  if (typeof value !== 'string' || value.length > 2048 || !/^https?:\/\//.test(value) || /[\s\\\p{Cc}\p{Cf}]/u.test(value)) throw new Error('invalid browser URL');
  const url = new URL(value);
  if (!url.hostname || url.username || url.password || /%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)) throw new Error('invalid browser URL');
  // Reject URL parser repairs (missing authority, credentials, or alternate separators).
  const authority = value.slice(value.indexOf('://') + 3).split(/[/?#]/, 1)[0];
  if (!authority || authority.includes('@')) throw new Error('invalid browser URL');
  return url.href;
}
