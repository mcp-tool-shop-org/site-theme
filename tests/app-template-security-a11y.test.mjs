import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const APP_SRC = join(import.meta.dirname, '..', 'templates', 'app', 'site', 'src');
const readApp = (relPath) => readFileSync(join(APP_SRC, relPath), 'utf-8');

async function loadTemplateModule(relPath) {
  const source = readApp(relPath);
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ESNext,
    },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

const { resolveSafeRedirect } = await loadTemplateModule('lib/auth.ts');
const { isEnabled } = await loadTemplateModule('lib/features.ts');
const { canManageTeam, canManageWorkspace, canViewBilling } = await loadTemplateModule('lib/policy.ts');

describe('resolveSafeRedirect', () => {
  const origin = 'https://mcp-tool-shop-org.github.io';
  const fallback = '/site-theme/app/acme/';

  it('allows valid same-origin paths with query and hash at root base', () => {
    expect(resolveSafeRedirect('/app/acme/?tab=billing#plan', '/', '/app/acme/', origin)).toBe(
      '/app/acme/?tab=billing#plan',
    );
  });

  it('allows valid same-origin paths under subdirectory BASE_URL with or without trailing slash', () => {
    expect(resolveSafeRedirect('/site-theme', '/site-theme/', fallback, origin)).toBe('/site-theme');
    expect(resolveSafeRedirect('/site-theme/', '/site-theme/', fallback, origin)).toBe('/site-theme/');
    expect(resolveSafeRedirect('/site-theme/app/startup/?view=list#top', '/site-theme/', fallback, origin)).toBe(
      '/site-theme/app/startup/?view=list#top',
    );
    expect(resolveSafeRedirect('/site-theme/app/acme/', '/site-theme', fallback, origin)).toBe('/site-theme/app/acme/');
    expect(resolveSafeRedirect('/site-theme/app/acme/', 'site-theme/', fallback, origin)).toBe('/site-theme/app/acme/');
  });

  it('normalizes valid same-origin absolute URLs to relative path+search+hash', () => {
    expect(resolveSafeRedirect(`${origin}/site-theme/app/acme/?a=1#b`, '/site-theme/', fallback, origin)).toBe(
      '/site-theme/app/acme/?a=1#b',
    );
  });

  it('defaults origin to https://localhost when omitted outside a browser', () => {
    expect(resolveSafeRedirect('/repo/app/acme/', '/repo/', '/repo/')).toBe('/repo/app/acme/');
    expect(resolveSafeRedirect('https://evil.example/repo/app/acme/', '/repo/', '/repo/')).toBe('/repo/');
  });

  it('rejects null, empty, and whitespace-only values', () => {
    expect(resolveSafeRedirect(null, '/site-theme/', fallback, origin)).toBe(fallback);
    expect(resolveSafeRedirect('', '/site-theme/', fallback, origin)).toBe(fallback);
    expect(resolveSafeRedirect('   \t\n ', '/site-theme/', fallback, origin)).toBe(fallback);
  });

  it('rejects dangerous schemes and scheme-relative quirks', () => {
    const payloads = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'https:evil.example',
      'http:evil.example',
      'ftp://mcp-tool-shop-org.github.io/site-theme/',
    ];
    for (const payload of payloads) {
      expect(resolveSafeRedirect(payload, '/site-theme/', fallback, origin), payload).toBe(fallback);
    }
  });

  it('rejects cross-origin, scheme-downgrade, protocol-relative, and backslash targets', () => {
    const payloads = [
      'https://evil.example',
      'https://evil.example/site-theme/app/acme/',
      'http://mcp-tool-shop-org.github.io/site-theme/app/acme/',
      '//evil.example/site-theme/app/acme/',
      '///evil.example',
      ' //evil.example',
      '/\\evil.example',
      '\\evil.example',
      '/site-theme/\\evil',
    ];
    for (const payload of payloads) {
      expect(resolveSafeRedirect(payload, '/site-theme/', fallback, origin), payload).toBe(fallback);
    }
  });

  it('rejects control characters including NUL, CR, LF, TAB, and DEL', () => {
    const payloads = [
      '/site-theme/app/acme/\u0000',
      '/site-theme/app/acme/\r\nSet-Cookie: a=b',
      '/site-theme/\napp/acme/',
      '/site-theme/\tapp/acme/',
      '/site-theme/app/\u001facme/',
      '/site-theme/app/\u007facme/',
    ];
    for (const payload of payloads) {
      expect(resolveSafeRedirect(payload, '/site-theme/', fallback, origin), JSON.stringify(payload)).toBe(fallback);
    }
  });

  it('prevents base-path prefix confusion and traversal outside baseUrl', () => {
    expect(resolveSafeRedirect('/repo-evil', '/repo/', '/repo/', origin)).toBe('/repo/');
    expect(resolveSafeRedirect('/repo-evil/app/acme/', '/repo/', '/repo/', origin)).toBe('/repo/');
    expect(resolveSafeRedirect('/repo-evil/app/acme/', '/repo', '/repo/', origin)).toBe('/repo/');
    expect(resolveSafeRedirect('/other/app/acme/', '/repo/', '/repo/', origin)).toBe('/repo/');
    expect(resolveSafeRedirect('/repo/../other', '/repo/', '/repo/', origin)).toBe('/repo/');
  });

  it('rejects normalized protocol-relative open-redirect bypasses on root baseUrl', () => {
    const rootFallback = '/app/acme/';
    const payloads = [
      '/.//evil.example',
      '/.//evil.example/path?a=1#b',
      '/a/..//evil.example',
      '/a/b/../..//evil.example',
      `${origin}//evil.example`,
      `${origin}//evil.example/login`,
      '/.///evil.example',
      '/a/..///evil.example',
      `${origin}///evil.example`,
    ];
    for (const payload of payloads) {
      expect(resolveSafeRedirect(payload, '/', rootFallback, origin), payload).toBe(rootFallback);
    }
  });

  it('rejects opaque or malformed origins', () => {
    expect(resolveSafeRedirect('/app/acme/', '/', '/app/acme/', 'null')).toBe('/app/acme/');
    expect(resolveSafeRedirect('/app/acme/', '/', '/app/acme/', 'not-a-url')).toBe('/app/acme/');
  });

  it('wires sign-in.astro submit handler through resolveSafeRedirect', () => {
    const src = readApp('pages/auth/sign-in.astro');
    expect(src).toContain("import { resolveSafeRedirect, signIn } from '../../lib/auth';");
    expect(src).toContain(
      "resolveSafeRedirect(params.get('next'), import.meta.env.BASE_URL, defaultUrl, window.location.origin)",
    );
    expect(src).toContain('window.location.replace(next);');
  });
});

