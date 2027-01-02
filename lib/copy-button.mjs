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
  /** @type {WeakMap<Element, string | null>} */
  const origAriaLabels = new WeakMap();
  /** @type {number | null} */
  let pendingRaf = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let pendingTimer = null;

  const ensureLiveRegion = () => {
    if (!doc.body) return null;
    let region = doc.querySelector('[data-site-theme-copy-live]');
    if (!region) {
      region = doc.createElement('span');
      region.setAttribute('data-site-theme-copy-live', '');
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-atomic', 'true');
      region.className = 'sr-only';
      doc.body.appendChild(region);
    }
    return region;
  };

  ensureLiveRegion();

  const cancelPendingAnnounce = () => {
    if (pendingRaf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(pendingRaf);
    }
    pendingRaf = null;
    if (pendingTimer !== null) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  };

  const announce = (message) => {
    const region = ensureLiveRegion();
    if (!region) return;
    cancelPendingAnnounce();
    region.textContent = '';
    if (typeof requestAnimationFrame === 'function') {
      pendingRaf = requestAnimationFrame(() => {
        pendingRaf = null;
        region.textContent = message;
      });
    } else {
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        region.textContent = message;
      }, 0);
    }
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
      const label = button.getAttribute('data-copy-title') || 'snippet';
      if (!origAriaLabels.has(button)) {
        origAriaLabels.set(button, button.getAttribute('aria-label'));
      }
      const origAria = origAriaLabels.get(button) ?? null;

      if (ok) {
        button.textContent = 'Copied!';
        // WCAG 2.2 SC 2.5.3 Label in Name: keep aria-label starting with visible label.
        if (origAria !== null) button.setAttribute('aria-label', `Copied! ${label}`);
        button.setAttribute('data-copied', 'true');
        button.removeAttribute('data-copy-error');
        announce(`Copied ${label}`);
      } else {
        button.textContent = 'Copy failed';
        if (origAria !== null) button.setAttribute('aria-label', `Copy failed: ${label}`);
        button.setAttribute('data-copy-error', 'true');
        button.removeAttribute('data-copied');
        announce(`Failed to copy ${label}`);
      }

      const existing = timers.get(button);
      if (existing !== undefined) clearTimeout(existing);
      const timer = setTimeout(() => {
        button.textContent = 'Copy';
        if (origAria !== null) button.setAttribute('aria-label', origAria);
        button.removeAttribute('data-copied');
        button.removeAttribute('data-copy-error');
        timers.delete(button);
      }, resetDelayMs);
      timers.set(button, timer);
    });
  });

  return true;
}
