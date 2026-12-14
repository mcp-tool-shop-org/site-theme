# Security Controls & Release Assurance Review

**Repository:** `mcp-tool-shop-org/site-theme` (`@mcptoolshop/site-theme`)
**Last Security Review:** `2026-12-13` (`v2.3.0` pre-release audit & threat-model verification)

## 1. Threat Model & Mitigations (`OSPS-SA-03.01`)

| Threat Surface | Risk | Implemented Control & Verification |
| --- | --- | --- |
| **Build-time XSS / DOM corruption in Astro UI components** | Unescaped `<T>` generics, CLI `<input>` placeholders, or external strings injected into `set:html` | `CodeCardGrid` (`cards[].code`) and `ApiList` (`apis[].signature`) escape text by default (`rawHtml` / `rawSignatureHtml` opt-in only). All remaining `set:html` props (`BaseLayout.footerText`, `Hero.badge`, `Hero.description`, `ApiList.apis[].description`, `ContentSection.content`) are inventoried in `README.md` and `SECURITY.md` with sanitization guidance (`tests/components-safety.test.mjs`). |
| **Indirect prompt-injection RCE via `front-door mcp`** | Audited `README.md` persuades an agent to invoke `front_door_verify({ runDoctests: true })`, executing malicious fenced JS | `front-door mcp` hard-disables `runDoctests` by default (`readOnlyHint: true`) and rejects `runDoctests: true` unless the operator explicitly starts the server with `--allow-doctests` (`tests/front-door/mcp.test.mjs`). |
| **Untrusted fork PR doctest execution in CI** | Malicious fenced JS executed during CI checks on untrusted pull requests | `front-door verify` is strictly read-only by default; `SECURITY.md` documents that `--run-doctests` must never run in privileged CI workflows on untrusted fork PRs. |
| **Path traversal & prototype pollution in CLI / scaffolds** | Crafted `--template`, `--out`, `{{__proto__}}` template variables, or null-byte paths escaping target directories | `resolveTemplateDir()` enforces `relative()` confinement and null-byte rejection; `applyVars()` uses `Object.hasOwn()` prototype-pollution guards; exercised by 13 `fast-check` fuzz properties (`1,300` randomized runs per CI job in `tests/fuzz.test.js`). |
| **Peer-dependency vulnerability masking** | Root `npm audit --omit=peer` skips `astro` / `@astrojs/starlight` advisories | `.github/workflows/ci.yml` audits both root (`npm audit --audit-level=high --omit=peer`) and the concrete Astro 7 + Starlight dogfood lockfile (`npm --prefix site audit --audit-level=high`), backed by `.github/dependabot.yml`. |
| **Supply-chain tampering during publish** | Compromised long-lived registry token or mutated release tarball | Zero runtime dependencies; keyless OIDC Trusted Publishing (`release.yml`), SHA-pinned GitHub Actions, `persist-credentials: false`, SHA-256 checksums, SLSA build provenance, keyless Cosign `.sigstore.json` signatures, and sealed immutable GitHub Releases. |

## 2. Static, Dynamic & Fuzz Analysis Gates

- **SAST:** GitHub CodeQL (`javascript-typescript` and `actions`) + Biome linter (`npm run lint`, zero warnings allowed) + TypeScript strict typecheck (`tsc --noEmit`).
- **Property-Based Fuzzing:** `tests/fuzz.test.js` (`fast-check`, 13 properties × 100 runs every push/PR).
- **Coverage & Template Integration:** Vitest V8 coverage (`>= 80%` statement and branch thresholds enforced via `vitest.config.mjs`) + 6-template Astro full-build CI matrix (`default`, `docs`, `product`, `portfolio`, `app`, `tool`).
