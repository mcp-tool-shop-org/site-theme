import type { SiteConfig } from '@mcptoolshop/site-theme';

export const config: SiteConfig = {
  title: '@mcptoolshop/site-theme',
  description:
    'Multi-template Astro toolkit for landing pages, docs, product sites, portfolios, and SaaS dashboards — plus front-door, the AI-native README / AGENTS.md / llms.txt verifier and MCP server. Dark palette, Tailwind CSS v4, GitHub Pages ready.',
  logoBadge: 'ST',
  brandName: 'site-theme',
  repoUrl: 'https://github.com/mcp-tool-shop-org/site-theme',
  handbookUrl: 'handbook/',
  packageUrl: 'https://www.npmjs.com/package/@mcptoolshop/site-theme',
  footerText: 'MIT Licensed',

  hero: {
    badge: 'v2.4 · Astro Toolkit + Front-Door Verifier',
    headline: 'Human & agent front doors,',
    headlineAccent: 'zero fuss.',
    description:
      'Six Astro templates — landing page, docs, product, portfolio, SaaS app, and tool — paired with <strong>front-door</strong>, a zero-dependency verifier and stdio MCP server for README.md, AGENTS.md, and llms.txt.',
    primaryCta: { href: '#quick-start', label: 'Get started' },
    secondaryCta: { href: 'handbook/', label: 'Read the Handbook' },
    previews: [
      { label: 'Scaffold', code: 'npx @mcptoolshop/site-theme init --template tool' },
      { label: 'Configure', code: 'site/src/site-config.ts' },
      { label: 'Verify', code: 'npx @mcptoolshop/site-theme front-door verify' },
    ],
  },

  sections: [
    {
      kind: 'features',
      id: 'features',
      title: 'What you get',
      subtitle: 'Two pillars for a repository front-of-house: human sites and verified agent docs.',
      features: [
        {
          title: 'Six CI-tested templates',
          desc: 'Default landing page, docs, product, portfolio, 31-page multi-tenant SaaS app, and CLI/MCP tool template.',
        },
        {
          title: 'Front-door verifier & MCP',
          desc: 'Zero-dependency Node.js verifier and stdio MCP server checking README.md, AGENTS.md, and llms.txt against codebase truth.',
        },
        {
          title: 'WCAG AA/AAA token palette',
          desc: '14 semantic CSS custom properties — AAA typography, inverted CTAs, and >=3:1 WCAG 1.4.11 interactive form borders.',
        },
        {
          title: 'Optional peer dependencies',
          desc: 'Non-Astro Python, Rust, Go, and Node CLIs can run front-door without pulling Astro or Vite under npm v7+.',
        },
        {
          title: 'Safe-by-default code & API cards',
          desc: 'CodeCardGrid and ApiList escape TypeScript <T> generics and CLI <arg> placeholders automatically unless rawHtml is opted into.',
        },
        {
          title: 'GitHub Pages & Starlight ready',
          desc: 'One CLI wires Astro 7, Tailwind CSS v4 @source scanning, GitHub Pages CI, and optional Starlight handbooks.',
        },
      ],
    },
    {
      kind: 'data-table',
      id: 'templates',
      title: 'Templates',
      subtitle: 'Pick a starting point. Every template is built in CI on every push and pull request.',
      columns: ['Template', 'Description', 'Pages'],
      rows: [
        ['default', 'Project landing page with hero, features, tables, code cards, and API list', '1'],
        ['docs', 'Documentation site with sidebar navigation, table of contents, and content sections', '1'],
        ['product', 'Marketing landing page with social proof, pricing tiers, testimonials, and CTA banner', '1'],
        ['portfolio', 'Filterable, searchable catalog grid for tools, projects, or collections', '1'],
        ['app', 'Multi-tenant SaaS dashboard with RBAC, feature flags, and workspace routing', '31'],
        ['tool', 'CLI / MCP / package landing page with quickstart, commands, workflow, and proof', '1'],
      ],
    },
    {
      kind: 'code-cards',
      id: 'quick-start',
      title: 'Quick start',
      subtitle: 'From zero to deployed on GitHub Pages in minutes.',
      cards: [
        {
          title: 'Scaffold a site or Starlight handbook',
          code: `npx @mcptoolshop/site-theme init
npx @mcptoolshop/site-theme handbook --accent emerald
cd site && npm install
npm run dev`,
        },
        {
          title: 'Edit site/src/site-config.ts',
          code: `import type { SiteConfig } from '@mcptoolshop/site-theme';

// Single-page templates use site/src/site-config.ts
// (--template app uses site/src/config/site.config.ts)
export const config: SiteConfig = {
  title: '@mcptoolshop/my-tool',
  description: 'What my tool does.',
  logoBadge: 'MT',
  brandName: 'my-tool',
  repoUrl: 'https://github.com/mcp-tool-shop-org/my-tool',
  packageUrl: 'https://www.npmjs.com/package/@mcptoolshop/my-tool',
  footerText: 'MIT Licensed',
  hero: { /* ... */ },
  sections: [ /* ... */ ],
};`,
        },
        {
          title: 'Override design tokens',
          code: `/* site/src/styles/global.css */
@import "tailwindcss";
@import "@mcptoolshop/site-theme/styles/theme.css";
@source "../../node_modules/@mcptoolshop/site-theme";

@theme {
  --color-accent: #60a5fa;
  --color-surface: #0a0a1a;
  --color-action: #60a5fa;
}`,
        },
        {
          title: 'Deploy to GitHub Pages',
          code: `# 1. Push to GitHub (.github/workflows/pages.yml is scaffolded)
git push

# 2. Repo -> Settings -> Pages -> Source -> "GitHub Actions"
# 3. Push any change to site/ to deploy`,
        },
      ],
    },
    {
      kind: 'code-cards',
      id: 'front-door',
      title: 'Front Door',
      subtitle:
        'Zero-dependency verifier and stdio MCP server for README.md, AGENTS.md, llms.txt, and CLAUDE.md across 5 evidence channels.',
      cards: [
        {
          title: 'Audit & scaffold via CLI',
          code: `npx @mcptoolshop/site-theme front-door verify
npx @mcptoolshop/site-theme front-door verify --run-doctests
npx @mcptoolshop/site-theme front-door init
npx @mcptoolshop/site-theme front-door standard
npx @mcptoolshop/site-theme front-door eval`,
        },
        {
          title: 'Programmatic gate (zero Astro deps required)',
          code: `import { verify } from '@mcptoolshop/site-theme/front-door';

const scorecard = verify({ root: process.cwd() });
if (!scorecard.gate.pass) {
  console.error(scorecard.findings);
  process.exit(1);
}`,
        },
        {
          title: 'Stdio MCP server (read-only by default)',
          code: `# Read-only MCP mode (readOnlyHint: true; doctests disabled)
npx @mcptoolshop/site-theme front-door mcp

# Explicit operator opt-in for child-process JS doctests
npx @mcptoolshop/site-theme front-door mcp --allow-doctests`,
        },
        {
          title: 'Five evidence channels',
          code: `references   -> file paths, package scripts, and local links
minimality   -> AGENTS.md budget & README duplication checks
doctest      -> example imports vs package.json exports
attestation  -> provenance claims vs build attestations
gherkin      -> behavioral claim verification & risk buckets`,
        },
      ],
    },
    {
      kind: 'api',
      id: 'components',
      title: 'Components',
      subtitle: 'All 18 uncompiled Astro components, individually importable via @mcptoolshop/site-theme/components/<Name>.astro.',
      apis: [
        {
          signature: 'BaseLayout(title, description, logoBadge, brandName, nav?, handbookUrl?, handbookLabel?, repoUrl, packageUrl?, packageLabel?, footerText, slot:head)',
          description: 'Full page shell with skip link, decorative aria-hidden logo badge, optional Handbook nav/footer link, mobile <details> menu, default OG tags, and footer.',
        },
        {
          signature: 'DocLayout(sidebar: SidebarGroup[], currentPath: string)',
          description: 'Two-column documentation shell with mobile collapsible sidebar and sticky desktop navigation.',
        },
        {
          signature: 'Hero(badge, headline, headlineAccent, description, primaryCta, secondaryCta, previews?)',
          description: 'Gradient hero with status badge, headline, dual CTAs, and optional copyable code preview cards.',
        },
        {
          signature: 'Section(id: string, title: string, subtitle?: string)',
          description: 'Anchor section wrapper with heading, optional subtitle, and default content slot.',
        },
        {
          signature: 'FeatureGrid(features: { title: string; desc: string }[])',
          description: 'Responsive 3-column feature card grid.',
        },
        {
          signature: 'DataTable(columns: string[], rows: string[][], label?: string)',
          description: 'Bordered semantic table with keyboard-scrollable region and emphasized first-column row headers.',
        },
        {
          signature: 'CodeCardGrid(cards: { title: string; code: string; rawHtml?: boolean; copyable?: boolean }[])',
          description: '2-column dark code card grid with built-in Copy controls. Escapes <T> and <arg> text by default; set rawHtml: true for sanitized HTML.',
        },
        {
          signature: 'ApiList(apis: { signature: string; description: string; rawSignatureHtml?: boolean; rawDescriptionHtml?: boolean }[])',
          description: 'Stacked API reference cards. Signature and description escape <T> and <input> by default; set rawSignatureHtml or rawDescriptionHtml for sanitized HTML.',
        },
        {
          signature: 'ContentSection(id: string, title: string, content: string)',
          description: 'Anchor-linked rich HTML content block rendered via set:html for docs templates.',
        },
        {
          signature: 'SocialProof(headline?: string, stats?: { value: string; label: string }[])',
          description: 'Trust-signal metrics bar with headline and stat pairs for product pages.',
        },
        {
          signature: 'PricingGrid(tiers?: PricingTier[])',
          description: 'Responsive pricing tier cards with optional highlighted "Popular" badge and feature lists.',
        },
        {
          signature: 'TestimonialGrid(testimonials?: { quote: string; author: string; role: string; avatarUrl?: string }[])',
          description: '2-column customer quote cards with automatic author-initials avatar fallback.',
        },
        {
          signature: 'CtaBanner(headline: string, description?: string, cta: { href: string; label: string })',
          description: 'Full-width call-to-action banner.',
        },
        {
          signature: 'FilterBar(tags: string[], searchable?: boolean, searchPlaceholder?: string, searchLabel?: string)',
          description: 'Client-side search input and tag filter pills with visible label, live status, and >=3:1 WCAG 1.4.11 interactive borders.',
        },
        {
          signature: 'PortfolioGrid(items: PortfolioItem[], columns?: 2 | 3 | 4, groupByCategory?: boolean)',
          description: 'Configurable catalog grid with status badges, category grouping, and badge fallbacks.',
        },
        {
          signature: 'Sidebar(groups: SidebarGroup[], currentPath?: string)',
          description: 'Grouped documentation navigation list with active-route highlighting.',
        },
        {
          signature: 'TableOfContents(headings?: { text: string; id: string; depth: 2 | 3 }[])',
          description: 'On-page heading navigation indented by heading depth.',
        },
        {
          signature: 'StarlightSearch()',
          description: 'WCAG 2.2 SC 2.5.3 & 4.1.3 Starlight Search override: removes inline shortcut text from the accessible button name and mirrors Pagefind status messages into a persistent polite live region.',
        },
      ],
    },
    {
      kind: 'data-table',
      id: 'tokens',
      title: 'Design tokens',
      subtitle: 'All 14 semantic CSS custom properties in styles/theme.css. Override any token via @theme.',
      columns: ['Token', 'Default', 'Used for'],
      rows: [
        ['--color-surface', '#09090b', 'Page background'],
        ['--color-surface-raised', '#18181b', 'Elevated elements, code blocks'],
        ['--color-surface-strong', '#27272a', 'Badges, emphasized backgrounds'],
        ['--color-edge', '#27272a', 'Primary decorative borders'],
        ['--color-edge-subtle', '#18181b', 'Card and table hairline borders'],
        ['--color-edge-interactive', '#71717a', 'Interactive inputs & controls (>=3.0:1 WCAG 1.4.11 contrast)'],
        ['--color-heading', '#fafafa', 'Headings, primary text (19.06:1 AAA)'],
        ['--color-body', '#e4e4e7', 'Body and secondary text (15.68:1 AAA)'],
        ['--color-muted', '#d4d4d8', 'Muted text (13.46:1 AAA)'],
        ['--color-dim', '#a1a1aa', 'Labels, descriptions (5.81:1–7.76:1 AA/AAA)'],
        ['--color-accent', '#34d399', 'Status indicators and focus rings (7.75:1–10.35:1 AAA)'],
        ['--color-action', '#fafafa', 'Primary button background (19.06:1 AAA)'],
        ['--color-action-text', '#09090b', 'Primary button text'],
        ['--color-action-hover', '#e4e4e7', 'Primary button hover background (15.68:1 AAA)'],
      ],
    },
  ],
};
