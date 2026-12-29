/**
 * Add `tabindex="0"` to `<pre>` elements inside raw HTML strings when they do
 * not already declare a `tabindex`, so keyboard users can focus and scroll
 * overflowing code blocks (WCAG 2.2 SC 2.1.1).
 *
 * @param {string} html
 * @returns {string}
 */
export function makePreBlocksFocusable(html) {
  if (typeof html !== 'string' || !/<pre\b/i.test(html)) return html ?? '';
  return html.replace(/<(pre)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi, (full, tag, attrs) => {
    if (/(?:^|\s)tabindex\s*=/i.test(attrs)) return full;
    return `<${tag} tabindex="0"${attrs}>`;
  });
}
