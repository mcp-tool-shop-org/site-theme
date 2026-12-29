import { describe, expect, it } from 'vitest';
import { lookupAgent } from '../../../cli/front-door/ablation/agent.mjs';
import { syntheticCorpus } from '../../../cli/front-door/ablation/corpus.mjs';
import { makeNodeExecutor } from '../../../cli/front-door/ablation/execute.mjs';
import { definePin } from '../../../cli/front-door/ablation/pin.mjs';
import {
  evaluateInstances,
  partitionShards,
  reduceAblationReceipt,
  runAblation,
  runAblationSharded,
} from '../../../cli/front-door/ablation/runner.mjs';
import { executeShardTask } from '../../../cli/front-door/ablation/worker.mjs';

/**
 * Fast in-memory executor mirroring the hidden-test semantics (widget value vs
 * the key embedded in run-tests.mjs) without spawning Node — keeps the runner's
 * stats/receipt assertions deterministic and quick. The real spawn path is
 * covered by execute.test.mjs and the CLI test.
 */
function stubExecutor(workspace) {
  const widget = workspace['src/widget.mjs'] ?? '';
  const test = workspace['run-tests.mjs'] ?? '';
  const value = /return '([^']*)'/.exec(widget)?.[1] ?? '';
  // Anchor on the f2p marker so we don't accidentally match `typeof v === 'string'`.
  const key = /=== '([^']*)' \? 'PASS f2p:value'/.exec(test)?.[1] ?? '';
  const passing = new Set();
  if (typeof value === 'string') passing.add('p2p:callable');
  if (value === key) passing.add('f2p:value');
  return { passing };
}

function go(n = 50) {
  return runAblation({
    corpus: syntheticCorpus({ n }),
    agent: lookupAgent,
    execute: stubExecutor,
    pin: definePin(),
    kind: 'harness-self-validation',
    measuresFrontDoorEffect: false,
    disclaimer: 'test',
  });
}

describe('runAblation', () => {
  it('emits a receipt with three arms, comparisons, and a power section', () => {
    const r = go();
    expect(r.arms.map((a) => a.id)).toEqual(['A', 'B', 'C']);
    expect(r.comparisons.map((c) => `${c.from}${c.to}`)).toEqual(['AB', 'BC', 'AC']);
    expect(r.pin.hash).toBeDefined();
    expect(r.power.requiredNForTargetPower['3pp']).toBeDefined();
    expect(r.perInstance).toHaveLength(50);
    expect(r.grading).toMatch(/execution/);
  });

  it('the front door lifts resolution over baseline (B > A), driven by doc-only wins', () => {
    const r = go();
    const a = r.arms.find((x) => x.id === 'A').resolved;
    const b = r.arms.find((x) => x.id === 'B').resolved;
    expect(b).toBeGreaterThan(a);
    // McNemar A→B must have B-only wins (c > 0) and the delta must be positive.
    expect(r.comparisons[0].mcnemar.c).toBeGreaterThan(0);
    expect(r.comparisons[0].resolutionDelta.points).toBeGreaterThan(0);
  });

  it('carries the honesty flags through to the receipt', () => {
    const r = go();
    expect(r.measuresFrontDoorEffect).toBe(false);
    expect(r.kind).toBe('harness-self-validation');
  });

  it('is fully deterministic for fixed inputs (replayable)', () => {
    expect(JSON.stringify(go(40))).toBe(JSON.stringify(go(40)));
  });

  it('refuses to fake-run external (real SWE-bench) instances', () => {
    const corpus = {
      name: 'x',
      instances: [{ id: 'i', category: 'swebench-verified', external: true, gradeSpec: {} }],
    };
    expect(() => runAblation({ corpus, agent: lookupAgent, execute: stubExecutor, pin: definePin() })).toThrow(
      /external/,
    );
  });
});

