import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildTools,
  handleRequest,
  handleRequestAsync,
  resolveContainedRoot,
  startServer,
  TOOLS,
} from '../../cli/front-door/mcp.mjs';

const CLI = join(import.meta.dirname, '..', '..', 'cli', 'init.mjs');

// The four MCP tool-annotation hints every registered tool must declare explicitly.
const HINT_KEYS = ['readOnlyHint', 'destructiveHint', 'idempotentHint', 'openWorldHint'];

const dirs = [];
function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'fd-mcp-'));
  dirs.push(dir);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});

const CLEAN = {
  'README.md': '# t\n\nA small CLI.\n',
  'AGENTS.md': '# AGENTS\n\nRun `npm test`.\n',
  'package.json': JSON.stringify({ name: 't', scripts: { test: 'x' } }),
};
const DIRTY = {
  'README.md': 'See `src/missing.ts`.\n',
  'AGENTS.md': '# A\n\nNotes.\n',
  'package.json': JSON.stringify({ name: 't' }),
};

function call(name, args, cwd, extraOpts = {}) {
  return handleRequest(
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
    { cwd, ...extraOpts },
  );
}

describe('front-door MCP — handleRequest', () => {
  it('initialize returns serverInfo + tools capability', () => {
    const r = handleRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } });
    expect(r.result.serverInfo.name).toBe('front-door');
    expect(r.result.serverInfo.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(r.result.capabilities.tools).toBeDefined();
    expect(r.result.protocolVersion).toBe('2025-06-18');
  });

  it('tools/list advertises front_door_verify with an input schema', () => {
    const r = handleRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const names = r.result.tools.map((t) => t.name);
    expect(names).toContain('front_door_verify');
    expect(names).toContain('front_door_standard');
    const verifyTool = r.result.tools.find((t) => t.name === 'front_door_verify');
    expect(verifyTool.inputSchema.properties.runDoctests.type).toBe('boolean');
    expect(TOOLS.length).toBeGreaterThanOrEqual(2);
  });

  it('tools/list emits all four explicit boolean hints on 100% of registered tools', () => {
    const r = handleRequest({ jsonrpc: '2.0', id: 42, method: 'tools/list' });
    const tools = r.result.tools;
    // Every advertised tool is the full registry — no tool is skipped.
    expect(tools.length).toBe(TOOLS.length);
    expect(tools.length).toBeGreaterThanOrEqual(2);
    for (const tool of tools) {
      expect(tool.annotations, `${tool.name} is missing an annotations object`).toBeTypeOf('object');
      for (const key of HINT_KEYS) {
        // Explicit boolean — not undefined, so clients never fall back to the
        // conservative MCP defaults (destructive + open-world).
        expect(tool.annotations[key], `${tool.name}.annotations.${key} must be an explicit boolean`).toBeTypeOf(
          'boolean',
        );
      }
    }
  });

  it('the exported TOOLS table itself carries all four boolean hints on every tool', () => {
    for (const tool of TOOLS) {
      expect(tool.annotations, `${tool.name} is missing an annotations object`).toBeTypeOf('object');
      for (const key of HINT_KEYS) {
        expect(tool.annotations[key], `${tool.name}.annotations.${key} must be an explicit boolean`).toBeTypeOf(
          'boolean',
        );
      }
    }
  });

  it('hints are behavior-accurate per tool (read-only default vs --allow-doctests)', () => {
    const rDefault = handleRequest({ jsonrpc: '2.0', id: 43, method: 'tools/list' });
    const byNameDefault = Object.fromEntries(rDefault.result.tools.map((t) => [t.name, t.annotations]));

    // Default MCP mode hard-disables runDoctests -> genuinely 100% read-only.
    expect(byNameDefault.front_door_verify).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
    expect(byNameDefault.front_door_standard).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });

    // When started with --allow-doctests, child-process doctests are permitted -> readOnlyHint: false.
    const rOptIn = handleRequest({ jsonrpc: '2.0', id: 44, method: 'tools/list' }, { allowDoctests: true });
    const byNameOptIn = Object.fromEntries(rOptIn.result.tools.map((t) => [t.name, t.annotations]));
    expect(byNameOptIn.front_door_verify.readOnlyHint).toBe(false);
    expect(buildTools({ allowDoctests: true })[0].annotations.readOnlyHint).toBe(false);
  });

  it('rejects runDoctests: true by default and allows it only when allowDoctests: true', () => {
    const dir = makeRepo(CLEAN);
    const blocked = handleRequest(
      {
        jsonrpc: '2.0',
        id: 50,
        method: 'tools/call',
        params: { name: 'front_door_verify', arguments: { root: dir, runDoctests: true } },
      },
      { cwd: dir },
    );
    expect(blocked.result.isError).toBe(true);
    expect(blocked.result.content[0].text).toContain('--allow-doctests');

    const allowed = handleRequest(
      {
        jsonrpc: '2.0',
        id: 51,
        method: 'tools/call',
        params: { name: 'front_door_verify', arguments: { root: dir, runDoctests: true } },
      },
      { cwd: dir, allowDoctests: true },
    );
    expect(allowed.result.isError).toBe(false);
    expect(allowed.result.structuredContent.gate.pass).toBe(true);
  });

  it('tools/call front_door_verify returns the structured scorecard (gate PASS) on a clean repo', () => {
    const dir = makeRepo(CLEAN);
    const r = call('front_door_verify', { root: dir }, dir);
    expect(r.result.isError).toBe(false);
    expect(r.result.structuredContent.gate.pass).toBe(true);
    expect(r.result.content[0].text).toContain('Gate PASS');
  });

  it('a failing gate is a valid result, not a tool error', () => {
    const dir = makeRepo(DIRTY);
    const r = call('front_door_verify', { root: dir }, dir);
    expect(r.result.isError).toBe(false);
    expect(r.result.structuredContent.gate.pass).toBe(false);
    expect(r.result.structuredContent.counts.total).toBeGreaterThan(0);
  });

  it('front_door_verify resolves root from the server cwd when no arg is given', () => {
    const dir = makeRepo(CLEAN);
    const r = call('front_door_verify', {}, dir);
    expect(r.result.structuredContent.gate.pass).toBe(true);
  });

  it('allows ".", exact cwd, and subdirectories inside cwd', () => {
    const dir = makeRepo(CLEAN);
    const sub = join(dir, 'packages', 'sub');
    mkdirSync(sub, { recursive: true });
    for (const [name, content] of Object.entries(CLEAN)) writeFileSync(join(sub, name), content);

    expect(call('front_door_verify', { root: '.' }, dir).result.isError).toBe(false);
    expect(call('front_door_verify', { root: dir }, dir).result.isError).toBe(false);
    const subResp = call('front_door_verify', { root: 'packages/sub' }, dir);
    expect(subResp.result.isError).toBe(false);
    expect(subResp.result.structuredContent.gate.pass).toBe(true);
  });

  it('rejects "../outside", absolute external paths, missing paths, file paths, NUL bytes, and escaping symlinks', () => {
    const parent = mkdtempSync(join(tmpdir(), 'fd-mcp-parent-'));
    dirs.push(parent);
    const cwdDir = join(parent, 'workspace');
    const outsideDir = join(parent, 'outside');
    mkdirSync(cwdDir, { recursive: true });
    mkdirSync(outsideDir, { recursive: true });
    for (const [name, content] of Object.entries(CLEAN)) {
      writeFileSync(join(cwdDir, name), content);
      writeFileSync(join(outsideDir, name), content);
    }

    const relEscape = call('front_door_verify', { root: '../outside' }, cwdDir);
    expect(relEscape.result.isError).toBe(true);
    expect(relEscape.result.content[0].text).toMatch(/escapes allowed roots/);

    const absExternal = call('front_door_verify', { root: outsideDir }, cwdDir);
    expect(absExternal.result.isError).toBe(true);
    expect(absExternal.result.content[0].text).toMatch(/escapes allowed roots/);

    const missing = call('front_door_verify', { root: 'does-not-exist' }, cwdDir);
    expect(missing.result.isError).toBe(true);
    expect(missing.result.content[0].text).toMatch(/does not exist/);

    const fileNotDir = call('front_door_verify', { root: 'README.md' }, cwdDir);
    expect(fileNotDir.result.isError).toBe(true);
    expect(fileNotDir.result.content[0].text).toMatch(/not a directory/);

    const nulByte = call('front_door_verify', { root: 'sub\0evil' }, cwdDir);
    expect(nulByte.result.isError).toBe(true);
    expect(nulByte.result.content[0].text).toMatch(/null byte/);

    const symlinkPath = join(cwdDir, 'escape-link');
    symlinkSync(outsideDir, symlinkPath, process.platform === 'win32' ? 'junction' : 'dir');
    const symEscape = call('front_door_verify', { root: 'escape-link' }, cwdDir);
    expect(symEscape.result.isError).toBe(true);
    expect(symEscape.result.content[0].text).toMatch(/escapes allowed roots/);
  });

  it('honors explicit allowedRoots on handleRequest and resolveContainedRoot', () => {
    const dirA = makeRepo(CLEAN);
    const dirB = makeRepo(CLEAN);
    const dirC = makeRepo(CLEAN);

    expect(resolveContainedRoot([dirA, dirB], dirB, dirA)).toBe(realpathSync(dirB));
    expect(() => resolveContainedRoot([dirA, dirB], dirC, dirA)).toThrow(/escapes allowed roots/);
    expect(() => resolveContainedRoot([join(dirA, 'missing-root')], dirA, dirA)).toThrow(/no accessible directory/);

    const allowed = call('front_door_verify', { root: dirB }, dirA, { allowedRoots: [dirA, dirB] });
    expect(allowed.result.isError).toBe(false);
    expect(allowed.result.structuredContent.gate.pass).toBe(true);

    const denied = call('front_door_verify', { root: dirC }, dirA, { allowedRoots: [dirA, dirB] });
    expect(denied.result.isError).toBe(true);
    expect(denied.result.content[0].text).toMatch(/escapes allowed roots/);
  });

  it('front_door_standard returns the spine', () => {
    const r = call('front_door_standard', {});
    expect(r.result.content[0].text).toContain('README.md spine');
  });

  it('an unknown tool is a tool error (isError), not a protocol error', () => {
    const r = call('front_door_nope', {});
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toMatch(/Unknown tool/);
  });

  it('an unknown method is a JSON-RPC method-not-found error', () => {
    const r = handleRequest({ jsonrpc: '2.0', id: 9, method: 'resources/list' });
    expect(r.error.code).toBe(-32601);
  });

  it('a notification gets no response', () => {
    expect(handleRequest({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
  });
});

describe('front-door MCP — stdio loop (spawn smoke test)', () => {
  it('answers an initialize handshake over stdio via `front-door mcp`', () => {
    const req = `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })}\n`;
    const res = spawnSync('node', [CLI, 'front-door', 'mcp'], { input: req, encoding: 'utf-8', timeout: 15000 });
    const line = res.stdout.trim().split('\n').filter(Boolean)[0];
    const parsed = JSON.parse(line);
    expect(parsed.result.serverInfo.name).toBe('front-door');
  });

  it('startServer handles chunked JSON-RPC lines, parse errors, ping, and EOF in-process', () => {
    const stdin = new EventEmitter();
    stdin.setEncoding = () => {};
    const outChunks = [];
    const errChunks = [];
    let exitCode = null;
    const stdout = {
      writableLength: 0,
      write(s) {
        outChunks.push(s);
      },
    };
    const stderr = {
      write(s) {
        errChunks.push(s);
      },
    };
    startServer({
      stdin,
      stdout,
      stderr,
      exit: (code) => {
        exitCode = code;
      },
    });
    expect(errChunks.join('')).toContain('running on stdio');

    stdin.emit('data', 'not-json\n{"jsonrpc":"2.0","id":7,"method":"pi');
    stdin.emit('data', 'ng"}\n{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    stdin.emit('end');

    expect(exitCode).toBe(0);
    const lines = outChunks
      .join('')
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l));
    expect(lines[0].error.code).toBe(-32700);
    expect(lines[1].id).toBe(7);
    expect(lines[1].result).toEqual({});
  });

  it('startServer runs front_door_verify doctests asynchronously without stalling a queued ping', async () => {
    const blocks = Array.from({ length: 4 }, (_, i) => `\`\`\`js\nconst v${i} = ${i} + 1;\n\`\`\``).join('\n\n');
    const dir = makeRepo({
      ...CLEAN,
      'README.md': `# t\n\nA small CLI.\n\n${blocks}\n`,
    });

    // Direct handleRequestAsync check
    const asyncResp = await handleRequestAsync(
      {
        jsonrpc: '2.0',
        id: 100,
        method: 'tools/call',
        params: { name: 'front_door_verify', arguments: { root: dir, runDoctests: true } },
      },
      { cwd: dir, allowDoctests: true },
    );
    expect(asyncResp.result.isError).toBe(false);
    expect(asyncResp.result.structuredContent.gate.pass).toBe(true);

    // Invalid path inside handleRequestAsync returns structured toolError
    const errResp = await handleRequestAsync(
      {
        jsonrpc: '2.0',
        id: 101,
        method: 'tools/call',
        params: { name: 'front_door_verify', arguments: { root: '../escape', runDoctests: true } },
      },
      { cwd: dir, allowDoctests: true },
    );
    expect(errResp.result.isError).toBe(true);

    // Non-blocking startServer proof: ping queued right after doctest verify resolves BEFORE verify finishes
    const stdin = new EventEmitter();
    stdin.setEncoding = () => {};
    const received = [];
    let resolveExit;
    const exited = new Promise((res) => {
      resolveExit = res;
    });
    const stdout = {
      writableLength: 0,
      write(s) {
        for (const l of s.trim().split('\n').filter(Boolean)) {
          received.push(JSON.parse(l));
        }
      },
    };
    const stderr = { write() {} };

    startServer({
      stdin,
      stdout,
      stderr,
      cwd: dir,
      allowDoctests: true,
      exit: (code) => resolveExit(code),
    });

    const verifyReq = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'front_door_verify', arguments: { root: dir, runDoctests: true } },
    });
    const pingReq = JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'ping' });

    stdin.emit('data', `${verifyReq}\n${pingReq}\n`);
    stdin.emit('end');

    const code = await exited;
    expect(code).toBe(0);
    expect(received.length).toBe(2);
    // Ping MUST answer immediately before the async doctest subprocesses finish
    expect(received[0].id).toBe(2);
    expect(received[0].result).toEqual({});
    expect(received[1].id).toBe(1);
    expect(received[1].result.isError).toBe(false);
    expect(received[1].result.structuredContent.gate.pass).toBe(true);
  });
});
