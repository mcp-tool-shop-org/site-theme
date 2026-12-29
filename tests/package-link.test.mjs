import { describe, expect, it } from 'vitest';
import { labelForPackageHost, resolveHandbookLink, resolvePackageLink } from '../lib/package-link.mjs';
import { safeHref } from '../lib/safe-href.mjs';

describe('safeHref', () => {
  it('allows safe http, https, mailto, and relative URLs', () => {
    expect(safeHref('https://example.com/path?a=1#top')).toBe('https://example.com/path?a=1#top');
    expect(safeHref('  http://example.com  ')).toBe('http://example.com');
    expect(safeHref('mailto:team@example.com')).toBe('mailto:team@example.com');
    expect(safeHref('#anchor')).toBe('#anchor');
    expect(safeHref('handbook/')).toBe('handbook/');
    expect(safeHref('/docs/intro')).toBe('/docs/intro');
    expect(safeHref('./guide/page.html')).toBe('./guide/page.html');
    expect(safeHref('../index.html')).toBe('../index.html');
    expect(safeHref('guide/v1:2')).toBe('guide/v1:2');
    expect(safeHref('search?q=a:b')).toBe('search?q=a:b');
  });

  it('rejects disallowed schemes, control chars, protocol-relative, backslash, and non-strings', () => {
    for (const bad of [
      '',
      '   ',
      null,
      undefined,
      42,
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '  javascript:void(0)  ',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'java\tscript:alert(1)',
      'https://example.com/\x00foo',
      'https://example.com/\x7ffoo',
      '//evil.example/path',
      '/\\evil.example',
      '\\evil.example',
      'https:evil.example',
      'http:evil.example',
      'ftp://example.com/file',
      'not a url:',
    ]) {
      expect(safeHref(bad), String(bad)).toBeNull();
    }
  });

  it('respects allowRelative and allowMailto options', () => {
    expect(safeHref('handbook/', { allowRelative: false })).toBeNull();
    expect(safeHref('/docs/intro', { allowRelative: false })).toBeNull();
    expect(safeHref('#section', { allowRelative: false })).toBeNull();
    expect(safeHref('mailto:team@example.com', { allowMailto: false })).toBeNull();
    expect(safeHref('https://example.com', { allowRelative: false, allowMailto: false })).toBe('https://example.com');
  });
});

describe('labelForPackageHost', () => {
  it('maps known registries', () => {
    expect(labelForPackageHost('www.npmjs.com')).toBe('npm');
    expect(labelForPackageHost('npmjs.com')).toBe('npm');
    expect(labelForPackageHost('pypi.org')).toBe('PyPI');
    expect(labelForPackageHost('crates.io')).toBe('crates.io');
    expect(labelForPackageHost('pkg.go.dev')).toBe('pkg.go.dev');
    expect(labelForPackageHost('rubygems.org')).toBe('RubyGems');
    expect(labelForPackageHost('search.maven.org')).toBe('Maven Central');
    expect(labelForPackageHost('central.sonatype.com')).toBe('Maven Central');
  });

  it('treats npmjs.com subdomains as npm', () => {
    expect(labelForPackageHost('registry.npmjs.com')).toBe('npm');
  });

  it('falls back to Package for unknown hosts', () => {
    expect(labelForPackageHost('packages.example.internal')).toBe('Package');
    expect(labelForPackageHost('')).toBe('Package');
  });
});

describe('resolvePackageLink', () => {
  it('prefers packageUrl over the npmUrl alias', () => {
    const link = resolvePackageLink({
      packageUrl: 'https://pypi.org/project/sovereignty-game/',
      npmUrl: 'https://www.npmjs.com/package/@mcptoolshop/site-theme',
    });
    expect(link).toEqual({ url: 'https://pypi.org/project/sovereignty-game/', label: 'PyPI' });
  });

  it('uses npmUrl as a back-compat alias', () => {
    const link = resolvePackageLink({ npmUrl: 'https://www.npmjs.com/package/@mcptoolshop/site-theme' });
    expect(link).toEqual({
      url: 'https://www.npmjs.com/package/@mcptoolshop/site-theme',
      label: 'npm',
    });
  });

  it('honours packageLabel over host derivation', () => {
    const link = resolvePackageLink({
      packageUrl: 'https://packages.example.internal/foo',
      packageLabel: 'Internal',
    });
    expect(link).toEqual({ url: 'https://packages.example.internal/foo', label: 'Internal' });
  });

  it('returns null when neither URL is set', () => {
    expect(resolvePackageLink({})).toBeNull();
    expect(resolvePackageLink({ packageUrl: '  ', npmUrl: '' })).toBeNull();
  });

  it('returns null for an unparseable or disallowed package URL', () => {
    expect(resolvePackageLink({ packageUrl: 'not a url' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: 'javascript:alert(1)' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: 'JaVaScRiPt:alert(1)' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: 'data:text/html,hi' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: 'vbscript:msgbox(1)' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: 'mailto:team@example.com' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: '//evil.example/pkg' })).toBeNull();
    expect(resolvePackageLink({ packageUrl: '/relative/pkg' })).toBeNull();
  });
});

describe('resolveHandbookLink', () => {
  it('returns null when handbookUrl is absent or blank', () => {
    expect(resolveHandbookLink()).toBeNull();
    expect(resolveHandbookLink({})).toBeNull();
    expect(resolveHandbookLink({ handbookUrl: '   ' })).toBeNull();
  });

  it('defaults label to Handbook and marks relative links as internal', () => {
    expect(resolveHandbookLink({ handbookUrl: 'handbook/' })).toEqual({
      url: 'handbook/',
      label: 'Handbook',
      isExternal: false,
    });
  });

  it('rejects disallowed handbook URL schemes', () => {
    expect(resolveHandbookLink({ handbookUrl: 'javascript:alert(1)' })).toBeNull();
    expect(resolveHandbookLink({ handbookUrl: 'data:text/html,hi' })).toBeNull();
    expect(resolveHandbookLink({ handbookUrl: 'mailto:team@example.com' })).toBeNull();
    expect(resolveHandbookLink({ handbookUrl: '//evil.example/docs' })).toBeNull();
  });

  it('honours custom handbookLabel and marks https URLs as external', () => {
    expect(
      resolveHandbookLink({
        handbookUrl: 'https://docs.example.com/guide/',
        handbookLabel: 'Docs',
      }),
    ).toEqual({
      url: 'https://docs.example.com/guide/',
      label: 'Docs',
      isExternal: true,
    });
  });
});
