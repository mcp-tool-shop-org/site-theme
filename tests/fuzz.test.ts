import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildArmWorkspace, matchesAny, stripDocs } from '../cli/front-door/ablation/arms.mjs';
import { materialize, parseMarkers } from '../cli/front-door/ablation/execute.mjs';
import { checkDoctest } from '../cli/front-door/doctest.mjs';
import {
  extractBadges,
  extractCodeBlocks,
  extractCommands,
  extractInlineCode,
  extractLinks,
  findDuplication,
  looksLikePath,
} from '../cli/front-door/extract.mjs';
import { generate } from '../cli/front-door/generate.mjs';
import { analyzeFeature } from '../cli/front-door/gherkin.mjs';
import { handleRequest } from '../cli/front-door/mcp.mjs';
import { checkMinimality, fleschReadingEase } from '../cli/front-door/minimality.mjs';
import { finding, SEVERITY_ORDER, severityRank } from '../cli/front-door/model.mjs';
import { checkReferences } from '../cli/front-door/references.mjs';
import { renderHuman, renderJson } from '../cli/front-door/report.mjs';
import { buildScorecard } from '../cli/front-door/scorecard.mjs';
import { verify } from '../cli/front-door/verify.mjs';
import {
  applyVars,
  deriveBadge,
  extractRepoName,
  parseArgs,
  resolveAccent,
  resolveTemplateDir,
  unscopeName,
} from '../cli/init.mjs';
import { labelForPackageHost, resolvePackageLink } from '../lib/package-link.mjs';

const FC_OPTS = { seed: 42, numRuns: 100 };
const PROTO_KEYS = fc.constantFrom('__proto__', 'constructor', 'toString', 'valueOf', 'hasOwnProperty');

describe('property-based fuzzing: CLI helpers & path safety', () => {
  it('deriveBadge, unscopeName, and extractRepoName are total on arbitrary strings', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const badge = deriveBadge(s);
        expect(typeof badge).toBe('string');
        expect(badge.length).toBeLessThanOrEqual(2);

        const unscoped = unscopeName(s);
        expect(typeof unscoped).toBe('string');

        const repo = extractRepoName(s);
        expect(typeof repo).toBe('string');
        expect(repo.endsWith('.git')).toBe(false);
      }),
      FC_OPTS,
    );
  });

  it('applyVars never leaks Object.prototype properties for arbitrary/prototype template keys', () => {
    fc.assert(
      fc.property(
        PROTO_KEYS,
        fc.dictionary(fc.string({ maxLength: 16 }), fc.string({ maxLength: 32 })),
        (protoKey, vars) => {
          const rendered = applyVars(`prefix-{{${protoKey}}}-suffix`, vars);
          expect(typeof rendered).toBe('string');
          if (!Object.hasOwn(vars, protoKey)) {
            expect(rendered).toBe('prefix--suffix');
          }
        },
      ),
      FC_OPTS,
    );
  });

  it('resolveTemplateDir prevents directory traversal, prefix collisions, and null bytes', () => {
    const base = resolve(tmpdir(), 'templates');
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.constantFrom('', '.', '..', '../templates-evil', '../../etc/passwd', 'default\0evil', '/abs/path'),
        ),
        (candidate) => {
          const resolved = resolveTemplateDir(base, candidate);
          if (resolved !== null) {
            const rel = relative(base, resolved);
            expect(rel.length).toBeGreaterThan(0);
            expect(rel.startsWith('..')).toBe(false);
            expect(isAbsolute(rel)).toBe(false);
          }
        },
      ),
      FC_OPTS,
    );
  });

  it('resolveAccent rejects prototype keys and arbitrary strings cleanly', () => {
    fc.assert(
      fc.property(fc.oneof(PROTO_KEYS, fc.string()), (accent) => {
        const res = resolveAccent(accent);
        if (res !== null) {
          expect(typeof res.low).toBe('string');
          expect(typeof res.mid).toBe('string');
          expect(typeof res.high).toBe('string');
        }
      }),
      FC_OPTS,
    );
  });

  it('parseArgs never throws on arbitrary argv arrays', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ maxLength: 24 }), { maxLength: 16 }), (rest) => {
        const parsed = parseArgs(['node', 'site-theme', ...rest]);
        expect(typeof parsed.command).toBe('string');
        expect(typeof parsed.flags).toBe('object');
        expect(typeof parsed.flags.json).toBe('boolean');
        expect(typeof parsed.flags.dryRun).toBe('boolean');
      }),
      FC_OPTS,
    );
  });
});

