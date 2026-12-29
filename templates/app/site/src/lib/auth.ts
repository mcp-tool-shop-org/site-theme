/**
 * Client-side auth stub for static Astro sites.
 * Uses a simple cookie (`mcp_session=1`) to track auth state.
 * Replace with real auth when connecting to a backend.
 */

const SESSION_COOKIE = 'mcp_session';
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

/**
 * Validate a post-sign-in redirect target so it stays same-origin and within baseUrl.
 * Returns `fallback` for empty, malformed, cross-origin, backslash, control-char,
 * protocol-relative, non-HTTP(S), or base-prefix-confused targets.
 */
export function resolveSafeRedirect(
  rawNext: string | null,
  baseUrl: string,
  fallback: string,
  origin?: string,
): string {
  if (typeof rawNext !== 'string') return fallback;
  if (CONTROL_CHAR_RE.test(rawNext)) return fallback;
  const trimmed = rawNext.trim();
  if (!trimmed || trimmed.includes('\\') || trimmed.startsWith('//')) return fallback;

  const rawOrigin = origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
  try {
    const baseOrigin = new URL(rawOrigin).origin;
    if (baseOrigin === 'null') return fallback;

    const parsed = new URL(trimmed, baseOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fallback;
    if (parsed.origin !== baseOrigin) return fallback;
    // Reject scheme-relative quirks like "https:evil.example" without "//".
    if (!trimmed.startsWith('/') && !/^https?:\/\//i.test(trimmed)) return fallback;
    // Reject normalized protocol-relative paths (e.g. "/.//evil.example", "/a/..//evil.example", "<origin>//evil.example").
    if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) return fallback;

    const normalizedBase = baseUrl.startsWith('/') ? baseUrl : `/${baseUrl}`;
    const basePathNoSlash = normalizedBase.replace(/\/+$/, '');
    if (basePathNoSlash !== '') {
      const basePathWithSlash = `${basePathNoSlash}/`;
      if (parsed.pathname !== basePathNoSlash && !parsed.pathname.startsWith(basePathWithSlash)) {
        return fallback;
      }
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function isAuthenticated(): boolean {
  return document.cookie.split('; ').some((c) => c.startsWith(`${SESSION_COOKIE}=1`));
}

export function signIn(): void {
  document.cookie = `${SESSION_COOKIE}=1; path=/; SameSite=Lax; max-age=${60 * 60 * 24 * 7}`;
}

export function signOut(): void {
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0`;
}

/**
 * Auth guard — call from an inline <script> on protected pages.
 * Redirects to sign-in if not authenticated, reveals body if authenticated.
 *
 * Usage in Astro pages:
 *   <body style="opacity:0">
 *     ...
 *     <script>
 *       import { guardPage } from '../lib/auth';
 *       guardPage();
 *     </script>
 *   </body>
 */
export function guardPage(): void {
  if (!isAuthenticated()) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.replace(`${import.meta.env.BASE_URL}auth/sign-in?next=${next}`);
    return;
  }
  document.body.style.opacity = '1';
}

// --- RBAC ---

export type Role = 'owner' | 'admin' | 'member';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/**
 * Stubbed current user. Replace with session/token lookup
 * when connecting a real auth provider.
 */
export function getCurrentUser(): User {
  return { id: 'user_1', name: 'Jane Doe', email: 'jane@example.com', role: 'owner' };
}
