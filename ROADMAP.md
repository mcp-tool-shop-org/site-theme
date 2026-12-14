# Roadmap — `@mcptoolshop/site-theme`

This document outlines the planned engineering direction for `@mcptoolshop/site-theme` and its `front-door` AI-native verifier over the next 12 months. Dates and minor version numbers are directional targets rather than binding commitments; priorities may shift based on studio adoption and upstream Astro / MCP ecosystem updates.

## Shipped Baseline (`v2.3.0` — Q4 2026)

- **Astro 7 + Tailwind CSS v4 Design System:** 6 CI-tested templates (`default`, `tool`, `docs`, `product`, `portfolio`, `app`), 17 `.astro` components, 14 semantic CSS design tokens (including WCAG 2.1 SC 1.4.11 `--color-edge-interactive`), and optional UI `peerDependenciesMeta` so non-Astro repositories install cleanly without pulling Astro/Vite.
- **`front-door` Verifier & Zero-Dep MCP Server:** 5 evidence channels (`references`, `minimality`, `doctest`, `attestation`, `gherkin`), 3-arm synthetic ablation harness, safe-by-default `--allow-doctests` MCP gate, and programmatic `verify()` integration with `@mcptoolshop/shipcheck`.
- **Supply Chain & Quality:** Keyless OIDC Trusted Publishing, SLSA v1 build provenance, Sigstore Cosign `.sigstore.json` bundles, immutable GitHub Releases, `fast-check` fuzzing, and `>= 80%` V8 branch / `>= 85%` statement coverage gates.

## Planned Milestones (2027)

### Q1 2027 — `v2.4.x` (Automated Accessibility & Multi-Language Doctests)
- **Automated WCAG 2.1 AA CI Gate across Templates:** Add `pa11y` / Playwright axe-core checks to the 6-template CI build matrix so contrast and landmark regressions fail closed on pull requests.
- **Python & TypeScript Fenced-Block Static Checks in `front-door`:** Extend static import/export verification in `cli/front-door/doctest.mjs` beyond JavaScript ESM to TypeScript type-imports and Python `pyproject.toml` package entrypoints.

### Q2 2027 — `v2.5.x` (Handbook i18n & `llms.txt` / MCP Registry Channels)
- **Optional Starlight Handbook Localization Scaffolding:** Support multi-locale `site-theme handbook` scaffolding aligned with 8-language `polyglot-mcp` workflows.
- **MCP Server Manifest & `llms.txt` Evidence Channel:** Verify `server.json` / MCP tool declarations against documented `README.md` / `llms.txt` tool tables in `front-door verify`.

### Q3–Q4 2027 — `v2.6.x` / `v3.0` Planning (Real-Effect Ablation & Astro Next)
- **External SWE-bench Verified Runner Recipe:** Publish a containerized runner recipe wiring `makeCommandAgent` and `makeCommandExecutor` for reproducible external coding-agent front-door ablations.
- **Astro 8 / Tailwind Next Compatibility:** Track upstream major releases while maintaining backward-compatible `peerDependencies` ranges across the studio fleet.
