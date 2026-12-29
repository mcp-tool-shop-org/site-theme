/**
 * front-door ablation — the runner.
 *
 * Runs every instance through arms A/B/C under ONE pin, grades each by executing
 * the hidden tests, and reduces the results to a receipt: per-arm resolution
 * rate (Wilson CI) and cost, paired A->B / B->C / A->C comparisons (McNemar +
 * bootstrapped cost deltas), and a power section sized for a ~2-4pp effect.
 *
 * Generation and grading are separated (EXTERNAL_VERIFIER): the agent edits the
 * workspace; the runner overlays the HIDDEN test files and executes them. The
 * agent never sees the oracle. A divergent pin halts the run (ANDON).
 */

import { availableParallelism, cpus } from 'node:os';
import { Worker } from 'node:worker_threads';
import { AGENT_SPEC } from './agent.mjs';
import { ARMS, buildArmWorkspace } from './arms.mjs';
import { EXECUTOR_SPEC } from './execute.mjs';
import { gradeOutcome } from './grade.mjs';
import { assertArmsSharePin } from './pin.mjs';
import { bootstrapMeanCI, mcnemar, mcnemarPower, mcnemarSampleSize, wilsonInterval } from './stats.mjs';

const WORKER_URL = new URL('./worker.mjs', import.meta.url);

function defaultConcurrency() {
  return typeof availableParallelism === 'function' ? availableParallelism() : Math.max(1, cpus().length);
}

