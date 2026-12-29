import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCommandAgent } from '../cli/front-door/ablation/agent.mjs';
import { makeCommandExecutor } from '../cli/front-door/ablation/execute.mjs';
import { runAblationCli } from '../cli/front-door/ablation/index.mjs';
import { parseFlags, main as runFrontDoorMain } from '../cli/front-door/index.mjs';
import { verify } from '../cli/front-door/verify.mjs';
import {
  buildStarlightCustomCss,
  buildStarlightMarkdownContentOverride,
  buildStarlightSearchOverride,
  resolveAccent,
  runCli,
} from '../cli/init.mjs';

const ROOT = join(import.meta.dirname, '..');

async function loadDogfoodSiteConfig() {
  const rawTs = readFileSync(join(ROOT, 'site', 'src', 'site-config.ts'), 'utf-8');
  const { outputText } = ts.transpileModule(rawTs, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const dataUrl = `data:text/javascript;base64,${Buffer.from(outputText, 'utf-8').toString('base64')}`;
  const mod = await import(dataUrl);
  return mod.config;
}

function srgbToLinear(c8) {
  const s = c8 / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const tempDirs = [];
afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('P0 — packaging & optional peerDependenciesMeta', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));

  it('maintains zero runtime dependencies', () => {
    expect(pkg.dependencies ?? {}).toEqual({});
  });

  it('marks all UI peerDependencies as optional in peerDependenciesMeta so front-door installs Astro-free', () => {
    const peers = Object.keys(pkg.peerDependencies ?? {});
    expect(peers.length).toBeGreaterThanOrEqual(3);
    for (const peer of peers) {
      expect(pkg.peerDependenciesMeta?.[peer]).toEqual({ optional: true });
    }
  });
});

