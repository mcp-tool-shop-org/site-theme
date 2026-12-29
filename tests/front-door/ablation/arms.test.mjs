import { describe, expect, it } from 'vitest';
import {
  ARMS,
  buildArmWorkspace,
  globToRegExp,
  matchesAny,
  stripDocs,
} from '../../../cli/front-door/ablation/arms.mjs';

const BASE = {
  'src/widget.mjs': 'export const x = 1;\n',
  'README.md': '# readme\n',
  'docs/guide.md': '# guide\n',
  'tests/x.test.mjs': 'test\n',
};
const FRONT_DOOR = { 'AGENTS.md': '# AGENTS\n', 'llms.txt': 'llms\n' };

describe('glob matching', () => {
  it('matches markdown anywhere and docs subtrees', () => {
    expect(matchesAny('README.md', ['**/*.md'])).toBe(true);
    expect(matchesAny('docs/a/b.md', ['**/*.md'])).toBe(true);
    expect(matchesAny('docs/deep/file.txt', ['docs/**'])).toBe(true);
    expect(matchesAny('src/widget.mjs', ['**/*.md', 'docs/**'])).toBe(false);
  });

  it('memoizes compiled stateless RegExp objects and remains stable across bounded cache eviction (>512 entries)', () => {
    const first = globToRegExp('custom-memo/**/*.mdx');
    const second = globToRegExp('custom-memo/**/*.mdx');
    expect(second).toBe(first);
    expect(first.flags).toBe('');

    // Repeated calls never drift state.
    for (let i = 0; i < 5; i++) {
      expect(first.test('custom-memo/a/b.mdx')).toBe(true);
      expect(first.test('custom-memo/a/b.ts')).toBe(false);
    }

    // Push >512 unique globs through the cache to exercise FIFO eviction.
    const seedKey = 'evict-seed-0/*.md';
    const seedRef = globToRegExp(seedKey);
    const keepKey = 'evict-keep-511/*.md';
    let keepRef = null;
    for (let i = 1; i <= 520; i++) {
      const rx = globToRegExp(`evict-${i === 511 ? 'keep-511' : `item-${i}`}/*.md`);
      if (i === 511) keepRef = rx;
    }

    // Entry 511 is still within the 512-entry window; entry 0 was evicted and recompiles cleanly.
    expect(globToRegExp(keepKey)).toBe(keepRef);
    const recompiled = globToRegExp(seedKey);
    expect(recompiled).not.toBe(seedRef);
    expect(recompiled.test('evict-seed-0/notes.md')).toBe(true);
    expect(recompiled.test('evict-seed-0/sub/notes.md')).toBe(false);
  });
});

describe('stripDocs', () => {
  it('removes prose, keeps source and tests', () => {
    const out = stripDocs(BASE);
    expect(out['src/widget.mjs']).toBeDefined();
    expect(out['tests/x.test.mjs']).toBeDefined();
    expect(out['README.md']).toBeUndefined();
    expect(out['docs/guide.md']).toBeUndefined();
  });

  it('supports custom globs and preserves all files when docGlobs is empty', () => {
    const custom = stripDocs({ ...BASE, 'notes/secret.txt': 'note', 'internal/spec.yaml': 'spec' }, [
      'notes/*.txt',
      'internal/**',
    ]);
    expect(custom['README.md']).toBe('# readme\n');
    expect(custom['docs/guide.md']).toBe('# guide\n');
    expect(custom['notes/secret.txt']).toBeUndefined();
    expect(custom['internal/spec.yaml']).toBeUndefined();

    const keptAll = stripDocs(BASE, []);
    expect(keptAll).toEqual(BASE);
    expect(keptAll).not.toBe(BASE);
  });
});

describe('buildArmWorkspace', () => {
  const arm = (id) => ARMS.find((a) => a.id === id);

  it('A is the repo as-is (no front door, no strip)', () => {
    const ws = buildArmWorkspace({ baseFiles: BASE, frontDoor: FRONT_DOOR, arm: arm('A') });
    expect(ws['README.md']).toBeDefined();
    expect(ws['AGENTS.md']).toBeUndefined();
  });

  it('B adds the front door, keeps the docs', () => {
    const ws = buildArmWorkspace({ baseFiles: BASE, frontDoor: FRONT_DOOR, arm: arm('B') });
    expect(ws['README.md']).toBeDefined();
    expect(ws['AGENTS.md']).toBe('# AGENTS\n');
    expect(ws['llms.txt']).toBeDefined();
  });

  it('C strips the docs but keeps the front door and the code', () => {
    const ws = buildArmWorkspace({ baseFiles: BASE, frontDoor: FRONT_DOOR, arm: arm('C') });
    expect(ws['README.md']).toBeUndefined();
    expect(ws['docs/guide.md']).toBeUndefined();
    expect(ws['src/widget.mjs']).toBeDefined();
    expect(ws['AGENTS.md']).toBe('# AGENTS\n'); // front door survives the strip (re-added after)
  });

  it('does not mutate the inputs', () => {
    const snapshot = JSON.stringify(BASE);
    buildArmWorkspace({ baseFiles: BASE, frontDoor: FRONT_DOOR, arm: arm('C') });
    expect(JSON.stringify(BASE)).toBe(snapshot);
  });
});