function median(xs) {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function sum(xs) {
  return xs.reduce((a, b) => a + b, 0);
}

function costAggregate(costs) {
  const tokensTotal = costs.map((c) => c.tokensTotal);
  const steps = costs.map((c) => c.steps);
  const n = costs.length || 1;
  return {
    meanSteps: sum(steps) / n,
    meanTokensIn: sum(costs.map((c) => c.tokensIn)) / n,
    meanTokensOut: sum(costs.map((c) => c.tokensOut)) / n,
    meanTokensTotal: sum(tokensTotal) / n,
    medianTokensTotal: median(tokensTotal),
    totalTokens: sum(tokensTotal),
  };
}

function pct(x) {
  return Math.round(x * 1000) / 10; // one decimal place, as a percentage
}

function compare(from, to, perInstance, rates, bootSeed) {
  let b = 0;
  let c = 0;
  const tokenDeltas = [];
  const stepDeltas = [];
  for (const inst of perInstance) {
    const x = inst.arms[from].resolved;
    const y = inst.arms[to].resolved;
    if (x && !y) b += 1;
    if (!x && y) c += 1;
    tokenDeltas.push(inst.arms[to].cost.tokensTotal - inst.arms[from].cost.tokensTotal);
    stepDeltas.push(inst.arms[to].cost.steps - inst.arms[from].cost.steps);
  }
  const mc = mcnemar(b, c);
  const deltaRate = rates[to].point - rates[from].point;
  const meanTokenFrom = bootstrapMeanCI(
    perInstance.map((i) => i.arms[from].cost.tokensTotal),
    { seed: bootSeed },
  );
  return {
    from,
    to,
    resolutionDelta: { points: deltaRate, percentagePoints: pct(deltaRate) },
    mcnemar: { b, c, discordant: mc.discordant, chiSquare: mc.chiSquare, pExact: mc.pExact, pChiSquare: mc.pChiSquare },
    cost: {
      tokensTotalDelta: bootstrapMeanCI(tokenDeltas, { seed: bootSeed }),
      stepsDelta: bootstrapMeanCI(stepDeltas, { seed: bootSeed + 1 }),
      relativeTokenChange: meanTokenFrom.mean ? sum(tokenDeltas) / perInstance.length / meanTokenFrom.mean : 0,
    },
  };
}

/** Partition `items` into `K` contiguous non-empty shards preserving original order. */
export function partitionShards(items, concurrency) {
  const total = items.length;
  if (total === 0) return [];
  const k = Math.max(1, Math.min(total, Math.floor(concurrency)));
  const base = Math.floor(total / k);
  const rem = total % k;
  const shards = [];
  let offset = 0;
  for (let s = 0; s < k; s++) {
    const size = base + (s < rem ? 1 : 0);
    shards.push({ shardIndex: s, instances: items.slice(offset, offset + size) });
    offset += size;
  }
  return shards;
}

/**
 * Evaluate a slice of corpus instances across arms A/B/C synchronously.
 * Shared by in-process `runAblation` and worker-thread shards.
 */
export function evaluateInstances({ instances, agent, execute, pin, docGlobs }) {
  const external = instances.find((i) => i.external);
  if (external) {
    throw new Error(
      `runAblation: instance "${external.id}" is flagged external (real SWE-bench needs a repo checkout + container + external agent). Use the command adapter/executor — see ABLATION.md.`,
    );
  }

  const pinRecords = [];
  const perInstance = [];
  for (const instance of instances) {
    const arms = {};
    for (const arm of ARMS) {
      const armWorkspace = buildArmWorkspace({
        baseFiles: instance.baseFiles,
        frontDoor: instance.frontDoor,
        arm,
        docGlobs,
      });
      const result = agent(armWorkspace, instance, pin);
      pinRecords.push({ arm: arm.id, instanceId: instance.id, pinHash: pin.hash });
      // Overlay the HIDDEN oracle only now — the agent never saw it.
      const graded = execute({ ...result.workspace, ...instance.testFiles });
      const verdict = gradeOutcome(graded.passing, instance.gradeSpec);
      arms[arm.id] = { resolved: verdict.resolved, cost: result.cost, verdict };
    }
    perInstance.push({ id: instance.id, category: instance.category, arms });
  }
  return { perInstance, pinRecords };
}

/**
 * Reduce ordered `perInstance` outcomes and `pinRecords` into the deterministic
 * ablation receipt (Wilson intervals, McNemar paired tests, seeded bootstrap CIs).
 */
export function reduceAblationReceipt({
  corpus,
  perInstance,
  pinRecords,
  pin,
  bootstrapSeed = 12345,
  powerTargets = [0.02, 0.03, 0.04],
  alpha = 0.05,
  targetPower = 0.8,
  stampedAt = null,
  kind = 'swe-ablation',
  measuresFrontDoorEffect = true,
  disclaimer = '',
}) {
  assertArmsSharePin(pin.hash, pinRecords);

  const byCategory = {};
  for (const inst of perInstance) {
    byCategory[inst.category] = (byCategory[inst.category] ?? 0) + 1;
  }

  const n = perInstance.length;
  const armSummaries = ARMS.map((arm) => {
    const resolved = perInstance.filter((i) => i.arms[arm.id].resolved).length;
    const costs = perInstance.map((i) => i.arms[arm.id].cost);
    return {
      id: arm.id,
      label: arm.label,
      n,
      resolved,
      resolutionRate: wilsonInterval(resolved, n, alpha),
      cost: costAggregate(costs),
    };
  });
  const rates = Object.fromEntries(armSummaries.map((a) => [a.id, a.resolutionRate]));

  const comparisons = [
    compare('A', 'B', perInstance, rates, bootstrapSeed),
    compare('B', 'C', perInstance, rates, bootstrapSeed + 10),
    compare('A', 'C', perInstance, rates, bootstrapSeed + 20),
  ];

  // Power: use the primary A->B discordance to size the run for a small effect.
  const ab = comparisons[0].mcnemar;
  const discordRate = n === 0 ? 0 : ab.discordant / n;
  const requiredN = {};
  for (const t of powerTargets) {
    const key = `${pct(t)}pp`;
    requiredN[key] =
      discordRate >= t
        ? mcnemarSampleSize(t, discordRate, alpha, targetPower)
        : 'discordance too low at this n to size';
  }
  const power = {
    note: 'Sized from the A->B discordance rate; requires the discordance rate to exceed the target effect.',
    alpha,
    targetPower,
    discordanceRateObserved: discordRate,
    discordantPairsAB: ab.discordant,
    requiredNForTargetPower: requiredN,
    achievedPowerFor3pp: discordRate > 0.03 ? mcnemarPower(n, 0.03, discordRate, alpha) : null,
  };

  return {
    tool: 'front-door',
    kind,
    measuresFrontDoorEffect,
    disclaimer,
    generatedAt: stampedAt,
    grading: 'execution — fail_to_pass + pass_to_pass (no model grade)',
    pin: { hash: pin.hash, agent: pin.agent, generator: pin.generator, judge: pin.judge, grading: pin.grading },
    corpus: { name: corpus.name, version: corpus.version ?? 1, n, byCategory },
    arms: armSummaries,
    comparisons,
    power,
    perInstance: perInstance.map((i) => ({
      id: i.id,
      category: i.category,
      arms: Object.fromEntries(ARMS.map((a) => [a.id, { resolved: i.arms[a.id].resolved, cost: i.arms[a.id].cost }])),
    })),
  };
}

/**
 * @param {{
 *   corpus:{name:string, version?:number, instances:Array},
 *   agent:(ws:object, instance:object, pin:object)=>{workspace:object, cost:object},
 *   execute:(ws:object)=>{passing:Set<string>},
 *   pin:object,
 *   docGlobs?:string[],
 *   bootstrapSeed?:number,
 *   powerTargets?:number[],
 *   alpha?:number,
 *   targetPower?:number,
 *   stampedAt?:string,
 *   kind?:string,
 *   measuresFrontDoorEffect?:boolean,
 *   disclaimer?:string,
 * }} opts
 */
export function runAblation(opts) {
  const {
    corpus,
    agent,
    execute,
    pin,
    docGlobs,
    bootstrapSeed = 12345,
    powerTargets = [0.02, 0.03, 0.04],
    alpha = 0.05,
    targetPower = 0.8,
    stampedAt = null,
    kind = 'swe-ablation',
    measuresFrontDoorEffect = true,
    disclaimer = '',
  } = opts;

  const { perInstance, pinRecords } = evaluateInstances({
    instances: corpus.instances,
    agent,
    execute,
    pin,
    docGlobs,
  });

  return reduceAblationReceipt({
    corpus,
    perInstance,
    pinRecords,
    pin,
    bootstrapSeed,
    powerTargets,
    alpha,
    targetPower,
    stampedAt,
    kind,
    measuresFrontDoorEffect,
    disclaimer,
  });
}

/**
 * Parallel worker-thread sharded ablation runner. Partitions `corpus.instances`
 * into `K` contiguous shards, runs each shard in an isolated worker thread,
 * merges results in exact original corpus order, and reduces to a receipt that
 * is byte-for-byte identical to synchronous `runAblation`.
 *
 * Falls back cleanly to synchronous `runAblation` without worker spawn overhead
 * when `concurrency <= 1`, `corpus.instances.length <= 1`, or non-serializable
 * custom JS closures are supplied.
 */
export async function runAblationSharded(opts) {
  const {
    corpus,
    agent,
    execute,
    pin,
    docGlobs,
    bootstrapSeed = 12345,
    powerTargets = [0.02, 0.03, 0.04],
    alpha = 0.05,
    targetPower = 0.8,
    stampedAt = null,
    kind = 'swe-ablation',
    measuresFrontDoorEffect = true,
    disclaimer = '',
    concurrency = defaultConcurrency(),
  } = opts;

  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error(`runAblationSharded: concurrency must be a positive integer, got ${concurrency}`);
  }

  const agentSpec = opts.agentSpec ?? agent?.[AGENT_SPEC] ?? null;
  const executeSpec = opts.executeSpec ?? execute?.[EXECUTOR_SPEC] ?? null;

  if (concurrency <= 1 || corpus.instances.length <= 1 || !agentSpec || !executeSpec) {
    return runAblation(opts);
  }

  const shards = partitionShards(corpus.instances, concurrency);
  const workers = [];
  try {
    const shardPromises = shards.map(
      (shard) =>
        new Promise((resolveShard, rejectShard) => {
          const worker = new Worker(WORKER_URL, {
            workerData: {
              shardIndex: shard.shardIndex,
              instances: shard.instances,
              agentSpec,
              executeSpec,
              pin,
              docGlobs,
            },
          });
          workers.push(worker);
          let settled = false;
          worker.on('message', (msg) => {
            settled = true;
            resolveShard(msg);
          });
          worker.on('error', (err) => {
            if (!settled) {
              settled = true;
              rejectShard(err);
            }
          });
          worker.on('exit', (code) => {
            if (!settled) {
              settled = true;
              rejectShard(new Error(`ablation worker exited without result (code ${code})`));
            }
          });
        }),
    );

    const shardResults = await Promise.all(shardPromises);
    shardResults.sort((a, b) => a.shardIndex - b.shardIndex);

    const perInstance = [];
    const pinRecords = [];
    for (const s of shardResults) {
      perInstance.push(...s.perInstance);
      pinRecords.push(...s.pinRecords);
    }

    return reduceAblationReceipt({
      corpus,
      perInstance,
      pinRecords,
      pin,
      bootstrapSeed,
      powerTargets,
      alpha,
      targetPower,
      stampedAt,
      kind,
      measuresFrontDoorEffect,
      disclaimer,
    });
  } finally {
    await Promise.allSettled(workers.map((w) => w.terminate()));
  }
}
