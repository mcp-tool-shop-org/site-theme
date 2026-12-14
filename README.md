<p align="center">
  <a href="README.md">English</a> | <a href="README.ja.md">日本語</a> | <a href="README.zh.md">中文</a> | <a href="README.es.md">Español</a> | <a href="README.fr.md">Français</a> | <a href="README.hi.md">हिन्दी</a> | <a href="README.it.md">Italiano</a> | <a href="README.pt-BR.md">Português (BR)</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/mcp-tool-shop-org/site-theme/main/assets/preview.png" alt="site-theme preview" width="800" />
</p>

<h1 align="center">@mcptoolshop/site-theme</h1>

<p align="center">
  Multi-template Astro toolkit for landing pages, docs, product sites, portfolios, and SaaS dashboards —<br/>
  plus <strong>front-door</strong>, the verifier for a repo's AI-native README / AGENTS.md / llms.txt.<br/>
  Dark palette · Tailwind CSS v4 · GitHub Pages ready.
</p>

<p align="center">
  <a href="https://github.com/mcp-tool-shop-org/site-theme/actions/workflows/ci.yml"><img src="https://github.com/mcp-tool-shop-org/site-theme/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@mcptoolshop/site-theme"><img src="https://img.shields.io/npm/v/@mcptoolshop/site-theme" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/templates-default_·_docs_·_product_·_portfolio_·_app_·_tool-34d399" alt="Templates: default · docs · product · portfolio · app · tool" />
  <a href="https://mcp-tool-shop-org.github.io/site-theme/"><img src="https://img.shields.io/badge/Landing_Page-live-blue" alt="Landing Page" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/mcp-tool-shop-org/site-theme"><img src="https://api.scorecard.dev/projects/github.com/mcp-tool-shop-org/site-theme/badge" alt="OpenSSF Scorecard" /></a>
  <a href="https://www.bestpractices.dev/projects/17788"><img src="https://www.bestpractices.dev/projects/17788/badge" alt="OpenSSF Best Practices" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-brightgreen" alt="MIT License" /></a>
</p>

