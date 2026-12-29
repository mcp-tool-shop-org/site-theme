import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { analyzeFeature, checkGherkin } from '../../cli/front-door/gherkin.mjs';

const TMP = join(import.meta.dirname, '..', '.test-tmp-fd-gherkin');

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(join(TMP, 'features'), { recursive: true });
});

afterEach(() => rmSync(TMP, { recursive: true, force: true }));

function feat(name, content) {
  writeFileSync(join(TMP, 'features', name), content);
}

describe('analyzeFeature', () => {
  it('counts total and skipped scenarios', () => {
    const r = analyzeFeature('Feature: F\n  @wip\n  Scenario: a\n    Given x\n  Scenario: b\n    Given y\n');
    expect(r).toEqual({ total: 2, skipped: 1 });
  });
});

describe('checkGherkin', () => {
  it('is a no-op when there are no .feature files', () => {
    rmSync(join(TMP, 'features'), { recursive: true, force: true });
    expect(checkGherkin({ repoRoot: TMP })).toHaveLength(0);
  });

  it('passes when all scenarios are active', () => {
    feat('a.feature', 'Feature: A\n  Scenario: one\n    Given x\n  Scenario: two\n    Given y\n');
    expect(checkGherkin({ repoRoot: TMP })).toHaveLength(0);
  });

  it('flags skipped scenarios', () => {
    feat('b.feature', 'Feature: B\n  @wip\n  Scenario: pending\n    Given x\n  Scenario: ok\n    Given y\n');
    const f = checkGherkin({ repoRoot: TMP });
    expect(f).toHaveLength(1);
    expect(f[0].channel).toBe('gherkin');
    expect(f[0].title).toContain('1/2');
  });

  it('scans each directory in SEARCH_DIRS at most once and preserves discovery across deep & relative roots', () => {
    const deepDir = join(TMP, 'features', 'l1', 'l2', 'l3');
    const testsSub = join(TMP, 'tests', 'acceptance');
    const e2eDir = join(TMP, 'e2e');
    mkdirSync(deepDir, { recursive: true });
    mkdirSync(testsSub, { recursive: true });
    mkdirSync(e2eDir, { recursive: true });

    const skippedBody = 'Feature: S\n  @skip\n  Scenario: skipped\n    Given x\n';
    writeFileSync(join(deepDir, 'deep.feature'), skippedBody);
    writeFileSync(join(testsSub, 'acc.feature'), skippedBody);
    writeFileSync(join(TMP, 'root.feature'), skippedBody);

    const readCounts = new Map();
    const countingReaddir = (dir, opts) => {
      const key = resolve(dir);
      readCounts.set(key, (readCounts.get(key) ?? 0) + 1);
      return readdirSync(dir, opts);
    };

    const relRoot = relative(process.cwd(), TMP);
    const findings = checkGherkin({ repoRoot: relRoot, readdir: countingReaddir });

    // Every visited directory was scanned strictly once (zero duplicate readdirSync calls).
    expect(readCounts.size).toBeGreaterThanOrEqual(7);
    for (const [dir, count] of readCounts.entries()) {
      expect(count, `duplicate scan on ${dir}`).toBe(1);
    }

    // All three .feature files (deeply nested under features/, under tests/, and at root .) are found with clean relative paths.
    expect(findings.map((f) => f.file).sort()).toEqual([
      'features/l1/l2/l3/deep.feature',
      'root.feature',
      'tests/acceptance/acc.feature',
    ]);
  });
});
