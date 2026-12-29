#!/usr/bin/env node
/**
 * front-door — MCP server (agent-callable surface).
 *
 * Exposes the verifier as Model Context Protocol tools so an agent can audit a
 * repo's front door and receive the structured scorecard. Deliberately
 * HAND-ROLLED over stdio (newline-delimited JSON-RPC 2.0) with ZERO runtime
 * dependencies — front-door is a zero-dep toolkit, and the MCP SDK + zod would
 * weigh down the core package. The wire protocol an agent speaks is identical
 * either way (initialize · tools/list · tools/call). See DESIGN.md (slice 12).
 *
 * Tools:
 *   front_door_verify   — verify({ root, runDoctests }) -> structured scorecard
 *   front_door_standard — the front-door spine (README + AGENTS.md)
 *
 * Launch: `site-theme front-door mcp [--allow-doctests]`  (or `node cli/front-door/mcp.mjs`).
 *
 * --- Standards compliance (memory/workflow_standards.md) ---
 * PIN_PER_STEP              2 — deterministic dispatch; same request -> same response (verify is pure).
 * ANDON_AUTHORITY          2 — the scorecard gate (pass:false) is surfaced verbatim; the agent halts on it.
 * NAMED_COMPENSATORS       n/a — read-only by default (verify writes nothing to the repo; runDoctests is
 *                                hard-disabled over MCP unless the operator starts with --allow-doctests,
 *                                flipping readOnlyHint from true -> false truthfully).
 * DECOMPOSE_BY_SECRETS     3 — separate zero-dep module; hand-rolled stdio keeps the core dependency-light.
 * UNCERTAINTY_GATED_HUMANS 2 — UNVERIFIABLE findings pass through unchanged; the agent/human decides.
 * EXTERNAL_VERIFIER        2 — an out-of-process tool checks the agent's front-door claims, not the agent itself.
 */

import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderStandard } from './standard.mjs';
import { verify, verifyAsync } from './verify.mjs';

