import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkDoctest, checkDoctestAsync, defaultDoctestConcurrency } from '../../cli/front-door/doctest.mjs';
import { verify, verifyAsync } from '../../cli/front-door/verify.mjs';

const pkg = {
  name: '@scope/tool',
  exports: { '.': './index.js', './front-door': './fd.js', './components/*': './components/*' },
};

function doc(content) {
  return checkDoctest({ files: [{ name: 'README.md', content }], pkg });
}

describe('checkDoctest — self-import export check', () => {
  it('flags an import of an unexported subpath', () => {
    const f = doc('```js\nimport { x } from "@scope/tool/nope";\n```');
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe('contradicted');
    expect(f[0].channel).toBe('doctest');
  });

  it('accepts a real root import', () => {
    expect(doc('```js\nimport { x } from "@scope/tool";\n```')).toHaveLength(0);
  });

  it('accepts a real subpath export', () => {
    expect(doc('```ts\nimport { verify } from "@scope/tool/front-door";\n```')).toHaveLength(0);
  });

  it('accepts a wildcard-matched subpath', () => {
    expect(doc('```astro\nimport Hero from "@scope/tool/components/Hero.astro";\n```')).toHaveLength(0);
  });

  it('ignores third-party imports', () => {
    expect(doc('```js\nimport React from "react";\n```')).toHaveLength(0);
  });

  it('ignores non-code (bash) blocks', () => {
    expect(doc('```bash\nimport { x } from "@scope/tool/nope"\n```')).toHaveLength(0);
  });

  it('handles require()', () => {
    expect(doc('```js\nconst x = require("@scope/tool/nope");\n```')).toHaveLength(1);
  });

  it('is a no-op when the package declares no exports', () => {
    const files = [{ name: 'README.md', content: '```js\nimport "@x/y/z";\n```' }];
    expect(checkDoctest({ files, pkg: { name: '@x/y' } })).toHaveLength(0);
  });
});

const REPO_ROOT = join(import.meta.dirname, '..', '..');

function docExec(content, exec = true) {
  return checkDoctest({ files: [{ name: 'README.md', content }], pkg, repoRoot: REPO_ROOT, exec });
}

describe('checkDoctest — executable channel (exec)', () => {
  it('does not execute when exec is off (default): +SKIP is ignored', () => {
    expect(docExec('```js\n// doctest: +SKIP\nthrow new Error("nope");\n```', false)).toHaveLength(0);
  });

  it('flags a +SKIP fence example as UNBACKED (not passing)', () => {
    const f = docExec('```js +SKIP\nconsole.log(1);\n```');
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe('unbacked');
    expect(f[0].channel).toBe('doctest');
  });

  it('flags an inline `// doctest: +SKIP` comment as UNBACKED', () => {
    const f = docExec('```js\n// doctest: +SKIP\nconsole.log(1);\n```');
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe('unbacked');
  });

  it('passes a runnable builtin-only example with no findings', () => {
    expect(docExec('```js\nimport assert from "node:assert";\nassert.equal(1 + 1, 2);\n```')).toHaveLength(0);
  });

  it('flags a runnable example that throws as CONTRADICTED', () => {
    const f = docExec('```js\nthrow new Error("boom");\n```');
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe('contradicted');
    expect(f[0].title).toMatch(/fails to run/);
  });

  it('compile-checks (does not run) a third-party-import example: bad syntax is CONTRADICTED', () => {
    const f = docExec('```js\nimport x from "totally-not-installed-xyz";\nconst y = (\n```');
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe('contradicted');
    expect(f[0].title).toMatch(/fails to compile/);
  });

  it('compile-checks a third-party-import example without installing it: valid syntax passes', () => {
    // If we RAN this it would throw "Cannot find module"; 0 findings proves compile-only.
    expect(docExec('```js\nimport x from "totally-not-installed-xyz";\nconst y = x;\n```')).toHaveLength(0);
  });

  it('does not run a no_run example (would throw, but is only compiled)', () => {
    expect(docExec('```js no_run\nthrow new Error("not executed");\n```')).toHaveLength(0);
  });

  it('runs a CommonJS require() example', () => {
    expect(docExec('```js\nconst assert = require("node:assert");\nassert.equal(1, 1);\n```')).toHaveLength(0);
  });

  it('does not execute non-JS langs (ts stays static-only)', () => {
    expect(docExec('```ts\nthrow new Error("never run");\n```')).toHaveLength(0);
  });

  it('reports the static self-import contradiction and does not also execute the block', () => {
    const f = docExec('```js\nimport { x } from "@scope/tool/nope";\n```');
    expect(f).toHaveLength(1);
    expect(f[0].title).toMatch(/unexported entry/);
  });
});

