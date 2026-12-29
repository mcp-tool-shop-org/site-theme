/**
 * front-door ablation — worker thread for shard evaluation.
 *
 * Evaluates a contiguous slice of corpus instances across arms A/B/C inside a
 * worker thread and returns `{ shardIndex, perInstance, pinRecords }` to the
 * parent runner, which merges shards in original corpus order before reducing
 * statistics so receipts stay byte-for-byte deterministic.
 */

import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { lookupAgent, makeCommandAgent } from './agent.mjs';
import { makeCommandExecutor, makeNodeExecutor } from './execute.mjs';
import { evaluateInstances } from './runner.mjs';

function buildAgent(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('ablation worker: missing agentSpec');
  }
  if (spec.kind === 'lookup') return lookupAgent;
  if (spec.kind === 'command') return makeCommandAgent(spec);
  throw new Error(`ablation worker: unknown agentSpec kind "${spec.kind}"`);
}

function buildExecutor(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('ablation worker: missing executeSpec');
  }
  if (spec.kind === 'node') return makeNodeExecutor(spec);
  if (spec.kind === 'command') return makeCommandExecutor(spec);
  throw new Error(`ablation worker: unknown executeSpec kind "${spec.kind}"`);
}

export function executeShardTask(taskData) {
  const { shardIndex, instances, agentSpec, executeSpec, pin, docGlobs } = taskData;
  const agent = buildAgent(agentSpec);
  const execute = buildExecutor(executeSpec);
  const { perInstance, pinRecords } = evaluateInstances({
    instances,
    agent,
    execute,
    pin,
    docGlobs,
  });
  return { shardIndex, perInstance, pinRecords };
}

if (!isMainThread && parentPort && workerData) {
  parentPort.postMessage(executeShardTask(workerData));
}
