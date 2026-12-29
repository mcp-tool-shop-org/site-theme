/**
 * Accessible mobile navigation dismissal for BaseLayout.astro.
 *
 * Closes open mobile <details data-site-theme-mobile-nav> disclosures on:
 *  - Escape keydown (returning focus to the <summary> toggle when focus was inside)
 *  - Link clicks inside the mobile navigation panel (ensuring in-page #hash
 *    navigation immediately dismisses the overlay per WCAG 2.2 SC 2.4.11)
 *  - Clicks outside the open disclosure
 *
 * Safe to invoke multiple times per page: binds at most one set of listeners
 * per document.
 */

/**
 * Close a single open mobile-nav <details> element and optionally restore focus
 * to its <summary> toggle.
 *
 * @param {Element} details
 * @param {{ restoreFocus?: boolean, activeElement?: Element | null }} [opts]
 */
function closeMobileNav(details, opts = {}) {
  const { restoreFocus = false, activeElement = null } = opts;
  const wasFocusedInside = Boolean(
    restoreFocus && activeElement && typeof details.contains === 'function' && details.contains(activeElement),
  );
  if ('open' in details) {
    /** @type {HTMLDetailsElement} */ (details).open = false;
  }
  if (typeof details.removeAttribute === 'function') {
    details.removeAttribute('open');
  }
  if (wasFocusedInside && typeof details.querySelector === 'function') {
    const summary = details.querySelector('summary');
    if (summary && typeof summary.focus === 'function') {
      summary.focus();
    }
  }
}

/**
 * Bind delegated Escape, link-click, and outside-click dismissal once per document.
 *
 * @param {Document | undefined} [doc]
 * @returns {boolean} true if listeners were bound, false if already bound or unavailable
 */
export function bindMobileNav(doc = typeof document !== 'undefined' ? document : undefined) {
  if (!doc?.documentElement || typeof doc.addEventListener !== 'function') return false;
  if (doc.documentElement.dataset.siteThemeMobileNavBound === 'true') return false;
  doc.documentElement.dataset.siteThemeMobileNavBound = 'true';

  const getOpenMenus = () => {
    if (typeof doc.querySelectorAll !== 'function') return [];
    return [...doc.querySelectorAll('details[data-site-theme-mobile-nav][open]')];
  };

  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const openMenus = getOpenMenus();
    if (openMenus.length === 0) return;
    const active = doc.activeElement ?? null;
    for (const details of openMenus) {
      closeMobileNav(details, { restoreFocus: true, activeElement: active });
    }
  });

  doc.addEventListener('click', (event) => {
    const target = /** @type {Element | null} */ (event.target);
    const openMenus = getOpenMenus();
    if (openMenus.length === 0) return;

    const clickedLink = target && typeof target.closest === 'function' ? target.closest('a[href]') : null;
    if (clickedLink) {
      const parentDetails =
        typeof clickedLink.closest === 'function' ? clickedLink.closest('details[data-site-theme-mobile-nav]') : null;
      if (parentDetails) {
        closeMobileNav(parentDetails, { restoreFocus: false });
        return;
      }
    }

    const clickedDetails =
      target && typeof target.closest === 'function' ? target.closest('details[data-site-theme-mobile-nav]') : null;
    for (const details of openMenus) {
      if (details !== clickedDetails) {
        closeMobileNav(details, { restoreFocus: false });
      }
    }
  });

  return true;
}
