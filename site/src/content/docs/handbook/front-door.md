---
title: Front Door & MCP
description: Verify your repository's machine-readable front door (README.md, AGENTS.md, llms.txt, CLAUDE.md) via CLI, Node API, or stdio MCP server.
sidebar:
  order: 5
---

`@mcptoolshop/site-theme` treats a repository's **human** web presence and its **agent/machine** documentation as two halves of the same front-of-house problem. Alongside the Astro templates, `front-door` verifies `README.md`, `AGENTS.md`, `llms.txt`, and `CLAUDE.md` against codebase ground truth with zero runtime dependencies.

Because `astro`, `tailwindcss`, and `@tailwindcss/vite` are marked optional in `peerDependenciesMeta`, Python, Rust, Go, and zero-dependency Node repositories can run `front-door` without installing Astro or Vite.

## CLI Usage

```bash
npx @mcptoolshop/site-theme front-door verify                  # read-only audit; exits 1 on gate failure
npx @mcptoolshop/site-theme front-door verify --run-doctests   # compile & execute fenced JS examples (opt-in)
npx @mcptoolshop/site-theme front-door init                    # scaffold a minimal verify-clean front door
npx @mcptoolshop/site-theme front-door standard                # print the front-door spine
npx @mcptoolshop/site-theme front-door eval                    # run the verifier's 7/7 self-eval receipt
npx @mcptoolshop/site-theme front-door mcp                     # start the read-only stdio MCP server
```

## Five Evidence Channels

1. **References** — checks local file paths, `package.json` scripts, and Markdown links against disk.
2. **Minimality** — enforces `AGENTS.md` directive budgets and flags duplicated prose between `AGENTS.md` and `README.md`.
3. **Doctest** — checks fenced JS imports against `package.json` `exports` (and optionally executes them under `--run-doctests`).
4. **Attestation** — verifies supply-chain provenance claims against real workflow/attestation configuration.
5. **Gherkin** — categorizes behavioral assertions into four risk-ordered buckets (`Verified`, `Contradicted`, `Missing`, `Unverifiable`).

## Programmatic API

```js
import { verify } from '@mcptoolshop/site-theme/front-door';

const scorecard = verify({ root: process.cwd() });
if (!scorecard.gate.pass) {
  process.exit(1);
}
```

## Stdio MCP Server & Doctest Security Boundary

`site-theme front-door mcp` starts a zero-dependency JSON-RPC 2.0 server over `stdio` exposing `front_door_verify` and `front_door_standard`.

- **Default (`readOnlyHint: true`):** Child-process doctest execution (`runDoctests: true`) is **hard-disabled** over MCP so indirect prompt injection inside an audited document cannot trigger code execution.
- **Explicit operator opt-in (`--allow-doctests`):** Launch with `site-theme front-door mcp --allow-doctests` only in trusted local environments where executable doctests are intended (`readOnlyHint` flips to `false`).
- **CI boundary:** Never pass `--run-doctests` on untrusted fork pull requests in privileged CI workflows.
