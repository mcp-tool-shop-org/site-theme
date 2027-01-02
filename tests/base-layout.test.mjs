import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = readFileSync(join(import.meta.dirname, '..', 'components', 'BaseLayout.astro'), 'utf-8');

describe('BaseLayout.astro', () => {
  it('exposes a named head slot for consumer-injected meta', () => {
    expect(SRC).toMatch(/<slot\s+name=["']head["']\s*\/>/);
  });

  it('places the head slot before </head> so injected tags land in the document head', () => {
    const slot = SRC.search(/<slot\s+name=["']head["']\s*\/>/);
    const close = SRC.indexOf('</head>');
    expect(slot).toBeGreaterThan(-1);
    expect(close).toBeGreaterThan(slot);
  });

  it('emits default Open Graph tags from title/description', () => {
    expect(SRC).toContain('property="og:title"');
    expect(SRC).toContain('property="og:description"');
    expect(SRC).toContain('property="og:type"');
  });

  it('resolves packageUrl with npmUrl as a deprecated alias', () => {
    expect(SRC).toContain("from '../lib/package-link.mjs'");
    expect(SRC).toContain('resolvePackageLink');
    expect(SRC).toContain('packageUrl');
    expect(SRC).toContain('packageLabel');
    expect(SRC).toContain('packageLink.label');
  });

  it('does not hardcode the package button as npm', () => {
    expect(SRC).not.toMatch(/>npm</);
  });

  it('marks the decorative logoBadge monogram aria-hidden so screen readers read brandName cleanly', () => {
    expect(SRC).toMatch(/<span\s+aria-hidden="true"[^>]*>\s*\{logoBadge\}\s*<\/span>/);
  });

  it('resolves optional handbookUrl and handbookLabel in nav, mobile nav, and footer', () => {
    expect(SRC).toContain('resolveHandbookLink');
    expect(SRC).toContain('handbookUrl');
    expect(SRC).toContain('handbookLabel');
    expect(SRC).toContain('hasHandbookInNav');
    expect(SRC).toContain('handbookLink.url');
    expect(SRC).toContain('handbookLink.label');
  });

  it('55c7d7df: keeps focused skip link in normal flow above the header so it never obscures the site title', () => {
    expect(SRC).toContain('focus:static');
    expect(SRC).toContain('focus:min-h-[44px]');
    expect(SRC).not.toContain('focus:fixed focus:left-4 focus:top-4');
  });

  it('anchors mobile navigation to the header so it never clips off-screen at 320px and wires Escape/hash dismissal', () => {
    expect(SRC).toContain('<header class="relative flex flex-wrap items-center justify-between');
    expect(SRC).toContain('<details class="md:hidden" data-site-theme-mobile-nav>');
    expect(SRC).not.toContain('<details class="relative md:hidden">');
    expect(SRC).toContain('inset-x-0');
    expect(SRC).toContain('max-w-[calc(100vw-2rem)]');
    expect(SRC).toContain("from '../lib/mobile-nav.mjs'");
    expect(SRC).toContain('bindMobileNav()');
  });
});

describe('Copy buttons & template Handbook forwarding', () => {
  it('Hero and CodeCardGrid render accessible Copy buttons wired through lib/copy-button.mjs', () => {
    for (const file of ['Hero.astro', 'CodeCardGrid.astro']) {
      const src = readFileSync(join(import.meta.dirname, '..', 'components', file), 'utf-8');
      expect(src, file).toContain('data-copy-card');
      expect(src, file).toContain('data-site-theme-copy');
      expect(src, file).toContain('border-edge-interactive');
      expect(src, file).toContain("from '../lib/copy-button.mjs'");
      expect(src, file).toContain('bindCopyButtons()');
    }
  });

  it('every single-page template forwards handbookUrl and handbookLabel to BaseLayout', () => {
    for (const tpl of ['default', 'docs', 'portfolio', 'product', 'tool']) {
      const src = readFileSync(join(import.meta.dirname, '..', 'templates', tpl, 'index.astro.tpl'), 'utf-8');
      expect(src, tpl).toContain('handbookUrl={config.handbookUrl}');
      expect(src, tpl).toContain('handbookLabel={config.handbookLabel}');
    }
  });
});
