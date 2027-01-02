import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = join(import.meta.dirname, '..');
const COMP_DIR = join(ROOT_DIR, 'components');

function readComponent(name) {
  return readFileSync(join(COMP_DIR, name), 'utf-8');
}

function collectFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('safeHref integration across shared link components', () => {
  it('routes caller-supplied href bindings through safeHref', () => {
    for (const file of [
      'BaseLayout.astro',
      'Hero.astro',
      'PortfolioGrid.astro',
      'PricingGrid.astro',
      'CtaBanner.astro',
      'Sidebar.astro',
    ]) {
      const src = readComponent(file);
      expect(src, file).toContain("from '../lib/safe-href.mjs'");
      expect(src, file).toContain('safeHref(');
    }
  });

  it('does not bind raw caller repoUrl, primaryCta.href, secondaryCta.href, or item.href directly', () => {
    const baseLayout = readComponent('BaseLayout.astro');
    expect(baseLayout).not.toContain('href={repoUrl}');
    expect(baseLayout).toContain('const safeNav = nav.flatMap');
    expect(baseLayout).toContain('const href = safeHref(item.href)');
    expect(readComponent('Hero.astro')).not.toContain('href={primaryCta.href}');
    expect(readComponent('Hero.astro')).not.toContain('href={secondaryCta.href}');
    expect(readComponent('PortfolioGrid.astro')).not.toContain('href={item.href}');
    expect(readComponent('PricingGrid.astro')).not.toContain('href={tier.cta.href}');
    expect(readComponent('CtaBanner.astro')).not.toContain('href={cta.href}');
    expect(readComponent('Sidebar.astro')).not.toContain('href={item.href}');
  });
});

describe('FilterBar accessibility contract', () => {
  const src = readComponent('FilterBar.astro');

  it('uses role="group" with toggle buttons and aria-pressed instead of nav', () => {
    expect(src).toContain('role="group" aria-label="Filter by tag"');
    expect(src).not.toContain('<nav aria-label="Filter by tag"');
    expect(src).toContain('type="button"');
    expect(src).toContain('aria-pressed="true"');
    expect(src).toContain('aria-pressed="false"');
    expect(src).toContain('focus-visible:ring-2');
  });

  it('links a visible label with a unique per-instance id to the search input', () => {
    expect(src).toContain('searchLabel = ');
    expect(src).toContain('randomUUID()');
    expect(src).toContain('<label for={searchId}');
    expect(src).toContain('id={searchId}');
    expect(src).not.toContain('aria-label="Search items"');
  });

  it('renders a persistent live status region, guards duplicate binding, and debounces search announcements', () => {
    expect(src).toContain('role="status"');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('aria-atomic="true"');
    expect(src).toContain('data-filter-status');
    expect(src).toContain('dataset.filterBarBound');
    expect(src).toContain('No items match your filter');
    expect(src).toContain('Showing 1 item');
    expect(src).toContain('250');
  });
});

describe('Shared component semantics, decorative hiding, and overlay containment', () => {
  it('Hero copy button meets WCAG 2.5.8 >=24px target size', () => {
    const src = readComponent('Hero.astro');
    expect(src).toContain('min-h-6 min-w-6');
    expect(src).toContain('px-2.5 py-1');
    expect(src).not.toContain('px-2 py-0.5');
  });

  it('Sidebar and TableOfContents use <p> labels instead of skipped <h4> headings', () => {
    const sidebar = readComponent('Sidebar.astro');
    expect(sidebar).not.toContain('<h4');
    expect(sidebar).toContain("aria-current={isActive ? 'page' : undefined}");

    const toc = readComponent('TableOfContents.astro');
    expect(toc).not.toContain('<h4');
    expect(toc).toContain('<p class="mb-3 text-xs font-semibold uppercase tracking-wider text-dim">');
  });

  it('PortfolioGrid uses article cards, flat h3 headings, stretched primary link, sibling secondary link, and decorative hiding', () => {
    const src = readComponent('PortfolioGrid.astro');
    expect(src).toContain('<article');
    expect(src).toContain('<h3');
    expect(src).toContain('<h4');
    expect(src).toContain('after:absolute after:inset-0');
    expect(src).toContain('relative z-10');
    // [d79dd52d] Both grouped and flat secondaryAction links meet WCAG 2.5.8 >=24px target size
    const secondaryMatches =
      src.match(/relative z-10 inline-flex min-h-7 min-w-7 items-center rounded-sm px-1\.5 py-1\.5 -mx-1\.5/g) ?? [];
    expect(secondaryMatches.length).toBe(2);
    expect(src).toContain('alt=""');
    expect(src).not.toContain('thumbnail`}');
    expect(src).toContain('<div aria-hidden="true" class="flex h-12 w-12');
    expect(src).not.toContain('<a\n          href={item.href}');
  });

  it('TestimonialGrid hides decorative avatars and fallback initials', () => {
    const src = readComponent('TestimonialGrid.astro');
    expect(src).toContain('alt=""');
    expect(src).toContain('<div aria-hidden="true" class="flex h-10 w-10');
  });

  it('ContentSection hides decorative # glyph, makes <pre> blocks keyboard-focusable, and styles forced-colors focus outlines', () => {
    const src = readComponent('ContentSection.astro');
    expect(src).toContain('aria-hidden="true"');
    expect(src).toContain('group-focus-within:opacity-100');
    expect(src).toContain("from '../lib/accessible-code.mjs'");
    expect(src).toContain('makePreBlocksFocusable(content)');
    expect(src).toContain('set:html={accessibleContent}');
    expect(src).toContain('[&_pre:focus-visible]:outline-2');
    expect(src).toContain('[&_pre:focus-visible]:outline-offset-2');
    expect(src).toContain('[&_pre:focus-visible]:outline-accent');
  });

  it('CtaBanner contains its non-interactive decorative gradient overlay', () => {
    const src = readComponent('CtaBanner.astro');
    expect(src).toContain('<section class="relative mt-16 overflow-hidden');
    expect(src).toContain('aria-hidden="true" class="pointer-events-none absolute inset-0');
  });
});