describe('SaaS settings RBAC and feature flag guards', () => {
  it('verifies policy and default feature flags from real template modules', () => {
    expect(isEnabled('teams')).toBe(true);
    expect(isEnabled('billing')).toBe(true);
    expect(isEnabled('auditLog')).toBe(false);
    expect(isEnabled('apiKeys')).toBe(false);

    expect(canManageTeam('owner')).toBe(true);
    expect(canManageTeam('admin')).toBe(true);
    expect(canManageTeam('member')).toBe(false);

    expect(canViewBilling('owner')).toBe(true);
    expect(canViewBilling('admin')).toBe(true);
    expect(canViewBilling('member')).toBe(false);

    expect(canManageWorkspace('owner')).toBe(true);
    expect(canManageWorkspace('admin')).toBe(false);
    expect(canManageWorkspace('member')).toBe(false);
  });

  it('enforces both teams feature flag and canManageTeam on team.astro with AccessDenied fallback', () => {
    const src = readApp('pages/app/[workspace]/settings/team.astro');
    expect(src).toContain("import AccessDenied from '../../../../components/app/AccessDenied.astro';");
    expect(src).toContain("import { getCurrentUser } from '../../../../lib/auth';");
    expect(src).toContain("import { canManageTeam } from '../../../../lib/policy';");
    expect(src).toContain("import { isEnabled } from '../../../../lib/features';");
    expect(src).toMatch(/isEnabled\('teams'\)/);
    expect(src).toMatch(/&&\s*canManageTeam\(user\.role\)/);
    expect(src).toContain('<AccessDenied');
    expect(src).toMatch(/backHref=\{`\$\{base\}app\/\$\{workspace\}\/settings\/profile`\}/);
  });

  it('enforces both billing feature flag and canViewBilling on billing.astro with AccessDenied fallback', () => {
    const src = readApp('pages/app/[workspace]/settings/billing.astro');
    expect(src).toContain("import AccessDenied from '../../../../components/app/AccessDenied.astro';");
    expect(src).toContain("import { getCurrentUser } from '../../../../lib/auth';");
    expect(src).toContain("import { canViewBilling } from '../../../../lib/policy';");
    expect(src).toContain("import { isEnabled } from '../../../../lib/features';");
    expect(src).toMatch(/isEnabled\('billing'\)/);
    expect(src).toMatch(/&&\s*canViewBilling\(user\.role\)/);
    expect(src).toContain('<AccessDenied');
    expect(src).toMatch(/backHref=\{`\$\{base\}app\/\$\{workspace\}\/settings\/profile`\}/);
  });
});

