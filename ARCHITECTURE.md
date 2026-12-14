# Architecture & Upgrade Guide — `@mcptoolshop/site-theme`

This document describes the dual-pillar architecture of `@mcptoolshop/site-theme`, how its source boundaries map to the machine-verified [Atlas Architecture Map](atlas/README.md), and how consumers upgrade from `1.x` to `2.x`.

## 1. Dual-Pillar Design

`@mcptoolshop/site-theme` treats a repository's **human** web presence and its **agent/machine** documentation as two halves of a single front-of-house contract:

1. **Human Front Door (Astro UI Toolkit):**
   - **Uncompiled `.astro` Components (`components/`):** 17 source components (`BaseLayout`, `DocLayout`, `Hero`, `Section`, `FeatureGrid`, `DataTable`, `CodeCardGrid`, `ApiList`, `ContentSection`, `SocialProof`, `PricingGrid`, `TestimonialGrid`, `CtaBanner`, `FilterBar`, `PortfolioGrid`, `Sidebar`, `TableOfContents`). There is no internal bundle step; consuming sites scan `components/` via Tailwind CSS v4's `@source` directive so only used utility classes are emitted.
   - **Semantic CSS Tokens (`styles/theme.css`):** 14 `@theme` custom properties covering Zinc surfaces (`--color-surface`, `--color-surface-raised`, `--color-surface-strong`), decorative and WCAG 1.4.11 interactive borders (`--color-edge`, `--color-edge-subtle`, `--color-edge-interactive`), AAA typography, emerald accent, and inverted action buttons.
   - **Auto-Discovered Templates (`templates/*/template.json`):** 6 scaffoldable site templates (`default`, `docs`, `product`, `portfolio`, `app` 31-page multi-tenant SaaS shell, and `tool`) plus the `site-theme handbook` Starlight manual generator.
   - **Strict TypeScript Contracts (`types/`):** Discriminated `SiteConfig` union (`DefaultSiteConfig | DocsSiteConfig | ProductSiteConfig | PortfolioSiteConfig | ToolSiteConfig`) checked via `tsc --noEmit` (`"strict": true`).

2. **Machine Front Door (`cli/front-door/`):**
   - **Zero-Dependency Node.js Verifier:** Audits `README.md`, `AGENTS.md`, `llms.txt`, and `CLAUDE.md` using Node.js built-ins only (`0` runtime npm dependencies, zero Astro imports).
   - **Optional Peer Dependencies (`peerDependenciesMeta`):** `astro`, `tailwindcss`, and `@tailwindcss/vite` are marked `"optional": true` so non-Astro repositories (Python, Rust, Go, or zero-dep Node CLIs such as `@mcptoolshop/shipcheck`) can install and run `front-door` without pulling the Astro/Vite toolchain.
   - **Five Evidence Channels:** `references.mjs` (paths, scripts, links), `minimality.mjs` (`AGENTS.md` length/directive/Flesch budgets & duplication), `doctest.mjs` (fenced JS imports vs `package.json` `exports` + opt-in `--run-doctests`), `attestation.mjs` (provenance claims vs workflow attestations), and `gherkin.mjs` (4-bucket risk classification: `Verified`, `Contradicted`, `Missing`, `Unverifiable`).
   - **Stdio MCP Server (`cli/front-door/mcp.mjs`):** Exposes `front_door_verify` and `front_door_standard` over newline-delimited JSON-RPC 2.0 on `stdio` with explicit 4-hint `ToolAnnotations`. Child-process doctests are disabled over MCP by default (`readOnlyHint: true`) unless started with `--allow-doctests`.

## 2. Boundary Enforcement

Architectural boundaries across `cli/`, `components/`, `lib/`, `styles/`, `templates/`, `types/`, `site/`, and `tests/` are defined in [`atlas/boundaries.yaml`](atlas/boundaries.yaml) and verified in CI on every push and pull request via `npx --yes @dogfood-lab/atlas@1.28.0 check`. See [`atlas/README.md`](atlas/README.md) for the live dependency graph and boundary metrics.

---

## 3. Upgrading from `1.x` to `2.x`

Active feature development targets `2.x` (`1.x` receives security fixes only per [SECURITY.md](SECURITY.md)). Review the breaking and behavioral changes below when upgrading existing sites:

### `1.2.x` → `1.3.0+` / `2.x` (`app` Template Multi-Tenant Workspace Routes)
- **Route structure:** Static single-tenant `/app/*` routes moved to workspace-scoped `/app/[workspace]/*` routes across 3 seeded workspaces (`starter`, `pro`, `business`) with RBAC helpers (`lib/policy.ts`) and feature flags (`lib/features.ts`). Update hardcoded `/app/projects` or `/app/settings` links to `/app/${workspace}/...`.

### `2.1.x` → `2.2.0+` (Registry-Agnostic `packageUrl` & Astro 7 Scaffolds)
- **`npmUrl` deprecated in favor of `packageUrl`:** Replace `npmUrl` in `site-config.ts` with `packageUrl` (and optional `packageLabel`). `BaseLayout` automatically infers labels for npm, PyPI, crates.io, NuGet, and Go packages while keeping `npmUrl` as a backward-compatible alias.
- **Astro 5/6/7 compatibility:** Existing consumer sites on Astro `5.x` or `6.x` continue working (`peerDependencies.astro` remains `>=5.0.0`); new `site-theme init` scaffolds default to Astro `7.3+` and Starlight `0.42+`.

### `2.2.x` → `2.3.0+` (Escaped `CodeCardGrid` / `ApiList` Defaults, MCP `--allow-doctests` & `--color-edge-interactive`)
- **Escaped code & API signatures by default:** `CodeCardGrid` (`cards[].code`) and `ApiList` (`apis[].signature`) now render escaped text (`<code>{...}</code>`) by default so TypeScript generics (`<T>`) and CLI placeholders (`<input>`, `<name>`) no longer get swallowed as raw HTML tags. If your site intentionally passes pre-highlighted HTML spans into `cards[].code` or `apis[].signature`, set `rawHtml: true` on the card or `rawSignatureHtml: true` on the API entry.
- **MCP `runDoctests` startup gate:** `site-theme front-door mcp` now rejects `runDoctests: true` tool arguments by default (`readOnlyHint: true`). Pass `--allow-doctests` when starting the MCP server if child-process JS doctest execution is desired.
- **Interactive border token:** Form inputs and interactive filter pills now use `--color-edge-interactive` (`#71717a`, `>= 3.0:1` WCAG 1.4.11 contrast across all dark surfaces). Custom themes overriding `--color-surface` should verify `--color-edge-interactive` maintains `>= 3.0:1` contrast.
