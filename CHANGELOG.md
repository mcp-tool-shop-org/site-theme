# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [2.5.0] - 2027-01-02

### Added
- **Persistent Starlight Search Live Status Region (`cli/init.mjs`, `site/src/components/Search.astro`):** Mounted a persistent `role="status"` `aria-live="polite"` announcement region inside the scaffolded Starlight `Search.astro` override so dynamic Pagefind result counts announce reliably to screen readers under WCAG 2.2 SC 4.1.3 ([#58](https://github.com/mcp-tool-shop-org/site-theme/pull/58)).

### Accessibility (WCAG 2.2 AA) & Reflow
- **Copy-Button `aria-label` Reset, Landing Skip Link & Visible Search Label (`lib/copy-button.mjs`, `components/BaseLayout.astro`, `cli/init.mjs`):** Synchronized `aria-label` transitions on copy controls across active and idle states, unfixed the landing skip-to-content link to prevent sticky viewport overlap at high zoom, and exposed a visible search trigger label ([#59](https://github.com/mcp-tool-shop-org/site-theme/pull/59)).
- **320px Horizontal Reflow Hardening (`components/Hero.astro`, `components/FeatureGrid.astro`, `components/CodeCardGrid.astro`, `components/ApiList.astro`):** Eliminated horizontal scroll overflow at `320px` CSS width across shared hero and multi-column grid components (WCAG 2.2 SC 1.4.10) ([#57](https://github.com/mcp-tool-shop-org/site-theme/pull/57)).
- **Portfolio Target Sizing & SaaS Menu Keyboard Navigation (`templates/portfolio`, `templates/app`):** Expanded secondary link hit targets to satisfy WCAG 2.2 SC 2.5.8 (`>= 24x24` CSS px) and completed roving/Escape keyboard navigation across SaaS application menus ([#56](https://github.com/mcp-tool-shop-org/site-theme/pull/56)).

## [2.4.3] - 2026-12-29

### Accessibility (WCAG 2.2 AA & Forced Colors)
- **Forced-Colors Safe Focus Rings (`components/*.astro`):** Replaced all 30 `focus-visible:outline-none` / `focus:outline-none` rules across all 10 shared components with `outline-2 outline-offset-2 outline-transparent` so Windows High Contrast / `forced-colors` mode always renders visible focus indicators (WCAG 2.2 SC 2.4.7) ([#54](https://github.com/mcp-tool-shop-org/site-theme/pull/54)).
- **Docs & Hero-less Portfolio `<h1>` + Scrollable `<pre>` Focus (`templates/docs`, `templates/portfolio`, `components/Section.astro`, `components/ContentSection.astro`, `lib/accessible-code.mjs`):** Added `<h1>` main headings for docs and hero-less portfolio pages and automatically marked scrollable `<pre>` code blocks keyboard-focusable (`tabindex="0"`) ([#54](https://github.com/mcp-tool-shop-org/site-theme/pull/54)).
- **SaaS Mobile Navigation Label-in-Name & Focus Order (`templates/app` `Sidebar.astro`, `Topbar.astro`):** Aligned mobile menu toggle accessible name with its visible `"Menu"` label (WCAG 2.5.3) and removed CSS `order-*` inversion so mobile DOM order matches visual order (WCAG 2.4.3) ([#54](https://github.com/mcp-tool-shop-org/site-theme/pull/54)).

### Performance
- **Non-Blocking Async MCP Doctests (`cli/front-door/mcp.mjs`):** Added `handleRequestAsync` and wired `startServer` to dispatch `front_door_verify` with `runDoctests: true` via parallel `verifyAsync`, keeping concurrent MCP requests such as `ping` responsive while doctests run ([#53](https://github.com/mcp-tool-shop-org/site-theme/pull/53)).

## [2.4.2] - 2026-12-29

### Added
- **Shared Keyboard-Accessible Table Rehype Plugin (`@mcptoolshop/site-theme/accessible-tables`):** Exported `lib/accessible-tables.mjs` to wrap Starlight and Markdown tables in keyboard-scrollable `tabindex="0"` `role="region"` containers with unique accessible names, paired with Starlight CSS table display resets and WCAG AA light-mode linked inline-code contrast (`6.61:1`–`9.97:1`) ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).

### Security & Hardening
- **Protocol-Relative Open-Redirect Fix (`templates/app/site/src/lib/auth.ts`):** Hardened `resolveSafeRedirect` against normalized leading `//` paths (e.g., `/.//evil.example`, `/a/..//evil.example`) when `BASE_URL` is `/` ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).

### Accessibility (WCAG 2.2 AA) & Performance
- **320px Mobile Navigation Reflow & Multi-Line Hero Pres (`components/BaseLayout.astro`, `lib/mobile-nav.mjs`, `components/Hero.astro`):** Anchored the mobile navigation drawer within the viewport at 320px with `Escape` and hash-link dismissal, and preserved multi-line CLI/usage blocks in `Hero.astro` with clean `<pre>` rendering ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).
- **Starlight Search Label-in-Name & Unique Table Landmarks (`cli/init.mjs`, `site/`, `components/DataTable.astro`):** Emitted accessible `Search.astro` overrides satisfying WCAG 2.5.3 Label in Name and added unique accessible region labels across `DataTable` instances ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).
- **SaaS App Template 320px Reflow & Widget Semantics (`templates/app`):** Fixed 320px horizontal overflow in `AppShell` and `SettingsLayout`, added `autocomplete` tokens on settings forms, wired `Escape` dismissal and ARIA state on `WorkspaceSwitcher`/`UserMenu`, fixed project tabs/landmarks, and hid decorative status icons ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).
- **Bounded-Concurrency Front-Door Doctests (`cli/front-door/doctest.mjs`):** Replaced sequential doctest child-process loops with bounded-concurrency parallel execution ([#51](https://github.com/mcp-tool-shop-org/site-theme/pull/51)).

## [2.4.1] - 2026-12-29

### Security & Hardening
- **Shared URL Allowlist (`lib/safe-href.mjs`):** Enforced safe URL schemes across `resolvePackageLink`, `resolveHandbookLink`, and 6 Astro link components ([#48](https://github.com/mcp-tool-shop-org/site-theme/pull/48)).
- **SaaS App Template Security (`templates/app`):** Added `resolveSafeRedirect` to eliminate open-redirect / DOM XSS on sign-in, and enforced RBAC (`canManageTeam`, `canViewBilling`) plus feature-flag guards (`isEnabled('teams')`, `isEnabled('billing')`) on team and billing pages ([#47](https://github.com/mcp-tool-shop-org/site-theme/pull/47)).
- **Front-Door & Ablation Path Containment:** Confined MCP `front_door_verify` and ablation `readWorkspace` to canonical `realpathSync` workspace roots and rejected symlink escapes ([#49](https://github.com/mcp-tool-shop-org/site-theme/pull/49)).

### Accessibility (WCAG 2.2 AA) & Performance
- **Shared Component & App Template A11y:** Added pre-mounted live announcements & 26px target sizing on Copy buttons, `role="group"` / `aria-pressed` / persistent status announcements on `FilterBar`, keyboard-scrollable `DataTable` (`<th scope="row">`) / `CodeCardGrid` / `Hero` regions, `border-edge-interactive` + `focus-visible` outlines, flat heading hierarchy, and skip links / `<main id="main" tabindex="-1">` / landmark polish across `templates/app` ([#47](https://github.com/mcp-tool-shop-org/site-theme/pull/47), [#48](https://github.com/mcp-tool-shop-org/site-theme/pull/48)).
- **Ablation & Gherkin Speedups:** Added worker-thread parallel `runAblationSharded` (`--concurrency`), memoized `globToRegExp`, precompiled `stripDocs`, and deduplicated `checkGherkin` directory walks ([#49](https://github.com/mcp-tool-shop-org/site-theme/pull/49)).

## [2.4.0] - 2026-12-27

### Added
- **First-Class Optional `Handbook` Links (`BaseLayout.astro`, `lib/package-link.mjs`, `types/*-config.ts`, `templates/*/index.astro.tpl`, `cli/init.mjs`):** Added optional `handbookUrl` and `handbookLabel` (defaults to `"Handbook"`) across every `SiteConfig` variant and single-page template, rendering cleanly in desktop navigation (deduplicated against manual `nav` entries), mobile menu, and footer navigation. `site-theme handbook` now auto-wires `handbookUrl: 'handbook/'` alongside `secondaryCta` ([#45](https://github.com/mcp-tool-shop-org/site-theme/pull/45)).
- **Built-In Accessible `Copy` / `Copied!` Controls (`lib/copy-button.mjs`, `components/Hero.astro`, `components/CodeCardGrid.astro`):** Added one-click copy buttons (`border-edge-interactive` >= 3.0:1 WCAG 1.4.11 contrast, `focus-visible` ring, `aria-label`, `sr-only` polite live-region announcement, and per-card `copyable?: boolean` opt-out) wired through a single-bind delegated module with Clipboard API + textarea fallback while keeping safe-by-default `<code>{c.code}</code>` escaping ([#45](https://github.com/mcp-tool-shop-org/site-theme/pull/45)).
- **Starlight Dark/Light + Expressive Code Parity Tokens (`cli/init.mjs`, `site/src/styles/starlight-custom.css`):** Expanded `buildStarlightCustomCss` and the dogfood Starlight stylesheet to emit WCAG AA-checked dark and light accent/surface ramps across all 7 accents plus Expressive Code Carbon Raised tokens (`--ec-codeBg: #18181b`, `--ec-brdCol: #27272a`, `--ec-brdRad: 12px`, light parity `#f4f4f5` / `#d4d4d8`) ([#45](https://github.com/mcp-tool-shop-org/site-theme/pull/45)).

### Changed & Fixed
- **Monogram Accessibility (`components/BaseLayout.astro`):** Marked the decorative `logoBadge` monogram `aria-hidden="true"` so screen readers announce `brandName` cleanly instead of concatenating badge initials ([#45](https://github.com/mcp-tool-shop-org/site-theme/pull/45)).
- **Dogfood `site/` Audit Hygiene (`site/package.json`, `site/package-lock.json`):** Pinned `css-what@^8.1.0` and `domutils@^4.1.2` overrides so `npm --prefix site audit --audit-level=high` clears with zero advisories ([#45](https://github.com/mcp-tool-shop-org/site-theme/pull/45)).

## [2.3.0] - 2026-12-13

### Added
- **WCAG 1.4.11 Interactive Border Token (`--color-edge-interactive: #71717a`):** Added `--color-edge-interactive` (`3.08:1`–`4.12:1` contrast across all three dark Zinc surface tiers) to `styles/theme.css` and applied `border-edge-interactive` across `FilterBar` and `app`-template interactive controls (`FormField`, `Topbar`, `UserMenu`, `WorkspaceSwitcher`).
- **Optional UI Peer Dependencies (`peerDependenciesMeta`):** Marked `astro`, `tailwindcss`, and `@tailwindcss/vite` as `"optional": true` in `package.json` so non-Astro repositories and zero-dependency CLIs (such as `@mcptoolshop/shipcheck`) can install and run `front-door` without pulling the Astro/Vite toolchain under npm v7+.
- **Architecture, Upgrade & Governance Docs:** Added `ARCHITECTURE.md` (linking `atlas/README.md` with a `1.x → 2.x` upgrade guide), `MAINTAINERS.md`, `.github/SECURITY-CONTROLS.md`, DCO + coding-standard rules in `CONTRIBUTING.md`, a `Front Door & MCP` handbook page, Vitest V8 `>= 80%` statement/branch coverage thresholds (`vitest.config.mjs`), and a concrete `site/` lockfile audit step in CI.
- **Dogfood & Safety Parity Suite (`tests/dogfood-and-safety.test.mjs`):** Automatically verifies `site/src/site-config.ts` stays synchronized with all 6 templates, all 17 `.astro` components, all 14 `styles/theme.css` tokens, and `front-door`, alongside WCAG luminance contrast and HTML-escaping assertions.

### Changed & Fixed
- **Safe-by-Default Code & API Escaping (`CodeCardGrid.astro`, `ApiList.astro`):** `CodeCardGrid` (`cards[].code`) and `ApiList` (`apis[].signature`) now render escaped text (`<code>{...}</code>`) by default so TypeScript generics (`<T>`) and CLI placeholders (`<input>`, `<name>`) never corrupt DOM output or inject unintended HTML; added opt-in `rawHtml?: boolean` and `rawSignatureHtml?: boolean` fields for callers intentionally passing sanitized HTML.
- **MCP Doctest Startup Gate (`cli/front-door/mcp.mjs`, `cli/front-door/index.mjs`):** `site-theme front-door mcp` now hard-disables child-process `runDoctests` execution by default (`readOnlyHint: true`), requiring an explicit `--allow-doctests` flag at MCP server startup (`readOnlyHint: false`).
- **Vulnerability Reporting & Dogfood Site Sync (`SECURITY.md`, `site/src/site-config.ts`):** Removed bouncing `@users.noreply.github.com` email from `SECURITY.md` in favor of GitHub Private Vulnerability Reporting, documented untrusted-PR `--run-doctests` boundaries, and updated the live dogfood landing page to document all 6 templates, 17 components, 14 design tokens, and `front-door`.

## [2.2.2] - 2026-12-08

### Security & Verification
- OpenSSF Scorecard & Best Practices hardening across GitHub Actions workflows (SHA-pinned actions, least-privilege permissions, `persist-credentials: false`, Dependabot, Scorecard workflow) and CLI/front-door path validation ([#37](https://github.com/mcp-tool-shop-org/site-theme/pull/37), [#38](https://github.com/mcp-tool-shop-org/site-theme/pull/38), [#40](https://github.com/mcp-tool-shop-org/site-theme/pull/40)).
- Draft-first release pipeline with SLSA build provenance attestation and keyless Cosign signing (`.sigstore.json`) ([#38](https://github.com/mcp-tool-shop-org/site-theme/pull/38)).
- Added `fast-check` property-based fuzzing test suite (`tests/fuzz.test.js`) ([#38](https://github.com/mcp-tool-shop-org/site-theme/pull/38), [#39](https://github.com/mcp-tool-shop-org/site-theme/pull/39)).

## [2.2.1] - 2026-12-06

### Fixed
- Explicit 4-hint MCP `ToolAnnotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) on `front_door_verify` and `front_door_standard` ([#35](https://github.com/mcp-tool-shop-org/site-theme/pull/35)).
- Security updates in `site/` (`devalue` >= 5.9.3, `astro` 7.4.13) and M8ven badge + Atlas 1.28.0 updates.

## [2.2.0] - 2026-09-05

### Added
- **`<slot name="head"/>` on BaseLayout** — consumers inject OG images, Twitter cards, JSON-LD, or preconnect hints without forking the layout ([#5](https://github.com/mcp-tool-shop-org/site-theme/issues/5)).
- **`packageUrl` / `packageLabel`** on every SiteConfig variant and on BaseLayout — registry-agnostic package link (PyPI, crates.io, npm, RubyGems, Maven Central, …). `npmUrl` is a deprecated alias ([#4](https://github.com/mcp-tool-shop-org/site-theme/issues/4)).
- Default Open Graph tags (`og:title`, `og:description`, `og:type`) and `color-scheme: dark` on BaseLayout.
- Default `favicon.svg` copied into `site/public/` by `init`.
- `npm run verify` — typecheck + test + lint + front-door verify in one command.

### Changed
- Header/footer package button label is derived from the registry host instead of being hardcoded as "npm".
- Landing page and handbook copy list all six templates (adds `tool`, and `portfolio` where it was missing).
- Scaffolded `site/package.json` now pins `@mcptoolshop/site-theme` to the CLI's own version instead of a stale 1.x range.
- New scaffolds and this repo's dogfood `site/` run **Astro 7.3** (patched XSS surface) with Starlight **0.42**. The handbook CLI wraps Starlight's sidebar `autogenerate` in `items: [...]` (required since 0.39). Existing consumers stay on `peerDependencies.astro >= 5`.
- SECURITY.md and the README threat model cover the front-door MCP server and opt-in doctest execution.
- Supported versions in SECURITY.md: 2.x.

### Fixed
- High-severity transitives in the engine tree (`nanoid`, `postcss`, `js-yaml`, `sharp`, `svgo`) pinned via `overrides`. The published package still has zero runtime dependencies. CI `npm audit` now uses `--omit=peer` so consumer-side Astro XSS advisories do not fail this package's own gate.

## [2.1.0] - 2026-06-16

### Added
- **front-door MCP server** — an agent-callable surface for the verifier. `front-door mcp` starts a hand-rolled, zero-dependency MCP server (newline-delimited JSON-RPC over stdio) exposing `front_door_verify` (returns the structured scorecard) and `front_door_standard`. Also exported at `@mcptoolshop/site-theme/front-door/mcp`. The core package stays zero-dep — no MCP SDK / `zod`.
- **Executable doctest channel** — `front-door verify --run-doctests` (programmatic `verify({ root, runDoctests: true })`) now compiles/runs fenced JS examples rustdoc-style: examples importing only Node builtins + this package are executed in a child process; third-party/relative-import or `no_run` examples are compile-checked (`node --check`, never resolving imports, so nothing is installed); a `+SKIP` / `ignore` example is reported **UNBACKED**, not passing. Opt-in and safe — default `verify` stays read-only, with a per-example timeout and no network/install.
- **Executable ablation runner** — `front-door ablation` implements the three-arm docs-on/off protocol from `EVAL.md` (`--instances` / `--seed`) and emits a receipt.

### Notes
- Minor bump: new agent surface + opt-in execution channels; the verify gate and programmatic API are backward-compatible (default `verify` behavior is unchanged).

## [2.0.0] - 2026-06-16

### Added
- **front-door** — a second pillar: the AI-native front-door verifier for a repo's README, `AGENTS.md`, and `llms.txt`.
  - `front-door verify` routes documented claims to evidence channels (references, minimality, doctest, attestation, gherkin), reports a risk-ordered four-bucket scorecard, and exits non-zero when the gate fails.
  - `front-door init` scaffolds a minimal, verify-clean front door; `front-door standard` prints the spine; `front-door eval` runs the verifier self-eval and emits a receipt.
  - Programmatic `verify()` exported at `@mcptoolshop/site-theme/front-door` (consumed by shipcheck's AI-native gate).
- **`tool` template** — a 6th template for CLI / MCP / npm package landing pages, with `ToolSiteConfig` (commands, workflow, proof, integration sections).
- **AGENTS.md** for this repo, dogfooding the front-door standard.

### Notes
- Major bump signals the new front-of-house pillar; the theme + template API is backward-compatible.

## [1.7.0] - 2026-06-13

### Added
- **Skip-to-content link** in `BaseLayout`: visually hidden until focused, first `<body>` child, targets `<main id="main" tabindex="-1">` (WCAG 2.4.1 bypass blocks).
- **Mobile header navigation** in `BaseLayout`: a JS-free `<details>`/`<summary>` disclosure menu (shown below `md`) exposing the in-page nav links and npm shortcut that were previously `hidden md:flex` with no small-screen fallback.
- **"Opens in a new tab" affordance** on every external (`target="_blank"`) header/footer link via a visually-hidden `<span class="sr-only">` (WCAG 3.2.5).

### Changed
- **Branded focus ring** on all interactive controls in `BaseLayout` (brand/nav/header buttons/footer links + mobile menu items) and `Hero` (both CTAs): `focus-visible:ring-2 ring-accent ring-offset-2 ring-offset-surface`, replacing the low-prominence UA default outline on the dark surface (WCAG 2.4.7).

## [1.6.1] - 2026-03-27

### Fixed
- Biome lint formatting in handbook command

## [1.6.0] - 2026-03-27

### Added
- **`handbook` command**: `npx @mcptoolshop/site-theme handbook` layers Starlight docs onto an existing site-theme site
- Scaffolds content.config.ts with docsLoader() (prevents silent 404s)
- Scaffolds starlight-custom.css with accent color from `--accent` flag
- Rewrites astro.config.mjs with Starlight integration
- Creates 3 starter handbook pages (index, getting-started, reference)
- Patches site-config.ts secondaryCta to link to handbook
- Adds @astrojs/starlight dependency to site/package.json
- `--accent` flag with 7 color presets: emerald, amber, blue, rose, violet, cyan, pink
- `--dry-run` support for handbook command
- 10 new handbook tests (guards, dry-run, file creation, token replacement, accent colors)

## [1.5.1] - 2026-03-25

### Added
- Version alignment test suite (3 tests)

### Changed
- SHA-pin dogfood workflow actions (checkout, setup-node) for supply chain security

## [1.5.0] - 2026-03-19

### Added

- **portfolio** template: filterable catalog grid for tools, projects, team members, recipes, or any collection
- **FilterBar** component: client-side tag filtering + text search with `data-*` attribute matching
- **PortfolioGrid** component: configurable card grid with status badges, category grouping, image/badge fallbacks, and secondary actions
- `PortfolioSiteConfig` type added to the `SiteConfig` discriminated union
- `PortfolioItem` type with generic fields (tags, categories, status, meta) for any content type
- Handbook pages for portfolio template and new components
- CI validates portfolio template scaffolding

## [1.4.0] - 2026-03-19

### Added

- **Test suite**: 56 tests via vitest covering CLI arg parsing, template scaffolding, token replacement helpers, RBAC policy, feature flags, and workspace model
- **TypeScript checking**: root tsconfig.json with strict mode, `tsc --noEmit` in CI validates exported types
- **Props interfaces**: all 15 shared Astro components now declare `interface Props` for IDE autocomplete and compile-time safety
- **Biome linter**: lint + format enforcement for cli/, types/, tests/ with CI integration
- **CLI --help/-h and --version/-V flags**
- **CLI path traversal guard**: `--template` validates resolved path stays within templates/
- **set:html security docs**: README documents which props accept raw HTML and recommends sanitization

### Fixed

- **Accessibility**: DataTable converted from div-grid to semantic `<table>` with `<thead>`/`<tbody>`/`<th>`/`<td>`
- **Accessibility**: ARIA labels added to all `<nav>` elements (main, footer, sidebar, table of contents)
- **Accessibility**: `aria-label` on mobile sidebar toggle, `aria-hidden` on decorative PricingGrid checkmark
- **Supply chain**: all GitHub Actions SHA-pinned (no mutable tag refs)
- **Secrets safety**: `.env` / `.env.*` added to `.gitignore`
- **CLI**: `execSync` for git calls now has 5s timeout
- **Types**: removed unused `CtaDef` import from docs-config.ts

### Changed

- CI now runs typecheck, lint, and test steps (no longer `--if-present`)
- `tests/**` and `tsconfig.json` added to CI paths trigger

## [1.3.1] - 2026-03-02

### Changed

- README: updated tagline and app template description for v1.3.0
- package.json: updated description and keywords
- Landing page: updated hero, features, added templates data-table section
- All 7 translations refreshed

## [1.3.0] - 2026-03-02

### Added

- Multi-tenant workspace routing: all app pages under `/app/[workspace]/`
- RBAC policy layer (`canViewBilling`, `canManageTeam`, `canManageWorkspace`)
- Feature flag registry with `isEnabled()` gating (`billing`, `teams`, `auditLog`, `apiKeys`)
- Centralized data layer: `listProjects()`, `getMetrics()`, `getActivity()` — workspace-keyed
- `getAllProjectParams()` for cartesian `getStaticPaths()` (workspace × project ID)
- `AccessDenied` component for RBAC-blocked pages
- In-shell 404 catch-all (`[...rest].astro`) with "Back to Dashboard" link
- Billing page RBAC gate — renders AccessDenied if user lacks permission
- Workspace plan badges in switcher (`starter`, `pro`, `business`)
- Path-preserving workspace switcher (keeps current sub-route on switch)

### Changed

- `site.config.ts`: static nav replaced with `getNav(workspace)` / `getSettingsNav(workspace)` functions
- `workspaces.ts`: URL is source of truth (removed localStorage persistence)
- Workspace slugs shortened: `acme`, `startup`, `side-project`
- All components now accept `workspace: string` prop (threaded through layouts)
- `SettingsNav` filters links by feature flags and RBAC role
- `Sidebar` filters links by feature flags

### Removed

- Flat `/app/` route pages (replaced by `/app/[workspace]/` routes)
- `getActiveWorkspace()` / `setActiveWorkspace()` localStorage functions

## [1.2.0] - 2026-03-02

### Added

- **app** template: SaaS dashboard with auth, workspace switcher, projects, and settings
- Recursive directory copy mode for templates with nested `site/` structure
- `walkDir()` helper with ignore lists and path escape guard
- `shouldTokenReplace()` with text extension allowlist and null byte fallback
- 11 app components: Sidebar, Topbar, WorkspaceSwitcher, UserMenu, Breadcrumbs, StatCards, DataTable, EmptyState, SettingsNav, FormField, PlanCards
- 3 layouts: AuthLayout, AppShell, SettingsLayout
- 11 pages: index redirect, 3 auth pages, dashboard, projects list/detail, 4 settings pages
- Client-side auth stub (cookie-based) with flash-prevention guard
- Workspace switcher with localStorage persistence

## [1.1.2] - 2026-03-02

### Fixed

- CI template validation uses `npm pack` + local tarball install (no npm registry dependency)

## [1.1.1] - 2026-03-02

### Added

- `list-templates --json` for automation-friendly output
- `init --dry-run` to preview files and variables without writing
- `init --out <dir>` to scaffold into a different directory

### Fixed

- CI template validation: replaced `npm init` with direct package.json creation

## [1.1.0] - 2026-03-02

### Added

- Multi-template support: `--template` flag and `list-templates` command
- **docs** template: sidebar navigation, content sections, anchor links
- **product** template: hero, social proof, pricing grid, testimonials, CTA banner
- 8 new components: DocLayout, Sidebar, TableOfContents, ContentSection, SocialProof, PricingGrid, TestimonialGrid, CtaBanner
- `template.json` metadata per template for discoverability
- Type definitions: `DocsSiteConfig`, `ProductSiteConfig` (discriminated union with `DefaultSiteConfig`)

### Changed

- Templates restructured into `templates/default/`, `templates/docs/`, `templates/product/`
- CLI refactored with subcommand dispatch (`init`, `list-templates`)
- `SiteConfig` is now a union type; existing configs remain backward compatible

## [1.0.0] - 2026-02-27

### Overview

**First stable release.** Config-driven Astro theme for MCP Tool Shop landing pages.

### Added

- Shipcheck audit — SHIP_GATE.md, SCORECARD.md, SECURITY.md
- Security & Data Scope section in README

### Changed

- Version promoted from 0.3.5 to 1.0.0

## [0.3.5] - 2026-02-26

### Added

- BaseLayout, Hero, Section, FeatureGrid, DataTable, CodeCardGrid, ApiList components
- Semantic design tokens via CSS custom properties
- `init` CLI for scaffolding new sites
- GitHub Pages workflow template
- Tailwind CSS v4 integration
