# Maintainers & Project Governance

## Active Maintainers

| Handle | Role | Scope |
| --- | --- | --- |
| `@mcp-tool-shop` | Lead Maintainer | Architecture, security response, code review, and OIDC release tags |

## Roles & Responsibilities (`OSPS-GV-01.01`)

- **Lead Maintainer:** Owns architectural boundaries (`atlas/boundaries.yaml`), triages private vulnerability reports under [SECURITY.md](SECURITY.md) (48-hour acknowledgement SLA, 90-day coordinated disclosure target), reviews pull requests, and signs/pushes annotated `v*` release tags.
- **Contributors:** Propose changes via pull requests against `main`, add unit and `fast-check` property-based tests for modified behavior, and sign off commits under the Developer Certificate of Origin (`git commit -s`).
- **Automated Bots (`@dependabot`, GitHub Actions OIDC):** Open daily/weekly dependency security PRs and execute keyless OIDC Trusted Publishing (`release.yml`) from protected release tags. Automated bots have zero merge authority without passing CI, CodeQL, and maintainer approval.

## Sensitive Resource Access & Continuity

- **npm Registry (`@mcptoolshop/site-theme`):** Published exclusively via keyless GitHub Actions OIDC Trusted Publishing bound to `.github/workflows/release.yml` on `mcp-tool-shop-org/site-theme` (`0` long-lived `NPM_TOKEN` secrets stored in GitHub).
- **GitHub Repository (`mcp-tool-shop-org/site-theme`):** Protected `main` branch with required status checks (`lint-and-test`, 6-template `validate-templates` matrix, `CodeQL`), immutable GitHub Releases with SLSA build provenance and keyless Cosign `.sigstore.json` bundles, and organization-level 2FA required for administrative access.
- **Co-Maintainer Onboarding:** External contributors with a sustained track record of reviewed pull requests demonstrating zero-dependency CLI discipline and WCAG/security rigor may be nominated as co-maintainers via a public governance issue.
