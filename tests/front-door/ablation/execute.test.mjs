import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  makeNodeExecutor,
  materialize,
  parseMarkers,
  readWorkspace,
} from '../../../cli/front-door/ablation/execute.mjs';

describe('parseMarkers', () => {
  it('separates PASS and FAIL marker lines, ignoring noise', () => {
    const { passing, failing } = parseMarkers('PASS a\nsome log\nFAIL b\nPASS c\n');
    expect([...passing].sort()).toEqual(['a', 'c']);
    expect([...failing]).toEqual(['b']);
  });
});

describe('materialize + readWorkspace round-trip', () => {
  it('writes and reads a nested workspace, honoring the ignore list', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fd-rt-'));
    try {
      materialize(dir, { 'src/a.mjs': 'a', 'docs/nested/b.md': 'b', '.skip': 'x' });
      const out = readWorkspace(dir, { ignore: ['.skip'] });
      expect(out['src/a.mjs']).toBe('a');
      expect(out['docs/nested/b.md']).toBe('b');
      expect(out['.skip']).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('skips external file symlinks, directory symlinks, and dangling symlinks without disclosure or crashes', () => {
    const sandbox = mkdtempSync(join(tmpdir(), 'fd-sym-'));
    const wsDir = join(sandbox, 'workspace');
    const externalDir = join(sandbox, 'external');
    const transientDir = join(sandbox, 'transient');
    try {
      mkdirSync(wsDir, { recursive: true });
      mkdirSync(externalDir, { recursive: true });
      mkdirSync(transientDir, { recursive: true });

      materialize(wsDir, { 'src/ok.mjs': 'export const ok = 1;\n', 'docs/sub/info.md': '# info\n' });
      const externalSecretFile = join(externalDir, 'secret.txt');
      writeFileSync(externalSecretFile, 'TOP_SECRET_HOST_CANARY', 'utf-8');
      writeFileSync(join(externalDir, 'nested.txt'), 'OUTSIDE_DIR_FILE', 'utf-8');

      const dirLinkType = process.platform === 'win32' ? 'junction' : 'dir';
      // 1. Directory symlink pointing outside workspace
      symlinkSync(externalDir, join(wsDir, 'ext-dir-link'), dirLinkType);
      // 2. Directory symlink cycle pointing back to workspace root
      symlinkSync(wsDir, join(wsDir, 'self-cycle-link'), dirLinkType);
      // 3. Dangling directory symlink (target removed after link creation)
      symlinkSync(transientDir, join(wsDir, 'dangling-dir-link'), dirLinkType);
      rmSync(transientDir, { recursive: true, force: true });

      // 4. External file symlink + dangling file symlink
      symlinkSync(externalSecretFile, join(wsDir, 'leaked-secret.txt'), 'file');
      symlinkSync(join(externalDir, 'missing-target.txt'), join(wsDir, 'dangling-file.txt'), 'file');

      const out = readWorkspace(wsDir);
      expect(out).toEqual({
        'src/ok.mjs': 'export const ok = 1;\n',
        'docs/sub/info.md': '# info\n',
      });
      expect(Object.values(out).join('\n')).not.toContain('TOP_SECRET_HOST_CANARY');
      expect(Object.values(out).join('\n')).not.toContain('OUTSIDE_DIR_FILE');
    } finally {
      rmSync(sandbox, { recursive: true, force: true });
    }
  });
});

describe('makeNodeExecutor (real code execution)', () => {
  it('runs a workspace test entry and collects passing ids', () => {
    const exec = makeNodeExecutor();
    const workspace = {
      'src/widget.mjs': "export function answer() { return 'OK'; }\n",
      'run-tests.mjs': [
        "import { answer } from './src/widget.mjs';",
        "console.log(answer() === 'OK' ? 'PASS f2p:value' : 'FAIL f2p:value');",
        "console.log('PASS p2p:callable');",
      ].join('\n'),
    };
    const { passing } = exec(workspace);
    expect(passing.has('f2p:value')).toBe(true);
    expect(passing.has('p2p:callable')).toBe(true);
  });

  it('reports an unresolved fix (no PASS for the failing test)', () => {
    const exec = makeNodeExecutor();
    const workspace = {
      'src/widget.mjs': "export function answer() { return 'WRONG'; }\n",
      'run-tests.mjs': [
        "import { answer } from './src/widget.mjs';",
        "console.log(answer() === 'OK' ? 'PASS f2p:value' : 'FAIL f2p:value');",
      ].join('\n'),
    };
    expect(exec(workspace).passing.has('f2p:value')).toBe(false);
  });
});