describe('property-based fuzzing: package-link resolver', () => {
  it('labelForPackageHost and resolvePackageLink handle prototype hostnames and arbitrary inputs', () => {
    fc.assert(
      fc.property(fc.oneof(PROTO_KEYS, fc.string()), (host) => {
        const label = labelForPackageHost(host);
        expect(typeof label).toBe('string');
        expect(label.length).toBeGreaterThan(0);
      }),
      FC_OPTS,
    );

    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(null),
          fc.constant(undefined),
          fc.record({
            packageUrl: fc.oneof(
              fc.constant(undefined),
              fc.string(),
              PROTO_KEYS.map((k) => `https://${k}/pkg`),
            ),
            npmUrl: fc.oneof(fc.constant(undefined), fc.string()),
            packageLabel: fc.oneof(fc.constant(undefined), fc.string()),
          }),
        ),
        (input) => {
          const out = resolvePackageLink(input as Parameters<typeof resolvePackageLink>[0]);
          if (out !== null) {
            expect(typeof out.url).toBe('string');
            expect(typeof out.label).toBe('string');
            expect(out.label.length).toBeGreaterThan(0);
          }
        },
      ),
      FC_OPTS,
    );
  });
});

describe('property-based fuzzing: front-door extractors & channels', () => {
  it('extractors never throw and produce valid 1-based line numbers on arbitrary markdown', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 1000 }), (md) => {
        const blocks = extractCodeBlocks(md);
        const links = extractLinks(md);
        const inline = extractInlineCode(md);
        const badges = extractBadges(links);
        const cmds = extractCommands(blocks);

        for (const b of blocks) expect(b.startLine).toBeGreaterThanOrEqual(2);
        for (const l of links) expect(l.line).toBeGreaterThanOrEqual(1);
        for (const c of inline) {
          expect(c.line).toBeGreaterThanOrEqual(1);
          expect(typeof looksLikePath(c.text)).toBe('boolean');
        }
        for (const badge of badges) expect(['status', 'decorative']).toContain(badge.kind);
        for (const cmd of cmds) expect(cmd.line).toBeGreaterThanOrEqual(2);
      }),
      FC_OPTS,
    );
  });

  it('findDuplication, checkMinimality, fleschReadingEase, and analyzeFeature are total', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 500 }), fc.string({ maxLength: 500 }), (a, b) => {
        const dupes = findDuplication(a, b);
        expect(Array.isArray(dupes)).toBe(true);

        const mini = checkMinimality({
          files: [
            { name: 'AGENTS.md', content: a },
            { name: 'CLAUDE.md', content: b },
          ],
        });
        expect(Array.isArray(mini)).toBe(true);

        const fre = fleschReadingEase(a);
        expect(fre === null || typeof fre === 'number').toBe(true);

        const feat = analyzeFeature(a);
        expect(feat.total).toBeGreaterThanOrEqual(0);
        expect(feat.skipped).toBeGreaterThanOrEqual(0);
        expect(feat.skipped).toBeLessThanOrEqual(feat.total);
      }),
      FC_OPTS,
    );
  });

  it('checkReferences and checkDoctest (static) safely handle arbitrary docs, scripts, and sibling paths', () => {
    const dir = mkdtempSync(join(tmpdir(), 'st-fuzz-refs-'));
    const repoRoot = join(dir, 'repo');
    mkdirSync(repoRoot, { recursive: true });
    try {
      fc.assert(
        fc.property(
          fc.string({ maxLength: 600 }),
          fc.dictionary(fc.string({ maxLength: 20 }), fc.string({ maxLength: 30 })),
          (md, scripts) => {
            const refFindings = checkReferences({
              files: [{ name: 'README.md', content: md }],
              repoRoot,
              pkg: { scripts },
            });
            expect(Array.isArray(refFindings)).toBe(true);

            const docFindings = checkDoctest({
              files: [{ name: 'README.md', content: md }],
              pkg: { name: '@test/pkg', exports: { '.': './index.js' } },
              repoRoot,
              exec: false,
            });
            expect(Array.isArray(docFindings)).toBe(true);
          },
        ),
        FC_OPTS,
      );

      // Sibling prefix collision regression: ../repo-sibling/missing.ts must be treated as out-of-repo
      const siblingFindings = checkReferences({
        files: [{ name: 'README.md', content: 'See `../repo-sibling/missing.ts` and `src/null\0byte.ts`.' }],
        repoRoot,
        pkg: {},
      });
      expect(siblingFindings).toHaveLength(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('property-based fuzzing: scorecard, report, model, MCP & ablation', () => {
  it('severityRank, finding, buildScorecard, and renderers handle prototype severities and long dash runs', () => {
    // Linear-time slug check (CodeQL js/polynomial-redos regression)
    const longDashes = `${'-'.repeat(10000)}a`;
    const fLong = finding({
      severity: 'style',
      channel: 'reference',
      file: 'README.md',
      title: longDashes,
    });
    expect(fLong.id).toBe('reference:README.md:0:a');

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            severity: fc.oneof(fc.constantFrom(...SEVERITY_ORDER), PROTO_KEYS, fc.string({ maxLength: 16 })),
            bucket: fc.oneof(fc.constantFrom('verified', 'contradicted', 'missing', 'unverifiable'), PROTO_KEYS),
            channel: fc.string({ minLength: 1, maxLength: 16 }),
            file: fc.string({ minLength: 1, maxLength: 32 }),
            title: fc.string({ maxLength: 80 }),
            line: fc.oneof(fc.constant(null), fc.integer({ min: 1, max: 500 })),
          }),
          { maxLength: 20 },
        ),
        (rawFindings) => {
          for (const rf of rawFindings) {
            const rank = severityRank(rf.severity);
            expect(Number.isInteger(rank)).toBe(true);
            expect(rank).toBeGreaterThanOrEqual(0);
            expect(rank).toBeLessThanOrEqual(SEVERITY_ORDER.length);
          }

          const normalized = rawFindings.map((rf) => finding(rf));
          const scorecard = buildScorecard(normalized);
          expect(scorecard.counts.total).toBe(normalized.length);

          const jsonOut = renderJson(scorecard);
          expect(() => JSON.parse(jsonOut)).not.toThrow();

          const humanOut = renderHuman(scorecard);
          expect(typeof humanOut).toBe('string');
        },
      ),
      FC_OPTS,
    );
  });

  it('handleRequest (MCP JSON-RPC) never throws on malformed or prototype-polluting requests', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.jsonValue(),
          fc.record({
            jsonrpc: fc.constant('2.0'),
            id: fc.oneof(fc.integer(), fc.string(), fc.constant(null)),
            method: fc.oneof(
              fc.constantFrom('initialize', 'ping', 'tools/list', 'tools/call', 'notifications/init'),
              PROTO_KEYS,
              fc.string(),
            ),
            params: fc.oneof(
              fc.constant(undefined),
              fc.constant(null),
              fc.array(fc.string()),
              fc.record({
                name: fc.oneof(fc.constant('front_door_verify'), fc.constant('front_door_standard'), PROTO_KEYS),
                arguments: fc.oneof(
                  fc.constant(undefined),
                  fc.constant(null),
                  fc.string(),
                  fc.array(fc.integer()),
                  fc.record({
                    root: fc.oneof(fc.constant(undefined), fc.constant('sub\0dir'), fc.string({ maxLength: 30 })),
                    runDoctests: fc.constant(false),
                  }),
                ),
              }),
            ),
          }),
        ),
        (req) => {
          const resp = handleRequest(req as Record<string, unknown>, { cwd: process.cwd() });
          if (resp !== null) {
            expect(resp.jsonrpc).toBe('2.0');
            expect('result' in resp || 'error' in resp).toBe(true);
          }
        },
      ),
      FC_OPTS,
    );
  });

  it('ablation arms & materialize enforce prototype isolation and workspace containment', () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.oneof(PROTO_KEYS, fc.string({ maxLength: 32 })), fc.string({ maxLength: 32 })),
        fc.array(fc.string({ maxLength: 24 }), { maxLength: 6 }),
        (files, globs) => {
          const stripped = stripDocs(files, globs);
          expect(Object.getPrototypeOf(stripped)).toBe(Object.prototype);
          const arm = buildArmWorkspace({
            baseFiles: files,
            frontDoor: { 'README.md': '# hi' },
            arm: { frontDoor: true, stripDocs: true },
            docGlobs: globs,
          });
          expect(Object.getPrototypeOf(arm)).toBe(Object.prototype);
          expect(typeof matchesAny('docs/guide.md', globs)).toBe('boolean');
        },
      ),
      FC_OPTS,
    );

    const tmpRoot = mkdtempSync(join(tmpdir(), 'st-fuzz-mat-'));
    try {
      expect(() => materialize(tmpRoot, { '../escape.txt': 'bad' })).toThrow(/outside workspace/i);
      expect(() => materialize(tmpRoot, { 'bad\0file.txt': 'bad' })).toThrow(/null byte/i);
      expect(existsSync(join(tmpRoot, '..', 'escape.txt'))).toBe(false);

      fc.assert(
        fc.property(fc.string({ maxLength: 300 }), (stdout) => {
          const { passing, failing } = parseMarkers(stdout);
          expect(passing instanceof Set).toBe(true);
          expect(failing instanceof Set).toBe(true);
        }),
        FC_OPTS,
      );
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('front-door generate + verify round-trips cleanly for arbitrary valid package names', () => {
    const tmpRoot = mkdtempSync(join(tmpdir(), 'st-fuzz-gen-'));
    try {
      fc.assert(
        fc.property(
          fc.stringMatching(/^(@[a-z0-9-]{1,12}\/)?[a-z0-9-]{1,16}$/),
          fc.integer({ min: 0, max: 1000 }),
          (pkgName, idx) => {
            const proj = join(tmpRoot, `p-${idx}-${pkgName.replace(/[^a-z0-9]/g, '_')}`);
            mkdirSync(proj, { recursive: true });
            writeFileSync(join(proj, 'package.json'), JSON.stringify({ name: pkgName }), 'utf-8');
            const dry = generate({ root: proj, dryRun: true });
            expect(dry.created).toContain('README.md');
            expect(existsSync(join(proj, 'README.md'))).toBe(false);

            generate({ root: proj, force: true });
            const scorecard = verify({ root: proj, runDoctests: false });
            expect(scorecard.gate.pass).toBe(true);
          },
        ),
        { seed: 42, numRuns: 20 },
      );
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