describe('checkDoctestAsync & verifyAsync — parallel bounded concurrency', () => {
  it('defaultDoctestConcurrency stays bounded within 1..4', () => {
    const n = defaultDoctestConcurrency();
    expect(Number.isInteger(n)).toBe(true);
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(4);
  });

  it('rejects invalid concurrency values', async () => {
    await expect(checkDoctestAsync({ files: [], pkg, exec: true, concurrency: 0 })).rejects.toThrow(
      /positive integer/i,
    );
    await expect(checkDoctestAsync({ files: [], pkg, exec: true, concurrency: -2 })).rejects.toThrow(
      /positive integer/i,
    );
  });

  it('preserves exact deterministic source ordering even when earlier examples finish after later ones', async () => {
    const content = [
      '```js',
      'setTimeout(() => { console.error("FIRST_SLOW_FAIL"); process.exit(1); }, 250);',
      '```',
      '',
      '```js +SKIP',
      'console.log("skipped");',
      '```',
      '',
      '```js',
      'import x from "totally-not-installed-xyz";',
      'const bad = (',
      '```',
      '',
      '```js',
      'console.error("LAST_FAST_FAIL"); process.exit(1);',
      '```',
    ].join('\n');

    const syncFindings = checkDoctest({
      files: [{ name: 'README.md', content }],
      pkg,
      repoRoot: REPO_ROOT,
      exec: true,
    });
    const asyncFindings = await checkDoctestAsync({
      files: [{ name: 'README.md', content }],
      pkg,
      repoRoot: REPO_ROOT,
      exec: true,
      concurrency: 4,
    });

    expect(asyncFindings).toEqual(syncFindings);
    expect(asyncFindings).toHaveLength(4);
    expect(asyncFindings[0].detail).toContain('FIRST_SLOW_FAIL');
    expect(asyncFindings[1].severity).toBe('unbacked');
    expect(asyncFindings[2].title).toMatch(/fails to compile/);
    expect(asyncFindings[3].detail).toContain('LAST_FAST_FAIL');
  });

  it('executes independent doctests concurrently while respecting the bounded concurrency limit', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fd-doctest-par-'));
    const logPath = join(dir, 'events.jsonl');
    const escapedPath = JSON.stringify(logPath);
    try {
      const makeBlock = (id) =>
        [
          '```js',
          'import { appendFileSync } from "node:fs";',
          `const log = ${escapedPath};`,
          `appendFileSync(log, JSON.stringify({ id: ${id}, ev: "start", t: Date.now() }) + "\\n");`,
          'await new Promise((r) => setTimeout(r, 250));',
          `appendFileSync(log, JSON.stringify({ id: ${id}, ev: "end", t: Date.now() }) + "\\n");`,
          '```',
        ].join('\n');

      const content = [1, 2, 3, 4].map(makeBlock).join('\n\n');
      const findings = await checkDoctestAsync({
        files: [{ name: 'README.md', content }],
        pkg,
        repoRoot: REPO_ROOT,
        exec: true,
        concurrency: 2,
      });
      expect(findings).toHaveLength(0);

      const events = readFileSync(logPath, 'utf-8')
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));
      expect(events).toHaveLength(8);

      // Compute peak simultaneous in-flight children from recorded intervals
      const intervals = [1, 2, 3, 4].map((id) => ({
        start: events.find((e) => e.id === id && e.ev === 'start').t,
        end: events.find((e) => e.id === id && e.ev === 'end').t,
      }));
      let maxConcurrent = 0;
      for (const a of intervals) {
        const overlapping = intervals.filter((b) => b.start < a.end && a.start < b.end).length;
        if (overlapping > maxConcurrent) maxConcurrent = overlapping;
      }
      // Must genuinely overlap (>= 2) and never exceed concurrency cap (2).
      expect(maxConcurrent).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports timed-out async examples cleanly', async () => {
    const content = '```js\nawait new Promise((resolve) => setTimeout(resolve, 60_000));\n```';
    const findings = await checkDoctestAsync({
      files: [{ name: 'README.md', content }],
      pkg,
      repoRoot: REPO_ROOT,
      exec: true,
      concurrency: 1,
      timeoutMs: 150,
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].title).toMatch(/timed out/i);
  });

  it('verifyAsync matches verify scorecard identically with runDoctests enabled', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fd-verify-async-'));
    try {
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'demo', scripts: { test: 'x' } }));
      writeFileSync(join(dir, 'AGENTS.md'), '# AGENTS\n\nRun `npm test`.\n');
      writeFileSync(
        join(dir, 'README.md'),
        [
          '# demo',
          '',
          '```js',
          'import assert from "node:assert";',
          'assert.equal(2 + 2, 4);',
          '```',
          '',
          '```js',
          'throw new Error("expected-fail");',
          '```',
        ].join('\n'),
      );
      const syncCard = verify({ root: dir, runDoctests: true });
      const asyncCard = await verifyAsync({ root: dir, runDoctests: true, concurrency: 2 });
      expect(asyncCard).toEqual(syncCard);
      expect(asyncCard.gate.pass).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
