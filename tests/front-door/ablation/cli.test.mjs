import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { runAblationCli, runAblationCliAsync } from '../../../cli/front-door/ablation/index.mjs';
import { mainAsync } from '../../../cli/front-door/index.mjs';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const CLI = join(ROOT, 'cli', 'init.mjs');

function run(args) {
  return execFileSync(process.execPath, [CLI, 'front-door', ...args], {
    cwd: ROOT,
    encoding: 'utf-8',
    timeout: 90000,
  });
}

describe('front-door ablation CLI (real end-to-end run)', () => {
  it('runs the synthetic self-validation and emits a receipt with real deltas', () => {
    const receipt = JSON.parse(
      run(['ablation', 'run', '--instances', '15', '--seed', '7', '--json', '--stamped-at', 'TEST']),
    );
    expect(receipt.tool).toBe('front-door');
    expect(receipt.kind).toBe('harness-self-validation');
    expect(receipt.measuresFrontDoorEffect).toBe(false);
    expect(receipt.grading).toMatch(/execution/);
    expect(receipt.arms).toHaveLength(3);
    expect(receipt.corpus.n).toBe(15);
    // Real execution-graded outcome: arm B resolves at least as many as arm A.
    const a = receipt.arms.find((x) => x.id === 'A').resolved;
    const b = receipt.arms.find((x) => x.id === 'B').resolved;
    expect(b).toBeGreaterThanOrEqual(a);
  });

  it('lists ablation in --help', () => {
    expect(run(['--help'])).toMatch(/ablation/);
  });

  it('refuses the real SWE-bench path and prints the contract (exit 2)', () => {
    let status = 0;
    let stdout = '';
    try {
      run(['ablation', 'run', '--corpus', 'swebench']);
    } catch (err) {
      status = err.status;
      stdout = String(err.stdout ?? '');
    }
    expect(status).toBe(2);
    expect(stdout).toMatch(/SWE-bench/);
    expect(stdout).toMatch(/ABLATION\.md/);
  });

  it('produces byte-for-byte identical JSON output for --concurrency 1 vs --concurrency 4', () => {
    const baseArgs = [
      'ablation',
      'run',
      '--instances',
      '8',
      '--seed',
      '12345',
      '--json',
      '--stamped-at',
      '2026-12-29T00:00:00Z',
    ];
    const out1 = run([...baseArgs, '--concurrency', '1']);
    const out4 = run([...baseArgs, '--concurrency', '4']);
    expect(out4).toBe(out1);
    expect(JSON.parse(out4).corpus.n).toBe(8);
  });

  it('validates --concurrency as a positive integer and exits 2 on invalid values', () => {
    for (const bad of [
      ['--concurrency', '0'],
      ['--concurrency', '-3'],
      ['--concurrency', 'abc'],
      ['--concurrency=1.5'],
      ['--concurrency'],
    ]) {
      let status = 0;
      let stderr = '';
      try {
        run(['ablation', 'run', ...bad]);
      } catch (err) {
        status = err.status;
        stderr = String(err.stderr ?? '');
      }
      expect(status, `args: ${bad.join(' ')}`).toBe(2);
      expect(stderr).toMatch(/Invalid --concurrency/);
    }
  });

  it('runAblationCliAsync writes identical receipt via worker sharding in-process', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'fd-ablation-async-'));
    const outPath = join(tmp, 'receipt.json');
    const chunks = [];
    const spy = vi.spyOn(process.stdout, 'write').mockImplementation((c) => {
      chunks.push(String(c));
      return true;
    });
    try {
      const r = await runAblationCliAsync([
        'run',
        '--instances',
        '6',
        '--seed',
        '99',
        '--concurrency',
        '2',
        '--stamped-at',
        'ASYNC-TEST',
        '--out',
        outPath,
      ]);
      expect(existsSync(outPath)).toBe(true);
      expect(JSON.parse(readFileSync(outPath, 'utf-8'))).toEqual(r);
      expect(chunks.join('')).toContain('three-arm ablation');

      await mainAsync(['standard']);
      await mainAsync(['ablation', 'run', '--instances', '2', '--concurrency=1', '--json']);

      const errSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
        throw new Error(`EXIT:${code}`);
      });
      try {
        expect(() => runAblationCli(['--concurrency=0'])).toThrow('EXIT:2');
      } finally {
        errSpy.mockRestore();
        exitSpy.mockRestore();
      }
    } finally {
      spy.mockRestore();
      rmSync(tmp, { recursive: true, force: true });
    }
  }, 60000);
});