describe('Interactive border contrast & keyboard-scrollable regions', () => {
  it('uses border-edge-interactive and focus-visible rings on PricingGrid and DocLayout controls', () => {
    const pricing = readComponent('PricingGrid.astro');
    expect(pricing).toContain('border-edge-interactive');
    expect(pricing).toContain('focus-visible:ring-2');

    const docLayout = readComponent('DocLayout.astro');
    expect(docLayout).toContain('<details class="mb-6 rounded-xl border border-edge-interactive');
    expect(docLayout).toContain('focus-visible:ring-2');
  });

  it('DataTable is keyboard-scrollable, emits region role only when labeled, and uses row headers', () => {
    const src = readComponent('DataTable.astro');
    expect(src).toContain('overflow-x-auto');
    expect(src).not.toContain('overflow-hidden');
    expect(src).toContain('tabindex="0"');
    expect(src).toContain("role={resolvedLabel ? 'region' : undefined}");
    expect(src).toContain('aria-label={resolvedLabel}');
    expect(src).not.toContain("label = 'Data table'");
    expect(src).toContain('<th scope="row"');

    const dogfoodIndex = readFileSync(join(import.meta.dirname, '..', 'site', 'src', 'pages', 'index.astro'), 'utf-8');
    expect(dogfoodIndex).toContain('<DataTable columns={s.columns} rows={s.rows} label={s.label ?? s.title} />');

    const defaultTpl = readFileSync(
      join(import.meta.dirname, '..', 'templates', 'default', 'index.astro.tpl'),
      'utf-8',
    );
    expect(defaultTpl).toContain('<DataTable columns={s.columns} rows={s.rows} label={s.label ?? s.title} />');
  });

  it('CodeCardGrid and Hero code blocks are keyboard-scrollable labeled <pre> regions with min-w-0 cards', () => {
    const cards = readComponent('CodeCardGrid.astro');
    expect(cards).toMatch(/<pre tabindex="0" role="region" aria-label=\{`\$\{c\.title\} code`\}/);
    expect(cards).toContain('min-w-0');
    expect(cards).toContain('focus-visible:ring-2');

    const hero = readComponent('Hero.astro');
    expect(hero).toMatch(/<pre tabindex="0" role="region" aria-label=\{`\$\{p\.label\} code`\}/);
    expect(hero).toContain('whitespace-pre');
    expect(hero).toContain('min-w-0');
    expect(hero).toContain('focus-visible:ring-2');
  });

  it('docs template and hero-less portfolio template always emit an <h1> main heading', () => {
    const docsTpl = readFileSync(join(ROOT_DIR, 'templates', 'docs', 'index.astro.tpl'), 'utf-8');
    expect(docsTpl).toMatch(/<h1[\s>][\s\S]*?\{config\.title\}[\s\S]*?<\/h1>/);

    const section = readComponent('Section.astro');
    expect(section).toContain("headingLevel?: 'h1' | 'h2'");
    expect(section).toContain("const HeadingTag = headingLevel === 'h1' ? 'h1' : 'h2';");
    expect(section).toContain('<HeadingTag');

    const portfolioTpl = readFileSync(join(ROOT_DIR, 'templates', 'portfolio', 'index.astro.tpl'), 'utf-8');
    expect(portfolioTpl).toContain("headingLevel={config.hero ? 'h2' : 'h1'}");
  });

  it('prevents 320px horizontal overflow across shared grid and hero components', () => {
    const featureGrid = readComponent('FeatureGrid.astro');
    expect(featureGrid).toContain('<div class="min-w-0 rounded-2xl border border-edge-subtle bg-surface p-6">');
    expect(featureGrid).toContain('break-words text-lg font-semibold');
    expect(featureGrid).toContain('break-words text-sm text-dim');

    const portfolioGrid = readComponent('PortfolioGrid.astro');
    const portfolioArticleMatches =
      portfolioGrid.match(/class="group relative flex min-w-0 flex-col rounded-2xl border border-edge-subtle/g) ?? [];
    expect(portfolioArticleMatches.length).toBe(2);
    expect(portfolioGrid.match(/class="mt-3 flex-1 break-words text-sm text-dim leading-relaxed"/g)?.length).toBe(2);

    const pricingGrid = readComponent('PricingGrid.astro');
    expect(pricingGrid).toContain("'relative flex min-w-0 flex-col rounded-2xl border p-6'");
    expect(pricingGrid).toContain('<span class="min-w-0 break-words">{f}</span>');

    const testimonialGrid = readComponent('TestimonialGrid.astro');
    expect(testimonialGrid).toContain('<div class="min-w-0 rounded-2xl border border-edge-subtle bg-surface p-6">');
    expect(testimonialGrid).toContain('<blockquote class="break-words text-body italic leading-relaxed">');
    expect(testimonialGrid).toContain('<div class="min-w-0">');

    const codeCardGrid = readComponent('CodeCardGrid.astro');
    expect(codeCardGrid).toContain('<h3 class="min-w-0 break-words text-lg font-semibold">{c.title}</h3>');

    const hero = readComponent('Hero.astro');
    expect(hero).toContain('inline-flex max-w-full items-center gap-2');
    expect(hero).toContain('<span class="min-w-0 break-words" set:html={badge} />');
    expect(hero).toContain('<h1 class="mt-6 break-words text-4xl font-semibold tracking-tight md:text-6xl">');
    expect(hero).toContain('<p class="min-w-0 break-words text-xs text-dim">{p.label}</p>');

    const dataTable = readComponent('DataTable.astro');
    expect(dataTable).toContain('max-w-full overflow-x-auto');
  });

  it('never uses outline-none in shared components or templates so forced-colors focus rings stay visible', () => {
    const files = [...collectFiles(COMP_DIR), ...collectFiles(join(ROOT_DIR, 'templates'))].filter((f) =>
      /\.(astro|tpl|css|mjs|ts)$/.test(f),
    );
    const hits = [];
    for (const file of files) {
      const src = readFileSync(file, 'utf-8');
      if (/\b(?:focus-visible:|focus:)?outline-none\b/.test(src)) {
        hits.push(file.slice(ROOT_DIR.length + 1));
      }
    }
    expect(hits).toEqual([]);
  });
});

describe('StarlightSearch WCAG 2.2 SC 4.1.3 persistent live status contract', () => {
  it('exports StarlightSearch.astro with a pre-mounted role="status" live region mirroring Pagefind messages', async () => {
    const pkg = JSON.parse(readFileSync(join(ROOT_DIR, 'package.json'), 'utf-8'));
    expect(pkg.exports['./components/StarlightSearch.astro']).toBe('./components/StarlightSearch.astro');

    const src = readComponent('StarlightSearch.astro');
    expect(src).toContain('data-st-search-status');
    expect(src).toContain('role="status"');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('aria-atomic="true"');
    expect(src).toContain("searchRoot.querySelector('.pagefind-ui__message')");
    expect(src).toContain('new MutationObserver(syncStatus)');
    expect(src).toContain('characterData: true');
    expect(src).toContain('liveStatus.textContent = nextMessage');
    expect(src).toContain('data-st-search-label');
    expect(src).toContain('Search documentation');
    expect(src).not.toContain("setAttribute('role', 'status')");
    expect(src).not.toContain("setAttribute('aria-live'");

    const { buildStarlightSearchOverride } = await import('../cli/init.mjs');
    expect(buildStarlightSearchOverride()).toBe(src);
    expect(readFileSync(join(ROOT_DIR, 'site', 'src', 'components', 'Search.astro'), 'utf-8')).toBe(src);
  });
});