const SERVER_NAME = 'front-door';
const PROTOCOL_VERSION = '2025-06-18';
const VERSION = (() => {
  try {
    return JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')).version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
})();

export function buildTools({ allowDoctests = false } = {}) {
  return [
    {
      name: 'front_door_verify',
      description:
        "Verify a repo's AI-native front door (README / AGENTS.md / llms.txt / CLAUDE.md) and return the " +
        'structured scorecard: risk-ordered findings, four-bucket counts (verified/contradicted/missing/' +
        'unverifiable), and a pass/fail gate. Strictly read-only by default (doctests require --allow-doctests at MCP server startup).',
      inputSchema: {
        type: 'object',
        properties: {
          root: {
            type: 'string',
            description: 'Repo root to verify. Defaults to the server working directory.',
          },
          runDoctests: {
            type: 'boolean',
            description:
              'Compile/run fenced JS examples in child processes (requires server startup flag --allow-doctests; rejected by default).',
          },
        },
        additionalProperties: false,
      },
      // Behavior-accurate MCP hints: strictly read-only when --allow-doctests is
      // NOT enabled at server startup; readOnlyHint:false when --allow-doctests
      // permits child-process doctest execution and temp compile files.
      annotations: {
        readOnlyHint: !allowDoctests,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    {
      name: 'front_door_standard',
      description:
        'Print the front-door standard spine — the minimal README + AGENTS.md structure the verifier scores against.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
  ];
}

export const TOOLS = buildTools({ allowDoctests: false });

function result(id, res) {
  return { jsonrpc: '2.0', id: id ?? null, result: res };
}

function errorResp(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

/** A tool that executed but produced an error — surfaced to the model, not a protocol error. */
function toolError(id, message) {
  return result(id, { content: [{ type: 'text', text: message }], isError: true });
}

/**
 * Resolve `requestedRoot` (defaulting to `baseDir`) to a canonical existing
 * directory and verify it stays within at least one canonical directory in
 * `allowedRoots`. Throws on invalid types, NUL bytes, missing paths, non-dirs,
 * or paths/symlinks escaping `allowedRoots`.
 *
 * @param {string[]} allowedRoots
 * @param {string | undefined} requestedRoot
 * @param {string} [baseDir]
 * @returns {string}
 */
export function resolveContainedRoot(allowedRoots, requestedRoot, baseDir) {
  if (requestedRoot !== undefined && typeof requestedRoot !== 'string') {
    throw new Error('Invalid root: expected string');
  }
  if (typeof requestedRoot === 'string' && requestedRoot.includes('\0')) {
    throw new Error('Invalid root path: null byte not allowed');
  }

  const rootsList = Array.isArray(allowedRoots) && allowedRoots.length > 0 ? allowedRoots : [baseDir ?? process.cwd()];
  const anchor = baseDir ?? rootsList[0] ?? process.cwd();

  const canonicalAllowed = [];
  for (const r of rootsList) {
    if (typeof r !== 'string' || !r || r.includes('\0')) continue;
    try {
      const resolvedAllowed = resolve(r);
      if (statSync(resolvedAllowed).isDirectory()) {
        canonicalAllowed.push(realpathSync(resolvedAllowed));
      }
    } catch {
      // Ignore inaccessible allowedRoots entries unless none remain valid.
    }
  }
  if (canonicalAllowed.length === 0) {
    throw new Error('Invalid allowedRoots: no accessible directory configured');
  }

  const candidate = requestedRoot ? resolve(anchor, requestedRoot) : resolve(anchor);
  let st;
  try {
    st = statSync(candidate);
  } catch {
    throw new Error(`Invalid root path: "${requestedRoot ?? candidate}" does not exist`);
  }
  if (!st.isDirectory()) {
    throw new Error(`Invalid root path: "${requestedRoot ?? candidate}" is not a directory`);
  }

  const canonicalCandidate = realpathSync(candidate);
  const contained = canonicalAllowed.some((allowed) => {
    const rel = relative(allowed, canonicalCandidate);
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
  });
  if (!contained) {
    throw new Error(`Invalid root path: "${requestedRoot ?? candidate}" escapes allowed roots`);
  }
  return canonicalCandidate;
}

function formatVerifyScorecard(id, scorecard) {
  const summary = `Gate ${scorecard.gate.pass ? 'PASS' : 'FAIL'} — ${scorecard.gate.reason} (${
    scorecard.counts.total
  } finding(s)).`;
  return result(id, {
    content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(scorecard, null, 2)}` }],
    structuredContent: scorecard,
    isError: false,
  });
}

function needsAsyncToolCall(req, allowDoctests) {
  return (
    allowDoctests &&
    req?.method === 'tools/call' &&
    req?.params?.name === 'front_door_verify' &&
    req?.params?.arguments?.runDoctests === true
  );
}

function handleToolCall(id, params, cwd, allowDoctests = false, allowedRoots = [cwd]) {
  const name = params?.name;
  const rawArgs = params?.arguments;
  if (rawArgs !== undefined && (typeof rawArgs !== 'object' || rawArgs === null || Array.isArray(rawArgs))) {
    return toolError(id, 'Invalid tool arguments: expected object');
  }
  const args = rawArgs ?? {};

  if (name === 'front_door_verify') {
    if (args.runDoctests === true && !allowDoctests) {
      return toolError(
        id,
        'runDoctests is disabled over MCP by default to prevent untrusted child-process execution. ' +
          'Launch the MCP server with `site-theme front-door mcp --allow-doctests` to opt in.',
      );
    }
    let scorecard;
    try {
      const root = resolveContainedRoot(allowedRoots, args.root, cwd);
      scorecard = verify({ root, runDoctests: Boolean(args.runDoctests) && allowDoctests });
    } catch (e) {
      return toolError(id, `front_door_verify failed: ${e?.message ?? e}`);
    }
    return formatVerifyScorecard(id, scorecard);
  }

  if (name === 'front_door_standard') {
    return result(id, { content: [{ type: 'text', text: renderStandard() }], isError: false });
  }

  return toolError(id, `Unknown tool: ${name}. Available: ${TOOLS.map((t) => t.name).join(', ')}`);
}

async function handleVerifyDoctestsAsync(id, params, cwd, allowedRoots = [cwd]) {
  let scorecard;
  try {
    const root = resolveContainedRoot(allowedRoots, params?.arguments?.root, cwd);
    scorecard = await verifyAsync({ root, runDoctests: true });
  } catch (e) {
    return toolError(id, `front_door_verify failed: ${e?.message ?? e}`);
  }
  return formatVerifyScorecard(id, scorecard);
}

/**
 * Async JSON-RPC dispatch using `verifyAsync` so parallel doctests never block
 * the event loop or stall concurrent MCP requests (such as `ping`).
 * @param {object} req parsed JSON-RPC request
 * @param {{cwd?: string, allowDoctests?: boolean, allowedRoots?: string[]}} [opts]
 */
export async function handleRequestAsync(req, opts = {}) {
  const cwd = opts.cwd ?? process.cwd();
  const allowDoctests = Boolean(opts.allowDoctests);
  const allowedRoots = Array.isArray(opts.allowedRoots) && opts.allowedRoots.length > 0 ? opts.allowedRoots : [cwd];
  if (needsAsyncToolCall(req, allowDoctests)) {
    return handleVerifyDoctestsAsync(req.id, req.params, cwd, allowedRoots);
  }
  return handleRequest(req, opts);
}

/**
 * Pure JSON-RPC dispatch: a parsed request in, a response object out (or null
 * for notifications, which get no reply). Testable without spawning the loop.
 * @param {object} req parsed JSON-RPC request
 * @param {{cwd?: string, allowDoctests?: boolean, allowedRoots?: string[]}} [opts]
 */
export function handleRequest(req, opts = {}) {
  const cwd = opts.cwd ?? process.cwd();
  const allowDoctests = Boolean(opts.allowDoctests);
  const allowedRoots = Array.isArray(opts.allowedRoots) && opts.allowedRoots.length > 0 ? opts.allowedRoots : [cwd];
  if (!req || typeof req !== 'object' || Array.isArray(req)) return errorResp(null, -32600, 'Invalid Request');
  const { id, method, params } = req;
  if (typeof method !== 'string') return errorResp(id ?? null, -32600, 'Invalid Request: missing method');
  if (method.startsWith('notifications/')) return null; // notifications expect no response

  switch (method) {
    case 'initialize':
      return result(id, {
        protocolVersion: typeof params?.protocolVersion === 'string' ? params.protocolVersion : PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: VERSION },
      });
    case 'ping':
      return result(id, {});
    case 'tools/list':
      return result(id, { tools: buildTools({ allowDoctests }) });
    case 'tools/call':
      return handleToolCall(id, params, cwd, allowDoctests, allowedRoots);
    default:
      return errorResp(id ?? null, -32601, `Method not found: ${method}`);
  }
}

/** Start the stdio JSON-RPC loop. Reads newline-delimited requests on stdin. */
export function startServer(opts = {}) {
  const allowDoctests = Boolean(opts.allowDoctests);
  const stdin = opts.stdin ?? process.stdin;
  const stdout = opts.stdout ?? process.stdout;
  const stderr = opts.stderr ?? process.stderr;
  const exit = opts.exit ?? ((code) => process.exit(code));
  const cwd = opts.cwd ?? process.cwd();
  const allowedRoots = Array.isArray(opts.allowedRoots) && opts.allowedRoots.length > 0 ? opts.allowedRoots : [cwd];

  const writeOut = (obj) => {
    stdout.write(`${JSON.stringify(obj)}\n`);
  };

  let inFlight = 0;
  let stdinEnded = false;
  let exited = false;
  const maybeExit = () => {
    if (!stdinEnded || inFlight > 0 || exited) return;
    exited = true;
    // Flush any buffered stdout before exiting (POSIX pipes are async).
    if (!stdout.writableLength) exit(0);
    else if (typeof stdout.once === 'function') stdout.once('drain', () => exit(0));
    else exit(0);
  };

  let buf = '';
  if (typeof stdin.setEncoding === 'function') stdin.setEncoding('utf-8');
  stdin.on('data', (chunk) => {
    buf += chunk;
    let nl = buf.indexOf('\n');
    while (nl >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) {
        let req;
        try {
          req = JSON.parse(line);
        } catch {
          writeOut(errorResp(null, -32700, 'Parse error'));
          nl = buf.indexOf('\n');
          continue;
        }
        if (needsAsyncToolCall(req, allowDoctests)) {
          inFlight += 1;
          handleRequestAsync(req, { cwd, allowDoctests, allowedRoots })
            .then((resp) => {
              if (resp) writeOut(resp);
            })
            .catch((e) => {
              writeOut(errorResp(req?.id ?? null, -32603, `Internal error: ${e?.message ?? e}`));
            })
            .finally(() => {
              inFlight -= 1;
              maybeExit();
            });
        } else {
          let resp;
          try {
            resp = handleRequest(req, { cwd, allowDoctests, allowedRoots });
          } catch (e) {
            resp = errorResp(req?.id ?? null, -32603, `Internal error: ${e?.message ?? e}`);
          }
          if (resp) writeOut(resp);
        }
      }
      nl = buf.indexOf('\n');
    }
  });
  stdin.on('end', () => {
    stdinEnded = true;
    maybeExit();
  });
  if (!opts.stdin) {
    const shutdown = () => exit(0);
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }
  stderr.write(`front-door MCP server (v${VERSION}) running on stdio\n`);
}

// Auto-start only when invoked directly (not when imported by the CLI or tests).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer({ allowDoctests: process.argv.includes('--allow-doctests') });
}
