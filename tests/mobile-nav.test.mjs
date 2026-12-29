import { describe, expect, it, vi } from 'vitest';
import { bindMobileNav } from '../lib/mobile-nav.mjs';

function makeFakeNavDoc({ initiallyOpen = true } = {}) {
  const listeners = new Map();
  const focus = vi.fn();

  const summary = {
    focus,
    closest: (selector) => (selector === 'details[data-site-theme-mobile-nav]' ? details : null),
  };

  const hashLink = {
    getAttribute: (k) => (k === 'href' ? '#features' : null),
    closest: (selector) => {
      if (selector === 'a[href]') return hashLink;
      if (selector === 'details[data-site-theme-mobile-nav]') return details;
      return null;
    },
  };

  const outsideEl = {
    closest: () => null,
  };

  const details = {
    open: initiallyOpen,
    removeAttribute: vi.fn((attr) => {
      if (attr === 'open') details.open = false;
    }),
    contains: (node) => node === summary || node === hashLink || node === details,
    querySelector: (selector) => (selector === 'summary' ? summary : null),
    closest: (selector) => (selector === 'details[data-site-theme-mobile-nav]' ? details : null),
  };

  const doc = {
    documentElement: { dataset: {} },
    activeElement: hashLink,
    addEventListener: (event, fn) => {
      listeners.set(event, fn);
    },
    querySelectorAll: (selector) =>
      selector === 'details[data-site-theme-mobile-nav][open]' && details.open ? [details] : [],
  };

  return {
    doc,
    details,
    summary,
    hashLink,
    outsideEl,
    focus,
    triggerKeydown: (key) => listeners.get('keydown')?.({ key }),
    triggerClick: (target) => listeners.get('click')?.({ target }),
  };
}

describe('bindMobileNav', () => {
  it('binds once per document and guards missing document cleanly', () => {
    const { doc } = makeFakeNavDoc();
    expect(bindMobileNav(undefined)).toBe(false);
    expect(bindMobileNav(doc)).toBe(true);
    expect(bindMobileNav(doc)).toBe(false);
  });

  it('closes open mobile navigation on Escape and returns focus to <summary> when focus was inside', () => {
    const { doc, details, focus, triggerKeydown } = makeFakeNavDoc({ initiallyOpen: true });
    bindMobileNav(doc);

    // Non-Escape keys do nothing
    triggerKeydown('Tab');
    expect(details.open).toBe(true);

    triggerKeydown('Escape');
    expect(details.open).toBe(false);
    expect(details.removeAttribute).toHaveBeenCalledWith('open');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape without stealing focus when activeElement is outside the menu', () => {
    const { doc, details, outsideEl, focus, triggerKeydown } = makeFakeNavDoc({ initiallyOpen: true });
    doc.activeElement = outsideEl;
    bindMobileNav(doc);

    triggerKeydown('Escape');
    expect(details.open).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });

  it('closes open mobile navigation immediately when a hash link inside it is clicked', () => {
    const { doc, details, hashLink, focus, triggerClick } = makeFakeNavDoc({ initiallyOpen: true });
    bindMobileNav(doc);

    triggerClick(hashLink);
    expect(details.open).toBe(false);
    expect(focus).not.toHaveBeenCalled();
  });

  it('closes open mobile navigation when clicking outside the disclosure', () => {
    const { doc, details, outsideEl, triggerClick } = makeFakeNavDoc({ initiallyOpen: true });
    bindMobileNav(doc);

    triggerClick(outsideEl);
    expect(details.open).toBe(false);
  });

  it('keeps mobile navigation open when clicking non-link space inside the disclosure', () => {
    const { doc, details, summary, triggerClick } = makeFakeNavDoc({ initiallyOpen: true });
    bindMobileNav(doc);

    triggerClick(summary);
    expect(details.open).toBe(true);
  });
});
