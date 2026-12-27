/**
 * Resolve a registry-agnostic package link for BaseLayout.
 *
 * `packageUrl` is preferred; `npmUrl` is the back-compat alias. The visible
 * label is derived from the URL host unless `packageLabel` is set.
 */

const HOST_LABELS = {
  'www.npmjs.com': 'npm',
  'npmjs.com': 'npm',
  'pypi.org': 'PyPI',
  'www.pypi.org': 'PyPI',
  'crates.io': 'crates.io',
  'pkg.go.dev': 'pkg.go.dev',
  'rubygems.org': 'RubyGems',
  'www.rubygems.org': 'RubyGems',
  'search.maven.org': 'Maven Central',
  'central.sonatype.com': 'Maven Central',
  'repo.maven.apache.org': 'Maven Central',
};

/**
 * @param {string} hostname
 * @returns {string}
 */
export function labelForPackageHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  if (Object.hasOwn(HOST_LABELS, host)) return HOST_LABELS[host];
  if (host.endsWith('.npmjs.com')) return 'npm';
  return 'Package';
}

/**
 * @param {{ packageUrl?: string, npmUrl?: string, packageLabel?: string } | null} [input]
 * @returns {{ url: string, label: string } | null}
 */
export function resolvePackageLink(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const packageUrl = typeof src.packageUrl === 'string' ? src.packageUrl.trim() : '';
  const npmUrl = typeof src.npmUrl === 'string' ? src.npmUrl.trim() : '';
  const url = packageUrl || npmUrl;
  if (!url) return null;

  const override = typeof src.packageLabel === 'string' ? src.packageLabel.trim() : '';
  if (override) return { url, label: override };

  try {
    return { url, label: labelForPackageHost(new URL(url).hostname) };
  } catch {
    return { url, label: 'Package' };
  }
}

/**
 * Resolve an optional handbook documentation link for BaseLayout.
 *
 * Relative links (e.g. "handbook/") stay in-tab; http(s) URLs open in a new tab.
 *
 * @param {{ handbookUrl?: string, handbookLabel?: string } | null} [input]
 * @returns {{ url: string, label: string, isExternal: boolean } | null}
 */
export function resolveHandbookLink(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const url = typeof src.handbookUrl === 'string' ? src.handbookUrl.trim() : '';
  if (!url) return null;

  const override = typeof src.handbookLabel === 'string' ? src.handbookLabel.trim() : '';
  const label = override || 'Handbook';
  return { url, label, isExternal: /^https?:\/\//i.test(url) };
}
