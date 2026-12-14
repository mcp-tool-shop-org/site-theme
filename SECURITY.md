# Security Policy

## Supported Versions & End-of-Life Policy

| Version Line | Support Status | Scope & End-of-Life (EOL) Window |
|--------------|----------------|----------------------------------|
| `2.x` (current) | **Active** | Full feature, bugfix, and security support. Guaranteed security support for at least **12 months** following any future `3.0.0` major release. |
| `1.x` | **Maintenance (Security Only)** | Critical and high-severity security fixes backported on request through **2027-06-30** (EOL), after which `1.x` reaches end-of-life. See [`ARCHITECTURE.md`](ARCHITECTURE.md) for the `1.x -> 2.x` upgrade guide. |
| `< 1.0` | **End-of-Life (Unsupported)** | Reached EOL upon the `1.0.0` general availability release; upgrade to `2.x`. |

## Reporting a Vulnerability

Please report security vulnerabilities privately via [GitHub Security Advisories](https://github.com/mcp-tool-shop-org/site-theme/security/advisories/new) (Private Vulnerability Reporting). Please do not file public issues for vulnerabilities.

Include:
- Description of the vulnerability
- Steps to reproduce
- Version affected
- Potential impact

### Response timeline

| Action | Target |
|--------|--------|
| Acknowledge report | 48 hours |
| Assess severity | 7 days |
| Release fix / coordinated disclosure | 90 days |

## Release Integrity & Attestation Verification

Every `@mcptoolshop/site-theme` release is published via keyless OIDC Trusted Publishing with SLSA build provenance and Cosign `.sigstore.json` bundles on immutable GitHub Releases:

```bash
# Verify npm registry provenance signatures
npm audit signatures

# Verify GitHub Release artifact SLSA build provenance
gh attestation verify mcptoolshop-site-theme-<version>.tgz --repo mcp-tool-shop-org/site-theme
```

## Scope & Threat Boundaries

This package is an **Astro theme** plus a **front-door verifier** (CLI + optional stdio MCP server).

- **Data touched:** project source files at build time (theme) and on disk at verify time (README, AGENTS.md, llms.txt, CLAUDE.md, package manifests). The MCP server speaks JSON-RPC over stdio only.
- **Data NOT touched:** no user accounts, no runtime site state, no analytics, no third-party APIs.
- **HTML Rendering (`set:html`):** `CodeCardGrid` (`cards[].code`) and `ApiList` (`apis[].signature`) escape text by default so TypeScript generics (`<T>`) and CLI `<arg>` placeholders never inject raw HTML unless `rawHtml: true` / `rawSignatureHtml: true` is explicitly opted into. Props that intentionally render rich HTML (`BaseLayout.footerText`, `Hero.badge`, `Hero.description`, `ApiList.apis[].description`, `ContentSection.content`) must be sanitized with DOMPurify or `sanitize-html` if populated from untrusted external inputs.
- **Executable Doctests (`--run-doctests` & MCP `--allow-doctests`):** `front-door verify` is strictly read-only by default. Passing `--run-doctests` compiles and executes fenced JS examples in child processes with the caller's OS user and environment — **never pass `--run-doctests` on untrusted fork pull requests in privileged CI workflows** (`pull_request_target` or jobs holding write/deployment tokens). Over MCP (`site-theme front-door mcp`), `runDoctests` is **hard-disabled by default** (`readOnlyHint: true`) so an indirect prompt injection in an audited README cannot trigger child-process execution unless the operator explicitly started the server with `--allow-doctests`.
- **Network egress:** off by default. `front-door verify` operates strictly on the local filesystem.
- **No secrets handling** — does not read, store, or transmit credentials.
- **No telemetry** is collected or sent.
