/**
 * URL scheme allowlist helper for shared site-theme links.
 *
 * Returns the trimmed URL when safe, or null when empty, malformed, containing
 * control characters, protocol-relative, backslash-prefixed, or using a
 * disallowed scheme (e.g. javascript:, data:, vbscript:).
 */

/**
 * @param {string} value
 * @returns {boolean}
 */
function hasControlChars(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * @param {string} value
 * @returns {boolean}
 */
function isRelativeHref(value) {
  if (value.startsWith('#') || value.startsWith('./') || value.startsWith('../')) return true;
  if (value.startsWith('/')) return true;

  const colonIdx = value.indexOf(':');
  if (colonIdx === -1) return true;

  let firstDelim = value.length;
  for (const ch of ['/', '?', '#']) {
    const idx = value.indexOf(ch);
    if (idx !== -1 && idx < firstDelim) firstDelim = idx;
  }
  return colonIdx > firstDelim;
}

/**
 * Validate a caller-supplied href against an explicit scheme allowlist.
 *
 * @param {unknown} rawUrl
 * @param {{ allowRelative?: boolean, allowMailto?: boolean }} [options]
 * @returns {string | null}
 */
export function safeHref(rawUrl, { allowRelative = true, allowMailto = true } = {}) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;

  if (trimmed.startsWith('//') || trimmed.startsWith('\\') || trimmed.startsWith('/\\')) {
    return null;
  }

  if (isRelativeHref(trimmed)) {
    return allowRelative ? trimmed : null;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
    return /^https?:\/\//i.test(trimmed) ? trimmed : null;
  }

  if (allowMailto && parsed.protocol === 'mailto:') {
    return trimmed;
  }

  return null;
}