[![M8ven Score](https://m8ven.ai/badge/mcp/mcp-tool-shop-org/site-theme)](https://m8ven.ai/mcp/mcp-tool-shop-org/site-theme?s=readme)

<p align="center">
  <a href="#templates">Templates</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="#front-door">Front Door</a> &middot;
  <a href="#design-tokens">Design Tokens</a> &middot;
  <a href="#components">Components</a> &middot;
  <a href="#deploy">Deploy</a> &middot;
  <a href="#license">License</a>
</p>

---

## Templates

Pick a template, scaffold, build. Every template ships CI-tested and GitHub Pages-ready.

| Template | Description | Pages |
|----------|-------------|-------|
| **default** | Project landing page with hero, features, and code examples | 1 |
| **docs** | Documentation site with sidebar navigation and content sections | 1 |
| **product** | Marketing landing page with pricing, testimonials, and CTAs | 1 |
| **portfolio** | Filterable catalog grid for tools, projects, or any collection | 1 |
| **app** | Multi-tenant SaaS dashboard with RBAC, feature flags, and workspace routing | 31 |
| **tool** | CLI / MCP / npm package landing page with commands, workflow, and proof | 1 |

```bash
npx @mcptoolshop/site-theme list-templates            # see all options
npx @mcptoolshop/site-theme list-templates --json      # machine-readable output
npx @mcptoolshop/site-theme init --template app        # scaffold a template
npx @mcptoolshop/site-theme init --template app --dry-run   # preview files
npx @mcptoolshop/site-theme init --out ../other-repo   # scaffold into another directory
```

---

## Quick Start

### Scaffold a new site

```bash
npx @mcptoolshop/site-theme init
cd site && npm install
npm run dev
```

This creates a `site/` directory with Astro 7 + Tailwind + theme wired up, plus a GitHub Pages workflow. The CSS import, `@source` path, and base path are all pre-configured — no manual setup needed. Existing consumers on Astro 5 or 6 keep working (`peerDependencies.astro` is `>=5`).

### Edit your content

All page content lives in `site/src/site-config.ts`. Edit the config object to customize your landing page:

```typescript
import type { SiteConfig } from '@mcptoolshop/site-theme';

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
};
```

---

## Front Door

site-theme renders a repo's **human** front door; **front-door** verifies its **agent/machine** front door — the README, `AGENTS.md`, and `llms.txt` that humans, agents, and tooling read first. It is verify-first: it doesn't write prose for you, it proves your prose is true and minimal.

```bash
npx @mcptoolshop/site-theme front-door verify                  # audit; exits 1 if the gate fails
npx @mcptoolshop/site-theme front-door verify --run-doctests   # also compile/run fenced JS examples
npx @mcptoolshop/site-theme front-door init                    # scaffold a minimal, verify-clean front door
npx @mcptoolshop/site-theme front-door standard                # print the front-door spine
npx @mcptoolshop/site-theme front-door eval                    # the verifier's self-eval receipt
npx @mcptoolshop/site-theme front-door mcp                     # start the MCP server (agents call verify)
```

It routes each documented claim to the evidence that can back it — dead paths / scripts / links, AGENTS.md↔README duplication, status-badge distrust, example imports vs real `exports` (and, with `--run-doctests`, that the examples actually compile and run), provenance claims vs real attestation, and bloat (length / readability / directive budget for `AGENTS.md`). Findings are risk-ordered into four buckets: Verified / Contradicted / Missing / Unverifiable.

Use it programmatically (shipcheck consumes this):

```js
import { verify } from '@mcptoolshop/site-theme/front-door';

const scorecard = verify({ root: process.cwd() });
if (!scorecard.gate.pass) process.exit(1);
```

Or let an agent call it: `front-door mcp` starts a zero-dependency MCP server (stdio) exposing `front_door_verify` (read-only by default; pass `--allow-doctests` at server startup to opt into executable JS doctests) — the agent receives the same structured scorecard.

See the [Front Door reference](docs/front-door.md) and [Architecture & Upgrade Guide](ARCHITECTURE.md) for the full channel list, boundaries, and `1.x → 2.x` migration notes.

---

## Design Tokens

The theme ships semantic design tokens via `styles/theme.css`. Components reference these tokens instead of hardcoded colors, so you can reskin the entire theme by overriding a few values.

### Default tokens

| Token | Default | Used for |
|-------|---------|----------|
| `--color-surface` | `#09090b` | Page background |
| `--color-surface-raised` | `#18181b` | Elevated elements, code blocks |
| `--color-surface-strong` | `#27272a` | Badges, emphasized backgrounds |
| `--color-edge` | `#27272a` | Primary decorative borders |
| `--color-edge-subtle` | `#18181b` | Card / table hairline borders |
| `--color-edge-interactive` | `#71717a` | Interactive inputs & controls (`>= 3.0:1` WCAG 1.4.11) |
| `--color-heading` | `#fafafa` | Headings, primary text |
| `--color-body` | `#e4e4e7` | Body / secondary text |
| `--color-muted` | `#d4d4d8` | Muted text |
| `--color-dim` | `#a1a1aa` | Labels, descriptions |
| `--color-accent` | `#34d399` | Status indicators |
| `--color-action` | `#fafafa` | Primary button background |
| `--color-action-text` | `#09090b` | Primary button text |
| `--color-action-hover` | `#e4e4e7` | Primary button hover |

### Customizing

Override any token in your site's `global.css` by adding a `@theme` block after the imports:

```css
@import "tailwindcss";
@import "@mcptoolshop/site-theme/styles/theme.css";
@source "../../node_modules/@mcptoolshop/site-theme";

/* Override tokens */
@theme {
  --color-accent: #60a5fa;          /* blue status dot   */
  --color-surface: #0a0a1a;         /* navy background   */
  --color-action: #60a5fa;          /* blue buttons      */
  --color-action-hover: #3b82f6;
}
```

Tokens generate standard Tailwind v4 utilities (`bg-surface`, `text-heading`, `border-edge`, etc.) so you can also use them in your own components.

---

## Components

Import components individually from the package:

```astro
---
import BaseLayout from '@mcptoolshop/site-theme/components/BaseLayout.astro';
import Hero from '@mcptoolshop/site-theme/components/Hero.astro';
import Section from '@mcptoolshop/site-theme/components/Section.astro';
import FeatureGrid from '@mcptoolshop/site-theme/components/FeatureGrid.astro';
import DataTable from '@mcptoolshop/site-theme/components/DataTable.astro';
import CodeCardGrid from '@mcptoolshop/site-theme/components/CodeCardGrid.astro';
import ApiList from '@mcptoolshop/site-theme/components/ApiList.astro';
import DocLayout from '@mcptoolshop/site-theme/components/DocLayout.astro';
import Sidebar from '@mcptoolshop/site-theme/components/Sidebar.astro';
import TableOfContents from '@mcptoolshop/site-theme/components/TableOfContents.astro';
import ContentSection from '@mcptoolshop/site-theme/components/ContentSection.astro';
import SocialProof from '@mcptoolshop/site-theme/components/SocialProof.astro';
import PricingGrid from '@mcptoolshop/site-theme/components/PricingGrid.astro';
import TestimonialGrid from '@mcptoolshop/site-theme/components/TestimonialGrid.astro';
import CtaBanner from '@mcptoolshop/site-theme/components/CtaBanner.astro';
import PortfolioGrid from '@mcptoolshop/site-theme/components/PortfolioGrid.astro';
import FilterBar from '@mcptoolshop/site-theme/components/FilterBar.astro';
---
```

The theme ships 17 Astro components across five categories: layout shells, content sections, marketing blocks, portfolio, and documentation.

### BaseLayout

Full page shell with sticky header (logo badge, nav links, GitHub / package buttons) and footer. Named slot `head` is the extension point for extra `<head>` tags (OG image, JSON-LD, preconnect).

| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | Page `<title>` |
| `description` | `string` | Meta description |
| `logoBadge` | `string` | 1–2 char badge (e.g. `"RS"`) |
| `brandName` | `string` | Name in header |
| `nav` | `{ href, label }[]` | Anchor nav links (optional, defaults to `[]`) |
| `repoUrl` | `string` | GitHub repo URL |
| `packageUrl?` | `string` | Primary registry listing (npm, PyPI, crates.io, …). Label is derived from the host. |
| `packageLabel?` | `string` | Optional display label override for `packageUrl` |
| `npmUrl?` | `string` | Deprecated alias for `packageUrl` |
| `footerText` | `string` | Footer text (HTML allowed) |

```astro
<BaseLayout {title} {description} {logoBadge} {brandName} {repoUrl} packageUrl={config.packageUrl} {footerText}>
  <Fragment slot="head">
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content={ogImage} />
  </Fragment>
  <!-- page body -->
</BaseLayout>
```

### Hero

Gradient hero with status badge, headline, CTAs, and optional code preview cards.

| Prop | Type | Description |
|------|------|-------------|
| `badge` | `string` | Status badge text |
| `headline` | `string` | Main headline |
| `headlineAccent` | `string` | Muted suffix |
| `description` | `string` | Description (HTML allowed) |
| `primaryCta` | `{ href, label }` | Primary button |
| `secondaryCta` | `{ href, label }` | Secondary button |
| `previews` | `{ label, code }[]` | Code preview cards (optional) |

### Section

Section wrapper with anchor `id`, heading, and optional subtitle.

### FeatureGrid

3-column responsive card grid. Props: `features: { title, desc }[]`

### DataTable

Grid-based bordered table. Props: `columns: string[]`, `rows: string[][]`

### CodeCardGrid

2-column grid of dark code block cards (`code` is escaped by default; set `rawHtml: true` for sanitized HTML). Props: `cards: { title, code, rawHtml? }[]`

### ApiList

Full-width stacked API reference cards (`signature` is escaped by default; set `rawSignatureHtml: true` for sanitized HTML). Props: `apis: { signature, description, rawSignatureHtml? }[]`

### FilterBar

Client-side search + tag filtering bar for portfolio grids. Props: `tags: string[]`, `searchable?: boolean`, `searchPlaceholder?: string`

### PortfolioGrid

Configurable card grid with status badges, category grouping, and image/badge fallbacks. Props: `items: PortfolioItem[]`, `columns?: 2 | 3 | 4`, `groupByCategory?: boolean`

### DocLayout

Two-column layout with collapsible sidebar and main content area. Used by the **docs** template. Props: `sidebar: SidebarGroup[]`, `currentPath: string`

### Sidebar

Grouped navigation list with active-link highlighting. Props: `groups: SidebarGroup[]`, `currentPath?: string`

### TableOfContents

On-page heading navigation. Props: `headings?: { text, id, depth }[]`

### ContentSection

Anchor-linked content block that renders HTML via `set:html`. Props: `id: string`, `title: string`, `content: string`

### SocialProof

Stats bar with headline and value/label pairs. Props: `headline?: string`, `stats?: { value, label }[]`

### PricingGrid

Responsive pricing tier cards with highlighted "Popular" tier. Props: `tiers?: PricingTier[]`

### TestimonialGrid

Two-column quote cards with avatar fallback initials. Props: `testimonials?: { quote, author, role, avatarUrl? }[]`

### CtaBanner

Full-width gradient call-to-action banner. Props: `headline: string`, `description?: string`, `cta: { href, label }`

---

## Section Types

The `sections` array in your config supports these `kind` values:

| Kind | Component | Props |
|------|-----------|-------|
| `features` | FeatureGrid | `features: { title, desc }[]` |
| `data-table` | DataTable | `columns: string[]`, `rows: string[][]` |
| `code-cards` | CodeCardGrid | `cards: { title, code }[]` |
| `api` | ApiList | `apis: { signature, description }[]` |

Sections render in the order they appear in the array.

---

## Deploy

The `init` CLI creates `.github/workflows/pages.yml` automatically. To go live:

1. Push your repo to GitHub
2. Go to your repo → **Settings → Pages**
3. Under **Build and deployment**, set **Source** to **GitHub Actions**
4. Push any change to `site/` to trigger the first build

Your site will be live at `https://<org>.github.io/<repo>/`.

---

## Security & Data Scope

| Aspect | Detail |
|--------|--------|
| **Data touched** | Theme: Astro components, CSS tokens, site config at build time. Front-door: README / AGENTS.md / llms.txt / CLAUDE.md on disk. |
| **Data NOT touched** | No user accounts, no runtime site state, no analytics, no third-party APIs |
| **Permissions** | Read: project source. Write: `init` writes `site/` in cwd (or `--out`). Verify is read-only unless `--run-doctests`. |
| **Network** | Off by default. MCP is stdio. `--run-doctests` is opt-in child-process execution; it does not install packages or open a network. |
| **Telemetry** | None collected or sent |

### HTML Props (set:html)

Several component props render raw HTML via Astro's `set:html` directive. If your data source is untrusted (user-generated content, external APIs), **sanitize the HTML before passing it** using a library like [DOMPurify](https://github.com/cure53/DOMPurify) or [sanitize-html](https://github.com/apostrophecms/sanitize-html).

| Component | Props using set:html |
|-----------|---------------------|
| BaseLayout | `footerText` |
| Hero | `badge`, `description` |
| CodeCardGrid | `cards[].code` (only when `rawHtml: true`; escaped by default) |
| ApiList | `apis[].description` (`apis[].signature` only when `rawSignatureHtml: true`; escaped by default) |
| ContentSection | `content` |

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Scorecard

| Category | Score |
|----------|-------|
| A. Security | 10 |
| B. Error Handling | 10 |
| C. Operator Docs | 10 |
| D. Shipping Hygiene | 10 |
| E. Identity (soft) | 10 |
| **Overall** | **50/50** |

> Full audit: [SHIP_GATE.md](SHIP_GATE.md) · [SCORECARD.md](SCORECARD.md)

## License

MIT

---

Built by [MCP Tool Shop](https://mcp-tool-shop.github.io/)
