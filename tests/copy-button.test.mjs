import { describe, expect, it, vi } from 'vitest';
import { bindCopyButtons, copyText } from '../lib/copy-button.mjs';

function makeFakeDocument({
  codeText = 'npm install @mcptoolshop/site-theme',
  title = 'Install',
  execResult = true,
} = {}) {
  const listeners = new Map();
  const attrs = new Map([['data-copy-title', title]]);
  const liveRegions = [];
  let removed = false;

  const button = {
    textContent: 'Copy',
    getAttribute: (name) => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    closest: (selector) => {
      if (selector === '[data-site-theme-copy]') return button;
      if (selector === '[data-copy-card]') return card;
      return null;
    },
  };

  const card = {
    querySelector: (selector) => (selector === 'code' ? { textContent: codeText } : null),
  };

  const doc = {
    documentElement: { dataset: {} },
    body: {
      appendChild: (node) => {
        if (node._isLive) liveRegions.push(node);
      },
    },
    addEventListener: (event, fn) => {
      listeners.set(event, fn);
    },
    querySelector: (selector) => (selector === '[data-site-theme-copy-live]' ? (liveRegions[0] ?? null) : null),
    createElement: (tag) => {
      const elAttrs = new Map();
      const node = {
        tagName: tag.toUpperCase(),
        _isLive: tag === 'span',
        value: '',
        textContent: '',
        className: '',
        style: {},
        setAttribute: (k, v) => elAttrs.set(k, v),
        select: vi.fn(),
        remove: () => {
          removed = true;
        },
      };
      return node;
    },
    execCommand: vi.fn(() => execResult),
  };

  return {
    doc,
    button,
    attrs,
    liveRegions,
    wasRemoved: () => removed,
    triggerClick: (target = button) => listeners.get('click')?.({ target }),
  };
}

describe('copyText', () => {
  it('uses navigator.clipboard.writeText when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const ok = await copyText('hello', { navigator: { clipboard: { writeText } } });
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('hello');
  });

  it('falls back to document.execCommand when clipboard API rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const { doc, wasRemoved } = makeFakeDocument({ execResult: true });
    const ok = await copyText('fallback-cmd', { navigator: { clipboard: { writeText } }, document: doc });
    expect(ok).toBe(true);
    expect(doc.execCommand).toHaveBeenCalledWith('copy');
    expect(wasRemoved()).toBe(true);
  });

  it('returns false cleanly when neither clipboard nor execCommand works', async () => {
    const ok = await copyText('noop', { navigator: {}, document: {} });
    expect(ok).toBe(false);
  });
});

describe('bindCopyButtons', () => {
  it('binds once per document and refuses duplicate registration', () => {
    const { doc } = makeFakeDocument();
    expect(bindCopyButtons(doc)).toBe(true);
    expect(bindCopyButtons(doc)).toBe(false);
    expect(bindCopyButtons(undefined)).toBe(false);
  });

  it('copies card code text, updates label + live region, and resets after delay', async () => {
    vi.useFakeTimers();
    try {
      const writeText = vi.fn().mockResolvedValue(undefined);
      const { doc, button, attrs, liveRegions, triggerClick } = makeFakeDocument({
        codeText: 'npx @mcptoolshop/site-theme init',
        title: 'Scaffold',
      });

      bindCopyButtons(doc, { navigator: { clipboard: { writeText } }, resetDelayMs: 500 });
      triggerClick(button);
      await Promise.resolve();
      await Promise.resolve();

      expect(writeText).toHaveBeenCalledWith('npx @mcptoolshop/site-theme init');
      expect(button.textContent).toBe('Copied!');
      expect(attrs.get('data-copied')).toBe('true');
      expect(liveRegions[0]?.textContent).toBe('Copied Scaffold');

      vi.advanceTimersByTime(500);
      expect(button.textContent).toBe('Copy');
      expect(attrs.has('data-copied')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ignores clicks outside copy buttons and cards with empty code', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const { doc, triggerClick } = makeFakeDocument({ codeText: '' });
    bindCopyButtons(doc, { navigator: { clipboard: { writeText } } });

    triggerClick({ closest: () => null });
    triggerClick();
    await Promise.resolve();
    expect(writeText).not.toHaveBeenCalled();
  });
});
