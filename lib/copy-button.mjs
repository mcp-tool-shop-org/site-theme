/**
 * Accessible one-click copy delegation for Hero preview cards and CodeCardGrid.
 *
 * Safe to call multiple times across multiple components on the same page:
 * binds at most one delegated click listener per document.
 */

/**
 * Copy plain text to the clipboard using the Async Clipboard API with a
 * synchronous textarea fallback for non-HTTPS contexts.
 *
 * @param {string} text
 * @param {{ navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } }, document?: Document }} [env]
 * @returns {Promise<boolean>}
 */
export async function copyText(text, env = {}) {
  const nav = env.navigator ?? (typeof navigator !== 'undefined' ? navigator : undefined);
  const doc = env.document ?? (typeof document !== 'undefined' ? document : undefined);

  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback below.
    }
  }

  if (doc?.createElement && doc.body && typeof doc.execCommand === 'function') {
    const area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    doc.body.appendChild(area);
    area.select();
    try {
      return Boolean(doc.execCommand('copy'));
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }

  return false;
}

/**
 * Bind delegated copy button behavior once per document.
 *
 * @param {Document | undefined} [doc]
 * @param {{ navigator?: { clipboard?: { writeText?: (value: string) => Promise<void> } }, resetDelayMs?: number }} [options]
 * @returns {boolean} true if a new listener was bound, false if already bound or unavailable
 */
export function bindCopyButtons(doc = typeof document !== 'undefined' ? document : undefined, options = {}) {
  if (!doc?.documentElement || typeof doc.addEventListener !== 'function') return false;
  if (doc.documentElement.dataset.siteThemeCopyBound === 'true') return false;
  doc.documentElement.dataset.siteThemeCopyBound = 'true';

  const resetDelayMs = typeof options.resetDelayMs === 'number' ? options.resetDelayMs : 1800;
  /** @type {WeakMap<Element, ReturnType<typeof setTimeout>>} */
  const timers = new WeakMap();

  const announce = (message) => {
    if (!doc.body) return;
    let region = doc.querySelector('[data-site-theme-copy-live]');
    if (!region) {
      region = doc.createElement('span');
      region.setAttribute('data-site-theme-copy-live', '');
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      region.className = 'sr-only';
      doc.body.appendChild(region);
    }
    region.textContent = '';
    region.textContent = message;
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const button = target.closest('[data-site-theme-copy]');
    if (!button) return;

    const card = button.closest('[data-copy-card]');
    const codeEl = card?.querySelector('code');
    const text = codeEl?.textContent ?? '';
    if (!text) return;

    void copyText(text, { navigator: options.navigator, document: doc }).then((ok) => {
      if (!ok) return;
      const label = button.getAttribute('data-copy-title') || 'snippet';
      button.textContent = 'Copied!';
      button.setAttribute('data-copied', 'true');
      announce(`Copied ${label}`);

      const existing = timers.get(button);
      if (existing !== undefined) clearTimeout(existing);
      const timer = setTimeout(() => {
        button.textContent = 'Copy';
        button.removeAttribute('data-copied');
        timers.delete(button);
      }, resetDelayMs);
      timers.set(button, timer);
    });
  });

  return true;
}
