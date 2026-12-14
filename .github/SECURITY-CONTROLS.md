# Security Controls & Release Assurance Review

**Repository:** `mcp-tool-shop-org/site-theme` (`@mcptoolshop/site-theme`)
**Last Security Review:** `2026-12-13` (`v2.3.0` pre-release audit & threat-model verification)

## 1. Threat Model & Mitigations (`OSPS-SA-03.01`)

| Threat Surface | Risk | Implemented Control & Verification |
| --- | --- | --- |
| **Build-time XSS / DOM corruption in Astro UI components** | Unescaped `<T>` generics, CLI `<input>` placeholders, or external strings injected into `set:html` | `CodeCardGrid` (`cards[].code`) and `ApiList` (`apis[].signature`) escape text by default (`rawHtml` / `rawSignatureHtml` opt-in only). All remaining `set:html` props (`BaseLayout.footerText`, `Hero.badge`, `Hero.description`, `ApiList.apis[].description`, `ContentSection.content`) are inventoried in `README.md` and `SECURITY.md` with sanitization guidance (`tests/dogfood-and-safety.test.mjs`). |
| **Indirect prompt-injection RCE via `front-door mcp`** | Audited `README.md` persuades an agent to invoke `front_door_verify({ runDoctests: true })`, executing malicious fenced JS | `front-door mcp` hard-disables `runDoctests` by default (`readOnlyHint: true`) and rejects `runDoctests: true` unless the operator explicitly starts the server with `--allow-doctests` (`tests/front-door/mcp.test.mjs`). |
| **Untrusted fork PR doctest execution in CI** | Malicious fenced JS executed during CI checks on untrusted pull requests | `front-door verify` is strictly read-only by default; `SECURITY.md` documents that `--run-doctests` must never run in privileged CI workflows on untrusted fork PRs. |
| **Path traversal & prototype pollution in CLI / scaffolds** | Crafted `--template`, `--out`, `{{__proto__}}` template variables, or null-byte paths escaping target directories | `resolveTemplateDir()` enforces `relative()` confinement and null-byte rejection; `applyVars()` uses `Object.hasOwn()` prototype-pollution guards; exercised by 13 `fast-check` fuzz properties (`1,300` randomized runs per CI job in `tests/fuzz.test.js`). |
| **Peer-dependency vulnerability masking** | Root `npm audit --omit=peer` skips `astro` / `@astrojs/starlight` advisories | `.github/workflows/ci.yml` audits both root (`npm audit --audit-level=high --omit=peer`) and the concrete Astro 7 + Starlight dogfood lockfile (`npm --prefix site audit --audit-level=high`), backed by `.github/dependabot.yml`. |
| **Supply-chain tampering during publish** | Compromised long-lived registry token or mutated release tarball | Zero runtime dependencies; keyless OIDC Trusted Publishing (`release.yml`), SHA-pinned GitHub Actions, `persist-credentials: false`, SHA-256 checksums, SLSA build provenance, keyless Cosign `.sigstore.json` signatures, and sealed immutable GitHub Releases. |

## 2. Static, Dynamic & Fuzz Analysis Gates

- **SAST:** GitHub CodeQL (`javascript-typescript` and `actions`) + Biome linter (`npm run lint`, zero warnings allowed) + TypeScript strict typecheck (`tsc --noEmit`).
- **Property-Based Fuzzing:** `tests/fuzz.test.js` (`fast-check`, 13 properties × 100 runs every push/PR).
- **Coverage & Template Integration:** Vitest V8 coverage (`>= 80%` branch and `>= 85%` statement thresholds enforced via `vitest.config.mjs`) + 6-template Astro full-build CI matrix (`default`, `docs`, `product`, `portfolio`, `app`, `tool`).

## 3. Secret Storage, Access Control & Rotation Policy (`OSPS-BR-07.02`)

- **Zero Long-Lived Registry or Signing Secrets:** `mcp-tool-shop-org/site-theme` stores **zero** long-lived `NPM_TOKEN`, GPG signing keys, or Codecov tokens in GitHub Actions repository/environment secrets.
- **Ephemeral Keyless OIDC Only:**
  - **npm Publishing (`release.yml`):** Authenticated exclusively via npm OIDC Trusted Publishing (`id-token: write` scoped strictly to the `publish-npm` job, with `_authToken` explicitly stripped before exchange).
  - **Artifact Signing & Provenance (`release.yml`):** Keyless Sigstore Fulcio ephemeral certificates + Rekor transparency log bundles (`.sigstore.json`) and GitHub Actions SLSA Build Provenance (`actions/attest-build-provenance`), scoped strictly to `stage-draft`.
  - **Pages & Coverage (`pages.yml`, `ci.yml`):** Scoped OIDC `id-token: write` inside isolated `deploy` and `codecov` jobs that never execute untrusted build/test scripts; all checkout steps enforce `persist-credentials: false`.
- **Rotation & Emergency Revocation Protocol:** Because all CI/CD credentials are short-lived per-job OIDC JWTs (~5–15 minute lifetime), tokens expire automatically after each workflow job. If a Trusted Publisher binding or GitHub Actions workflow is ever suspected of compromise, the maintainer (`@mcp-tool-shop`) immediately revokes the Trusted Publisher binding on `npmjs.com`, disables GitHub Actions on the repository, audits Rekor / npm provenance logs, and deprecates any affected version via `npm deprecate`. CI enforces automated hardcoded-secret scanning on every push and pull request.