describe('P1 — safe-by-default CodeCardGrid / ApiList & SECURITY.md hygiene', () => {
  it('CodeCardGrid escapes cards[].code by default and only uses set:html behind c.rawHtml', () => {
    const src = readFileSync(join(ROOT, 'components', 'CodeCardGrid.astro'), 'utf-8');
    expect(src).toContain('<code>{c.code}</code>');
    expect(src).toContain('c.rawHtml ? <code set:html={c.code} />');
  });

  it('ApiList escapes apis[].signature and apis[].description by default behind explicit raw*Html flags', () => {
    const src = readFileSync(join(ROOT, 'components', 'ApiList.astro'), 'utf-8');
    expect(src).toContain('<code>{a.signature}</code>');
    expect(src).toContain('a.rawSignatureHtml ? <code set:html={a.signature} />');
    expect(src).toContain('{a.description}');
    expect(src).toContain('a.rawDescriptionHtml');
    expect(src).toMatch(/a\.rawDescriptionHtml\s*\?\s*\(\s*<p[^>]*set:html=\{a\.description\}/);
  });

  it('SECURITY.md routes reports via GitHub Security Advisories with no bouncing noreply email', () => {
    const sec = readFileSync(join(ROOT, 'SECURITY.md'), 'utf-8');
    expect(sec).toContain('security/advisories/new');
    expect(sec).not.toContain('users.noreply.github.com');
    expect(sec).toContain('--allow-doctests');
    expect(sec).toContain('--run-doctests');
  });
});

describe('P2 — WCAG 1.4.11 interactive border token & dogfood site-config parity', () => {
  const themeCss = readFileSync(join(ROOT, 'styles', 'theme.css'), 'utf-8');
  const tokenMatches = [...themeCss.matchAll(/(--color-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)];
  const tokens = Object.fromEntries(tokenMatches.map((m) => [m[1], m[2].toLowerCase()]));

  it('defines --color-edge-interactive clearing >= 3.0:1 WCAG 1.4.11 contrast across all 3 dark surfaces', () => {
    expect(tokens['--color-edge-interactive']).toBeDefined();
    for (const surfaceKey of ['--color-surface', '--color-surface-raised', '--color-surface-strong']) {
      const ratio = contrastRatio(tokens['--color-edge-interactive'], tokens[surfaceKey]);
      expect(ratio, `${surfaceKey} vs --color-edge-interactive contrast ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(
        3.0,
      );
    }
  });

  it('applies border-edge-interactive to shared and app template interactive controls', () => {
    for (const relPath of [
      ['components', 'BaseLayout.astro'],
      ['components', 'Hero.astro'],
      ['components', 'PricingGrid.astro'],
      ['components', 'DocLayout.astro'],
      ['components', 'FilterBar.astro'],
      ['templates', 'app', 'site', 'src', 'components', 'app', 'FormField.astro'],
      ['templates', 'app', 'site', 'src', 'components', 'app', 'Topbar.astro'],
      ['templates', 'app', 'site', 'src', 'components', 'app', 'UserMenu.astro'],
      ['templates', 'app', 'site', 'src', 'components', 'app', 'WorkspaceSwitcher.astro'],
    ]) {
      const src = readFileSync(join(ROOT, ...relPath), 'utf-8');
      expect(src, relPath.join('/')).toContain('border-edge-interactive');
    }
  });

  it('dogfood site/src/site-config.ts stays in lockstep with all templates, components, tokens, and front-door', async () => {
    const dogfoodSiteConfig = await loadDogfoodSiteConfig();
    expect(dogfoodSiteConfig.packageUrl).toBe('https://www.npmjs.com/package/@mcptoolshop/site-theme');

    // 1. All auto-discovered templates appear in #templates DataTable
    const discoveredTemplates = readdirSync(join(ROOT, 'templates'), { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(ROOT, 'templates', d.name, 'template.json')))
      .map((d) => d.name)
      .sort();
    const templatesSection = dogfoodSiteConfig.sections.find((s) => s.id === 'templates' && s.kind === 'data-table');
    expect(templatesSection).toBeDefined();
    const documentedTemplates = templatesSection.rows.map((r) => r[0]).sort();
    expect(documentedTemplates).toEqual(discoveredTemplates);

    // 2. All .astro components in components/ appear in #components ApiList
    const discoveredComponents = readdirSync(join(ROOT, 'components'))
      .filter((f) => f.endsWith('.astro'))
      .map((f) => f.replace(/\.astro$/, ''))
      .sort();
    const componentsSection = dogfoodSiteConfig.sections.find((s) => s.id === 'components' && s.kind === 'api');
    expect(componentsSection).toBeDefined();
    const documentedComponents = componentsSection.apis.map((a) => a.signature.split('(')[0].trim()).sort();
    expect(documentedComponents).toEqual(discoveredComponents);

    // 3. All semantic CSS tokens in styles/theme.css appear in #tokens DataTable
    const tokensSection = dogfoodSiteConfig.sections.find((s) => s.id === 'tokens' && s.kind === 'data-table');
    expect(tokensSection).toBeDefined();
    const documentedTokens = tokensSection.rows.map((r) => r[0]).sort();
    expect(documentedTokens).toEqual(Object.keys(tokens).sort());

    // 4. Front-door second pillar and handbookUrl are wired on the homepage
    const frontDoorSection = dogfoodSiteConfig.sections.find((s) => s.id === 'front-door');
    expect(frontDoorSection).toBeDefined();
    expect(dogfoodSiteConfig.handbookUrl).toBe('handbook/');
  });

  it('Starlight handbook custom CSS clears WCAG AA contrast in dark and light modes for all 7 accents', () => {
    const accents = ['emerald', 'amber', 'blue', 'rose', 'violet', 'cyan', 'pink'];
    expect(buildStarlightCustomCss('unknown')).toBeNull();

    for (const name of accents) {
      const accent = resolveAccent(name);
      expect(accent, name).not.toBeNull();

      // Dark mode text accent on #09090b, #18181b, and inline-code #27272a
      expect(contrastRatio(accent.high, '#09090b'), `${name} dark high on #09090b`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent.high, '#18181b'), `${name} dark high on #18181b`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent.high, '#27272a'), `${name} dark high on inline code #27272a`).toBeGreaterThanOrEqual(
        4.5,
      );

      // Light mode accents on #ffffff and linked inline code background #f4f4f5
      expect(contrastRatio(accent.lightMid, '#ffffff'), `${name} lightMid on #ffffff`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent.lightHigh, '#ffffff'), `${name} lightHigh on #ffffff`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(accent.lightHigh, '#f4f4f5'), `${name} lightHigh on #f4f4f5`).toBeGreaterThanOrEqual(4.5);

      const css = buildStarlightCustomCss(name);
      expect(css).toContain('--sl-color-bg-inline-code: #27272a');
      expect(css).toContain('--sl-color-bg-inline-code: #f4f4f5');
      expect(css).toContain(":root[data-theme='light'] .sl-markdown-content a code");
      expect(css).toContain('site-search button[data-open-modal] > kbd');
      expect(css).toContain('.sl-markdown-content .st-table-wrap');
      expect(css).toContain('--ec-codeBg: #18181b');
      expect(css).toContain('--ec-brdRad: 12px');
      expect(css).toContain('--ec-codeBg: #f4f4f5');
    }

    const dogfoodStarlightCss = readFileSync(join(ROOT, 'site', 'src', 'styles', 'starlight-custom.css'), 'utf-8');
    expect(dogfoodStarlightCss).toContain('--sl-color-bg-inline-code: #27272a');
    expect(dogfoodStarlightCss).toContain('--sl-color-bg-inline-code: #f4f4f5');
    expect(dogfoodStarlightCss).toContain(":root[data-theme='light'] .sl-markdown-content a code");
    expect(dogfoodStarlightCss).toContain('site-search button[data-open-modal] > kbd');
    expect(dogfoodStarlightCss).toContain('.sl-markdown-content .st-table-wrap');
    expect(dogfoodStarlightCss).toContain('--ec-codeBg: #18181b');
    expect(dogfoodStarlightCss).toContain(":root[data-theme='light']");
    expect(dogfoodStarlightCss).toContain('.expressive-code .frame');

    const dogfoodAstroConfig = readFileSync(join(ROOT, 'site', 'astro.config.mjs'), 'utf-8');
    expect(dogfoodAstroConfig).toContain("Search: './src/components/Search.astro'");
    expect(dogfoodAstroConfig).toContain("MarkdownContent: './src/components/MarkdownContent.astro'");
    expect(readFileSync(join(ROOT, 'site', 'src', 'components', 'Search.astro'), 'utf-8')).toBe(
      buildStarlightSearchOverride(),
    );
    expect(readFileSync(join(ROOT, 'site', 'src', 'components', 'MarkdownContent.astro'), 'utf-8')).toBe(
      buildStarlightMarkdownContentOverride(),
    );
  });
});

describe('P3 — in-process CLI entrypoint coverage (init, handbook, front-door, ablation)', () => {
  it('exercises runCli init, handbook, list-templates, help, and version in-process', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'st-inproc-'));
    tempDirs.push(tmp);
    writeFileSync(
      join(tmp, 'package.json'),
      JSON.stringify({ name: '@mcptoolshop/demo-tool', version: '1.0.0', description: 'Demo' }),
    );

    const logs = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => logs.push(args.join(' ')));

    await runCli(['node', 'init.mjs', '--help']);
    await runCli(['node', 'init.mjs', '--version']);
    await runCli(['node', 'init.mjs', 'list-templates']);
    await runCli(['node', 'init.mjs', 'list-templates', '--json']);
    await runCli(['node', 'init.mjs', 'init', '--template', 'default', '--dry-run', '--out', tmp]);
    await runCli(['node', 'init.mjs', 'init', '--template', 'tool', '--out', tmp]);
    expect(existsSync(join(tmp, 'site', 'src', 'site-config.ts'))).toBe(true);

    await runCli(['node', 'init.mjs', 'handbook', '--accent', 'violet', '--dry-run', '--out', tmp]);
    await runCli(['node', 'init.mjs', 'handbook', '--accent', 'emerald', '--out', tmp]);
    expect(existsSync(join(tmp, 'site', 'src', 'content.config.ts'))).toBe(true);

    // Recursive app template scaffold
    const tmpApp = mkdtempSync(join(tmpdir(), 'st-inproc-app-'));
    tempDirs.push(tmpApp);
    await runCli(['node', 'init.mjs', 'init', '--template', 'app', '--out', tmpApp]);
    expect(existsSync(join(tmpApp, 'site', 'src', 'pages', 'index.astro'))).toBe(true);
    expect(logs.join('\n')).toContain('Available templates');
  });

  it('exercises front-door CLI actions (help, standard, init, verify, eval) and ablation CLI in-process', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'st-fd-inproc-'));
    tempDirs.push(tmp);
    writeFileSync(join(tmp, 'package.json'), JSON.stringify({ name: 'demo', scripts: { test: 'vitest' } }));

    const out = [];
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      out.push(String(chunk));
      return true;
    });
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
      throw new Error(`EXIT:${code}`);
    });

    runFrontDoorMain(['--help']);
    runFrontDoorMain(['standard']);
    runFrontDoorMain(['init', '--dry-run', '--out', tmp]);
    runFrontDoorMain(['init', '--out', tmp]);
    runFrontDoorMain(['init', '--out', tmp]); // second pass exercises skipped path

    expect(() => runFrontDoorMain(['verify', '--json', '--out', tmp])).toThrow(/EXIT:/);
    const receiptPath = join(tmp, 'eval.json');
    expect(() => runFrontDoorMain(['eval', '--out', receiptPath])).toThrow('EXIT:0');
    expect(existsSync(receiptPath)).toBe(true);

    const ablationPath = join(tmp, 'ablation.json');
    runAblationCli(['run', '--instances', '6', '--seed', '42', '--out', ablationPath]);
    expect(existsSync(ablationPath)).toBe(true);

    expect(() => runAblationCli(['run', '--corpus', 'swebench'])).toThrow('EXIT:2');
    expect(() => runAblationCli(['--adapter', 'command'])).toThrow('EXIT:2');
    runFrontDoorMain([
      'ablation',
      'run',
      '--instances',
      '4',
      '--json',
      '--dataset',
      'syn',
      '--stamped-at',
      '2026-12-13T00:00:00Z',
    ]);
    runFrontDoorMain([]);
    expect(() => runFrontDoorMain(['verify', '--out', tmp])).toThrow(/EXIT:/);
    expect(() => runFrontDoorMain(['eval', '--json'])).toThrow('EXIT:0');

    const errOut = [];
    vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
      errOut.push(String(chunk));
      return true;
    });
    expect(() => runFrontDoorMain(['bogus'])).toThrow('EXIT:1');
    expect(errOut.join('')).toContain('Unknown front-door action');

    expect(
      parseFlags(['--force', '--run-doctests', '--allow-doctests', '--json', '--dry-run', '--out', 'dir']),
    ).toEqual({
      out: 'dir',
      json: true,
      force: true,
      dryRun: true,
      runDoctests: true,
      allowDoctests: true,
    });

    expect(exitSpy).toHaveBeenCalled();
    expect(out.join('')).toContain('front-door');
  });

  it('exercises makeCommandAgent, makeCommandExecutor, and empty/invalid verify roots', () => {
    expect(() => makeCommandAgent({ command: '' })).toThrow(/command.*required/);
    expect(() => makeCommandExecutor({ command: '' })).toThrow(/command.*required/);

    const okAgent = makeCommandAgent({
      command: process.execPath,
      args: ['-e', 'const fs=require("node:fs"); fs.writeFileSync("src.js","export const x = 2;\\n");'],
    });
    const agentRes = okAgent({ 'src.js': 'export const x = 1;\n' }, { task: { id: 't1' } }, { hash: 'p1' });
    expect(agentRes.workspace['src.js']).toContain('x = 2');

    const failAgent = makeCommandAgent({
      command: process.execPath,
      args: ['-e', 'process.stderr.write("boom"); process.exit(2);'],
    });
    expect(() => failAgent({ 'src.js': '1' }, {}, {})).toThrow(/exited 2.*boom/);

    const exec = makeCommandExecutor({
      command: process.execPath,
      args: ['-e', 'console.log("PASS test_a\\nFAIL test_b");'],
    });
    const execRes = exec({ 'a.txt': 'ok' });
    expect(execRes.passing).toEqual(new Set(['test_a']));
    expect(execRes.failing).toEqual(new Set(['test_b']));
    expect(execRes.code).toBe(0);

    const emptyDir = mkdtempSync(join(tmpdir(), 'st-empty-'));
    tempDirs.push(emptyDir);
    const scEmpty = verify({ root: emptyDir });
    expect(scEmpty.findings.some((f) => f.title === 'No README.md')).toBe(true);
    expect(scEmpty.findings.some((f) => f.title === 'No AGENTS.md')).toBe(true);

    writeFileSync(join(emptyDir, 'package.json'), '{ malformed json');
    const scMalformed = verify({ root: emptyDir });
    expect(scMalformed.findings.length).toBeGreaterThanOrEqual(2);
  });
});