describe('SaaS app template WCAG 2.2 AA contracts', () => {
  it('adds skip link and focusable main landmark to AppShell and AuthLayout', () => {
    const appShell = readApp('layouts/AppShell.astro');
    expect(appShell).toContain('href="#main"');
    expect(appShell).toContain('Skip to content');
    expect(appShell).toMatch(/sr-only\s+focus:not-sr-only/);
    expect(appShell).toMatch(/<main\s+id="main"\s+tabindex="-1"/);

    const authLayout = readApp('layouts/AuthLayout.astro');
    expect(authLayout).toContain('href="#main"');
    expect(authLayout).toContain('Skip to content');
    expect(authLayout).toMatch(/sr-only\s+focus:not-sr-only/);
    expect(authLayout).toMatch(/<header[\s>]/);
    expect(authLayout).toMatch(/<main\s+id="main"\s+tabindex="-1"/);
  });

  it('uses h1 headings, underlined inline links, and autocomplete on auth pages', () => {
    const signIn = readApp('pages/auth/sign-in.astro');
    expect(signIn).toMatch(/<h1[\s>]/);
    expect(signIn).not.toMatch(/<h2[\s>]/);
    expect(signIn).toContain('autocomplete="email"');
    expect(signIn).toContain('autocomplete="current-password"');
    expect(signIn).toMatch(/auth\/sign-up`\}[^>]*underline underline-offset-2/);
    expect(signIn).toMatch(/auth\/forgot-password`\}[^>]*underline underline-offset-2/);

    const signUp = readApp('pages/auth/sign-up.astro');
    expect(signUp).toMatch(/<h1[\s>]/);
    expect(signUp).not.toMatch(/<h2[\s>]/);
    expect(signUp).toContain('autocomplete="name"');
    expect(signUp).toContain('autocomplete="email"');
    expect(signUp).toContain('autocomplete="new-password"');
    expect(signUp).toMatch(/auth\/sign-in`\}[^>]*underline underline-offset-2/);

    const forgot = readApp('pages/auth/forgot-password.astro');
    expect(forgot).toMatch(/<h1[\s>]/);
    expect(forgot).not.toMatch(/<h2[\s>]/);
    expect(forgot).toContain('autocomplete="email"');
    expect(forgot).toMatch(/auth\/sign-in`\}[^>]*underline underline-offset-2/);
  });

  it('uses a pre-mounted role=status live region without innerHTML in forgot-password.astro', () => {
    const forgot = readApp('pages/auth/forgot-password.astro');
    expect(forgot).not.toContain('innerHTML');
    expect(forgot).toContain('id="forgot-status"');
    expect(forgot).toContain('role="status"');
    expect(forgot).toContain('aria-live="polite"');
    expect(forgot).toContain('tabindex="-1"');
    expect(forgot).toContain('form.hidden = true');
    expect(forgot).toContain('statusEl.textContent =');
    expect(forgot).toContain('statusEl.hidden = false');
    expect(forgot).toContain('statusEl.focus()');
  });

  it('defines unique nav landmarks, aria-current states, and semantic breadcrumbs', () => {
    const sidebar = readApp('components/app/Sidebar.astro');
    expect(sidebar).toContain('aria-label="Primary navigation"');
    expect(sidebar).toContain("aria-current={activeNav === item.key ? 'page' : undefined}");
    expect(sidebar).toContain('<span aria-hidden="true" class="text-base">{item.icon}</span>');

    const settingsNav = readApp('components/app/SettingsNav.astro');
    expect(settingsNav).toContain('aria-label="Settings navigation"');
    expect(settingsNav).toContain("aria-current={activeSetting === key ? 'page' : undefined}");

    const breadcrumbs = readApp('components/app/Breadcrumbs.astro');
    expect(breadcrumbs).toContain('aria-label="Breadcrumb"');
    expect(breadcrumbs).toMatch(/<ol[\s>]/);
    expect(breadcrumbs).toMatch(/<li[\s>]/);
    expect(breadcrumbs).toContain('aria-current="page"');
    expect(breadcrumbs).toMatch(/aria-hidden="true"[^>]*>\/<\/span>/);
  });

  it('preserves high-contrast focus outlines and wires autocomplete and help text in FormField and Topbar', () => {
    const formField = readApp('components/app/FormField.astro');
    expect(formField).not.toContain('focus:outline-none');
    expect(formField).toContain('border-edge-interactive');
    expect(formField).toContain('focus-visible:outline-2');
    expect(formField).toContain('focus-visible:outline-offset-2');
    expect(formField).toContain('focus-visible:outline-accent');
    expect(formField).toContain('autocomplete?: string');
    expect(formField).toContain('autocomplete={autocomplete}');
    expect(formField).toMatch(/`\$\{name\}-help`/);
    expect(formField).toContain('aria-describedby={helpId}');
    expect(formField).toContain('<p id={helpId}');

    const topbar = readApp('components/app/Topbar.astro');
    expect(topbar).not.toContain('focus:outline-none');
    expect(topbar).toContain('border-edge-interactive');
    expect(topbar).toContain('focus-visible:outline-2');
    expect(topbar).toContain('focus-visible:outline-offset-2');
    expect(topbar).toContain('focus-visible:outline-accent');
    expect(topbar).toContain('flex-wrap');
    expect(topbar).toContain('w-full sm:w-48');
  });

  it('supports 320px responsive reflow across AppShell, Sidebar, SettingsLayout, and SettingsNav', () => {
    const appShell = readApp('layouts/AppShell.astro');
    expect(appShell).toContain('flex-col md:flex-row');
    expect(appShell).toContain('overflow-x-clip');

    const sidebar = readApp('components/app/Sidebar.astro');
    expect(sidebar).toContain('w-full md:w-56');
    expect(sidebar).toContain('id="sidebar-nav-toggle"');
    expect(sidebar).toContain('aria-expanded="false"');
    expect(sidebar).toContain('aria-controls="sidebar-primary-nav"');
    expect(sidebar).not.toContain('aria-label="Toggle primary navigation"');
    expect(sidebar).toMatch(/<button[\s\S]*?id="sidebar-nav-toggle"[\s\S]*?>\s*Menu\s*<\/button>/);
    expect(sidebar).toContain('Escape');

    const topbar = readApp('components/app/Topbar.astro');
    expect(topbar).not.toMatch(/\b(?:sm:)?order-\d+\b/);
    const wsPos = topbar.indexOf('<WorkspaceSwitcher');
    const userPos = topbar.indexOf('<UserMenu');
    const searchPos = topbar.indexOf('type="search"');
    expect(wsPos).toBeGreaterThan(-1);
    expect(userPos).toBeGreaterThan(wsPos);
    expect(searchPos).toBeGreaterThan(userPos);

    const settingsLayout = readApp('layouts/SettingsLayout.astro');
    expect(settingsLayout).toContain('flex-col md:flex-row');

    const settingsNav = readApp('components/app/SettingsNav.astro');
    expect(settingsNav).toContain('w-full md:w-44');
    expect(settingsNav).toContain('flex-wrap md:flex-col');
  });

  it('makes SaaS DataTable keyboard-focusable with horizontal scroll, col/row headers, and conditional region role', () => {
    const table = readApp('components/app/DataTable.astro');
    expect(table).toContain('overflow-x-auto');
    expect(table).not.toContain('overflow-hidden');
    expect(table).toContain('tabindex="0"');
    expect(table).toContain('scope="col"');
    expect(table).toContain('scope="row"');
    expect(table).toContain("role={resolvedLabel ? 'region' : undefined}");

    expect(readApp('pages/app/[workspace]/index.astro')).toContain('label="Recent activity"');
    expect(readApp('pages/app/[workspace]/projects/index.astro')).toContain('label="Projects"');
    expect(readApp('pages/app/[workspace]/settings/team.astro')).toContain('label="Team members"');
  });

  it('adds autocomplete on settings forms, labeled project tablist semantics, menu Escape/ARIA states, and decorative aria-hidden', () => {
    const profile = readApp('pages/app/[workspace]/settings/profile.astro');
    expect(profile).toContain('autocomplete="name"');
    expect(profile).toContain('autocomplete="email"');
    expect(profile).toContain('autocomplete="organization-title"');

    const security = readApp('pages/app/[workspace]/settings/security.astro');
    expect(security).toContain('autocomplete="current-password"');
    expect(security).toContain('autocomplete="new-password"');
    expect(security).toContain('<button type="button"');

    const projectDetail = readApp('pages/app/[workspace]/projects/[id].astro');
    expect(projectDetail).toContain('<nav aria-label="Project sections"');
    expect(projectDetail).toContain('role="tablist"');
    expect(projectDetail).toContain('role="tab"');
    expect(projectDetail).toContain('type="button"');
    expect(projectDetail).toContain("aria-selected={i === 0 ? 'true' : 'false'}");
    expect(projectDetail).toContain("aria-current={i === 0 ? 'page' : undefined}");
    expect(projectDetail).toContain('role="tabpanel"');

    const wsSwitcher = readApp('components/app/WorkspaceSwitcher.astro');
    expect(wsSwitcher).toContain('aria-haspopup="menu"');
    expect(wsSwitcher).toContain('aria-expanded="false"');
    expect(wsSwitcher).toContain('role="menu"');
    expect(wsSwitcher).toContain('tabindex="-1"');
    expect(wsSwitcher).toContain("e.key === 'ArrowDown'");
    expect(wsSwitcher).toContain("e.key === 'ArrowUp'");
    expect(wsSwitcher).toContain("e.key === 'Home'");
    expect(wsSwitcher).toContain("e.key === 'End'");
    expect(wsSwitcher).toContain("e.key === 'Tab'");
    expect(wsSwitcher).toContain("e.key === 'Escape'");
    expect(wsSwitcher).toContain('<span aria-hidden="true" class="text-dim text-xs shrink-0">&#9662;</span>');

    const userMenu = readApp('components/app/UserMenu.astro');
    expect(userMenu).toContain('aria-haspopup="menu"');
    expect(userMenu).toContain('aria-expanded="false"');
    expect(userMenu).toContain('role="menu"');
    expect(userMenu).toContain('tabindex="-1"');
    expect(userMenu).toContain("e.key === 'ArrowDown'");
    expect(userMenu).toContain("e.key === 'ArrowUp'");
    expect(userMenu).toContain("e.key === 'Home'");
    expect(userMenu).toContain("e.key === 'End'");
    expect(userMenu).toContain("e.key === 'Tab'");
    expect(userMenu).toContain("e.key === 'Escape'");

    expect(readApp('components/app/EmptyState.astro')).toContain('<span aria-hidden="true"');
    expect(readApp('components/app/AccessDenied.astro')).toContain('<span aria-hidden="true"');
    expect(readApp('components/app/PlanCards.astro')).toContain('<span aria-hidden="true"');
    expect(readApp('components/app/PlanCards.astro')).toContain('type="button"');
    expect(readApp('components/app/FormField.astro')).toContain(
      '<span aria-hidden="true" class="text-accent">*</span>',
    );
  });
});