describe('runAblationSharded (worker-thread parallelism & determinism)', () => {
  it('partitions contiguous shards preserving exact corpus order', () => {
    expect(partitionShards([], 4)).toEqual([]);
    const items = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const shards = partitionShards(items, 4);
    expect(shards.map((s) => s.instances)).toEqual([
      [0, 1, 2],
      [3, 4, 5],
      [6, 7],
      [8, 9],
    ]);
    expect(partitionShards([1, 2], 8).map((s) => s.instances)).toEqual([[1], [2]]);
  });

  it('produces byte-for-byte identical JSON receipts for concurrency 1 vs concurrency 4', async () => {
    const corpus = syntheticCorpus({ n: 8 });
    const pin = definePin();
    const execute = makeNodeExecutor();
    const common = {
      corpus,
      agent: lookupAgent,
      execute,
      pin,
      bootstrapSeed: 98765,
      stampedAt: '2026-12-29T00:00:00Z',
      kind: 'harness-self-validation',
      measuresFrontDoorEffect: false,
      disclaimer: 'test-determinism',
    };

    const syncReceipt = runAblation(common);
    const c1Receipt = await runAblationSharded({ ...common, concurrency: 1 });
    const c4Receipt = await runAblationSharded({ ...common, concurrency: 4 });

    const syncJson = JSON.stringify(syncReceipt, null, 2);
    expect(JSON.stringify(c1Receipt, null, 2)).toBe(syncJson);
    expect(JSON.stringify(c4Receipt, null, 2)).toBe(syncJson);
  }, 60000);

  it('falls back cleanly to synchronous runAblation for custom non-serializable JS closures or n <= 1', async () => {
    const pin = definePin();
    const rClosure = await runAblationSharded({
      corpus: syntheticCorpus({ n: 12 }),
      agent: lookupAgent,
      execute: stubExecutor,
      pin,
      concurrency: 4,
      stampedAt: '2026-12-29T00:00:00Z',
    });
    expect(rClosure.perInstance).toHaveLength(12);

    const rSingle = await runAblationSharded({
      corpus: syntheticCorpus({ n: 1 }),
      agent: lookupAgent,
      execute: makeNodeExecutor(),
      pin,
      concurrency: 4,
      stampedAt: '2026-12-29T00:00:00Z',
    });
    expect(rSingle.perInstance).toHaveLength(1);
  });

  it('validates concurrency and propagates worker errors while terminating sibling workers cleanly', async () => {
    const pin = definePin();
    await expect(
      runAblationSharded({
        corpus: syntheticCorpus({ n: 4 }),
        agent: lookupAgent,
        execute: stubExecutor,
        pin,
        concurrency: 0,
      }),
    ).rejects.toThrow(/positive integer/);

    const mixedCorpus = syntheticCorpus({ n: 6 });
    mixedCorpus.instances[4] = {
      id: 'ext-fail',
      category: 'swebench-verified',
      external: true,
      gradeSpec: {},
    };

    await expect(
      runAblationSharded({
        corpus: mixedCorpus,
        agent: lookupAgent,
        execute: makeNodeExecutor(),
        pin,
        concurrency: 3,
      }),
    ).rejects.toThrow(/external/);

    await expect(
      runAblationSharded({
        corpus: syntheticCorpus({ n: 4 }),
        agentSpec: { kind: 'bogus-agent' },
        execute: makeNodeExecutor(),
        pin,
        concurrency: 2,
      }),
    ).rejects.toThrow(/unknown agentSpec kind/);
  }, 30000);

  it('executeShardTask + evaluateInstances + reduceAblationReceipt round-trip cleanly and reject invalid specs', () => {
    const corpus = syntheticCorpus({ n: 2 });
    const pin = definePin();
    expect(() =>
      executeShardTask({
        shardIndex: 0,
        instances: corpus.instances,
        agentSpec: null,
        executeSpec: { kind: 'node' },
        pin,
      }),
    ).toThrow(/missing agentSpec/);
    expect(() =>
      executeShardTask({
        shardIndex: 0,
        instances: corpus.instances,
        agentSpec: { kind: 'lookup' },
        executeSpec: null,
        pin,
      }),
    ).toThrow(/missing executeSpec/);
    expect(() =>
      executeShardTask({
        shardIndex: 0,
        instances: corpus.instances,
        agentSpec: { kind: 'lookup' },
        executeSpec: { kind: 'bogus-exec' },
        pin,
      }),
    ).toThrow(/unknown executeSpec kind/);

    const evalRes = evaluateInstances({
      instances: corpus.instances,
      agent: lookupAgent,
      execute: stubExecutor,
      pin,
    });
    const receipt = reduceAblationReceipt({
      corpus,
      perInstance: evalRes.perInstance,
      pinRecords: evalRes.pinRecords,
      pin,
      stampedAt: 'TEST',
    });
    expect(receipt.perInstance).toHaveLength(2);

    const cmdShard = executeShardTask({
      shardIndex: 0,
      instances: corpus.instances.slice(0, 1),
      agentSpec: { kind: 'command', command: process.execPath, args: ['-e', ''] },
      executeSpec: { kind: 'command', command: process.execPath, args: ['run-tests.mjs'] },
      pin,
    });
    expect(cmdShard.perInstance).toHaveLength(1);
  });
});
