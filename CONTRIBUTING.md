# Contributing to `@mcptoolshop/site-theme`

Thank you for contributing to `@mcptoolshop/site-theme`!

## Development Setup

1. Clone the repository and install dependencies using the committed lockfile (Node >= 18 required; CI runs on Node 22):

   ```bash
   npm ci
   ```

2. Run the verification suite (TypeScript typecheck, Vitest unit/integration and `fast-check` property-based fuzz tests, Biome lint/format check, and `front-door` verification):

   ```bash
   npm run typecheck
   npm test
   npm run lint
   node cli/init.mjs front-door verify
   ```

   Or run the combined verification gate:

   ```bash
   npm run verify
   ```

3. Verify dependencies, architecture boundaries, and tarball packaging:

   ```bash
   npm audit --audit-level=high
   npx --yes @dogfood-lab/atlas@1.28.0 check
   npm pack --dry-run
   ```

## Pull Request Guidelines

- Keep changes focused and ensure `npm run verify` passes with zero errors or warnings.
- Keep `cli/` and `cli/front-door/` zero-dependency `.mjs` (Node built-ins only) and astro-free.
- Add or update unit and `fast-check` property-based fuzz tests in `tests/` for any new or modified behavior.
- If you add, remove, or reorganize modules across repository boundaries, update `atlas/boundaries.yaml` if needed and regenerate `atlas/` via `npx --yes @dogfood-lab/atlas@1.28.0 map`.
- Never commit secrets, tokens, credentials, local machine paths, or personal information.
- Do not open security vulnerability reports as public issues; see [SECURITY.md](SECURITY.md) for private reporting.
