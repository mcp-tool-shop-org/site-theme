#!/usr/bin/env node

import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatesDir = resolve(join(__dirname, '..', 'templates'));
const cwd = process.cwd();
const pkgVersion = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8')).version;

// --- Helpers ---

function die(msg) {
  console.error(`\x1b[31mError:\x1b[0m ${msg}`);
  process.exit(1);
}

function info(msg) {
  console.log(`\x1b[36m>\x1b[0m ${msg}`);
}

export function deriveBadge(name) {
  return String(name ?? '')
    .split('-')
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 2);
}

export function unscopeName(name) {
  return String(name ?? '').replace(/^@[^/]+\//, '');
}

export function extractRepoName(repoUrl) {
  if (!repoUrl) return '';
  return (
    String(repoUrl)
      .replace(/\.git$/, '')
      .split('/')
      .pop() || ''
  );
}

function extractRepoNameFromGit() {
  try {
    const url = execSync('git remote get-url origin', { encoding: 'utf-8', timeout: 5000 }).trim();
    return extractRepoName(url);
  } catch {
    return '';
  }
}

function readTemplate(templateName, fileName) {
  return readFileSync(join(templatesDir, templateName, fileName), 'utf-8');
}

export function applyVars(content, vars) {
  const safeVars = vars && typeof vars === 'object' ? vars : {};
  return String(content ?? '').replace(/\{\{(\w+)\}\}/g, (_, key) =>
    Object.hasOwn(safeVars, key) ? (safeVars[key] ?? '') : '',
  );
}

export function resolveTemplateDir(baseTemplatesDir, templateName) {
  if (typeof templateName !== 'string' || !templateName || templateName.includes('\0')) return null;
  const base = resolve(baseTemplatesDir);
  const target = resolve(base, templateName);
  const rel = relative(base, target);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) return null;
  return target;
}

export function resolveAccent(accentName) {
  if (typeof accentName !== 'string') return null;
  return Object.hasOwn(ACCENT_MAP, accentName) ? ACCENT_MAP[accentName] : null;
}

function writeFile(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, 'utf-8');
}

// --- Accent color lookup for Starlight handbook ---

const ACCENT_MAP = {
  emerald: {
    low: '#022c22',
    mid: '#34d399',
    high: '#6ee7b7',
    lightLow: '#d1fae5',
    lightMid: '#047857',
    lightHigh: '#065f46',
  },
  amber: {
    low: '#451a03',
    mid: '#d97706',
    high: '#fbbf24',
    lightLow: '#fef3c7',
    lightMid: '#b45309',
    lightHigh: '#78350f',
  },
  blue: {
    low: '#1e1b4b',
    mid: '#3b82f6',
    high: '#93c5fd',
    lightLow: '#dbeafe',
    lightMid: '#1d4ed8',
    lightHigh: '#1e3a8a',
  },
  rose: {
    low: '#4c0519',
    mid: '#f43f5e',
    high: '#fb7185',
    lightLow: '#ffe4e6',
    lightMid: '#be123c',
    lightHigh: '#881337',
  },
  violet: {
    low: '#2e1065',
    mid: '#8b5cf6',
    high: '#a78bfa',
    lightLow: '#ede9fe',
    lightMid: '#6d28d9',
    lightHigh: '#4c1d95',
  },
  cyan: {
    low: '#083344',
    mid: '#06b6d4',
    high: '#67e8f9',
    lightLow: '#cffafe',
    lightMid: '#0e7490',
    lightHigh: '#155e75',
  },
  pink: {
    low: '#500724',
    mid: '#ec4899',
    high: '#f9a8d4',
    lightLow: '#fce7f3',
    lightMid: '#be185d',
    lightHigh: '#831843',
  },
};

export function buildStarlightCustomCss(accentName) {
  const accent = resolveAccent(accentName);
  if (!accent) return null;
  return `/* Align Starlight & Expressive Code with @mcptoolshop/site-theme palette */
/* Accent: ${accent.mid} (${accentName}) */
:root,
:root[data-theme='dark'] {
  --sl-color-accent-low: ${accent.low};
  --sl-color-accent: ${accent.mid};
  --sl-color-accent-high: ${accent.high};
  --sl-color-bg: #09090b;
  --sl-color-bg-nav: #09090b;
  --sl-color-bg-sidebar: #09090b;
  --sl-color-bg-inline-code: #27272a;
  --sl-color-black: #09090b;
  --sl-color-gray-6: #18181b;
  --sl-color-gray-5: #27272a;
  --sl-color-hairline-light: #27272a;
  --sl-color-hairline: #27272a;
  --sl-color-white: #fafafa;
  --sl-color-text: #e4e4e7;
  --sl-color-text-accent: ${accent.high};

  /* Expressive Code — Carbon Raised parity */
  --ec-codeBg: #18181b;
  --ec-frm-edBg: #18181b;
  --ec-frm-trmBg: #18181b;
  --ec-frm-trmTtbBg: #111114;
  --ec-frm-edTabBarBg: #111114;
  --ec-brdCol: #27272a;
  --ec-brdRad: 12px;
  --ec-frm-frameBoxShdCssVal: none;
}

:root[data-theme='light'] {
  --sl-color-accent-low: ${accent.lightLow};
  --sl-color-accent: ${accent.lightMid};
  --sl-color-accent-high: ${accent.lightHigh};
  --sl-color-bg: #ffffff;
  --sl-color-bg-nav: #fafafa;
  --sl-color-bg-sidebar: #fafafa;
  --sl-color-bg-inline-code: #f4f4f5;
  --sl-color-black: #ffffff;
  --sl-color-gray-6: #f4f4f5;
  --sl-color-gray-5: #e4e4e7;
  --sl-color-hairline-light: #e4e4e7;
  --sl-color-hairline: #d4d4d8;
  --sl-color-white: #09090b;
  --sl-color-text: #18181b;
  --sl-color-text-accent: ${accent.lightHigh};

  /* Expressive Code — Light parity */
  --ec-codeBg: #f4f4f5;
  --ec-frm-edBg: #f4f4f5;
  --ec-frm-trmBg: #f4f4f5;
  --ec-frm-trmTtbBg: #e4e4e7;
  --ec-frm-edTabBarBg: #e4e4e7;
  --ec-brdCol: #d4d4d8;
  --ec-brdRad: 12px;
  --ec-frm-frameBoxShdCssVal: none;
}

/* WCAG 2.2 AA (>= 4.5:1) contrast for 13px linked inline code in light mode */
:root[data-theme='light'] .sl-markdown-content a code:not(:where(.not-content *)),
:root[data-theme='light'] a code {
  color: var(--sl-color-accent-high);
  background-color: var(--sl-color-bg-inline-code, #f4f4f5);
}

:root[data-theme='light'] .sl-markdown-content a:hover code:not(:where(.not-content *)),
:root[data-theme='light'] a:hover code {
  color: var(--sl-color-white);
  background-color: var(--sl-color-gray-5, #e4e4e7);
}

/* WCAG 2.2 SC 2.5.3 Label in Name: keep shortcut keycaps out of search button visible label */
site-search button[data-open-modal] > kbd {
  display: none !important;
}

/* WCAG 2.2 SC 2.1.1 / 1.4.10: keyboard-focusable horizontal scroll for handbook tables */
.sl-markdown-content .st-table-wrap {
  overflow-x: auto;
  max-width: 100%;
  -webkit-overflow-scrolling: touch;
  border-radius: 0.5rem;
}

.sl-markdown-content .st-table-wrap:focus-visible {
  outline: 2px solid var(--sl-color-accent);
  outline-offset: 2px;
}

.sl-markdown-content .st-table-wrap > table:not(:where(.not-content *)) {
  display: table;
  width: 100%;
  overflow: visible;
  margin-top: 0;
}

.expressive-code .frame {
  border-radius: var(--ec-brdRad);
  overflow: hidden;
}
`;
}

export function buildStarlightSearchOverride() {
  return `---
/**
 * WCAG 2.2 SC 2.5.3 (Label in Name) & SC 4.1.3 (Status Messages) compliant
 * Starlight Search override.
 *
 * 1. Removes Starlight's inline \`<kbd>Ctrl K</kbd>\` visual shortcut inside the
 *    Search trigger button so visible text ("Search") aligns with \`aria-label\`
 *    while preserving \`aria-keyshortcuts\` and Ctrl+K / Cmd+K.
 * 2. Mounts a persistent \`role="status" aria-live="polite" aria-atomic="true"\`
 *    live region up front and mirrors Pagefind's recreated \`.pagefind-ui__message\`
 *    result counts into it so screen readers reliably announce search status
 *    updates on every query (7efe1860).
 */
import DefaultSearch from '@astrojs/starlight/components/Search.astro';
---

<DefaultSearch {...Astro.props}><slot /></DefaultSearch>
<span
  class="st-search-live-status"
  data-st-search-status
  role="status"
  aria-live="polite"
  aria-atomic="true"
></span>

<script is:inline>
  (() => {
    const openBtn = document.querySelector('site-search button[data-open-modal]');
    if (openBtn) {
      const shortcut = openBtn.querySelector('kbd');
      if (shortcut) {
        shortcut.setAttribute('aria-hidden', 'true');
        shortcut.remove();
      }
    }

    const liveStatus = document.querySelector('[data-st-search-status]');
    const searchRoot = document.querySelector('#starlight__search');
    if (searchRoot) {
      let lastMessage = '';
      const syncStatus = () => {
        // WCAG 2.2 SC 3.3.2: provide a persistent visible <label> for the Pagefind search input
        // so the field label never vanishes while typing (1468907c).
        const inputEl = searchRoot.querySelector('.pagefind-ui__search-input');
        if (inputEl && !searchRoot.querySelector('[data-st-search-label]')) {
          if (!inputEl.id) inputEl.id = 'st-starlight-search-input';
          const lbl = document.createElement('label');
          lbl.setAttribute('data-st-search-label', '');
          lbl.setAttribute('for', inputEl.id);
          lbl.className = 'st-search-visible-label';
          lbl.textContent = 'Search documentation';
          inputEl.parentElement?.insertBefore(lbl, inputEl);
        }

        if (liveStatus) {
          const msgEl = searchRoot.querySelector('.pagefind-ui__message');
          const nextMessage = msgEl ? (msgEl.textContent || '').replace(/\\s+/g, ' ').trim() : '';
          if (nextMessage !== lastMessage) {
            lastMessage = nextMessage;
            liveStatus.textContent = nextMessage;
          }
        }
      };
      syncStatus();
      const observer = new MutationObserver(syncStatus);
      observer.observe(searchRoot, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
  })();
</script>

<style is:global>
  site-search button[data-open-modal] > kbd {
    display: none !important;
  }
  .st-search-visible-label {
    display: block;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--sl-color-text);
    margin-bottom: 0.375rem;
  }
  .st-search-live-status {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
`;
}

export function buildStarlightMarkdownContentOverride() {
  return `---
/**
 * Accessible Starlight MarkdownContent override.
 *
 * Wraps Markdown \`<table>\` elements at build time in keyboard-focusable
 * \`.st-table-wrap\` group containers with unique heading-derived \`aria-label\`
 * attributes and \`scope="col"\` column headers (WCAG 2.2 SC 2.1.1 / 1.4.10 / 1.3.1),
 * working natively with Astro 7 Sätteri without \`@astrojs/markdown-remark\`.
 */
import DefaultMarkdownContent from '@astrojs/starlight/components/MarkdownContent.astro';
import { wrapAccessibleTablesHtml } from '@mcptoolshop/site-theme/accessible-tables';

const rawHtml = await Astro.slots.render('default');
const html = wrapAccessibleTablesHtml(rawHtml);
---

<DefaultMarkdownContent {...Astro.props}><Fragment set:html={html} /></DefaultMarkdownContent>
`;
}

const IGNORE_DIRS = new Set(['node_modules', 'dist', '.git', '.turbo', '.astro']);
const IGNORE_FILES = new Set(['.DS_Store', 'Thumbs.db']);
const TEXT_EXT = new Set(['.ts', '.mjs', '.js', '.json', '.astro', '.css', '.html', '.md', '.yml', '.yaml', '.toml']);

function walkDir(dir, base) {
  if (!base) base = dir;
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      results.push(...walkDir(join(dir, entry.name), base));
    } else {
      if (IGNORE_FILES.has(entry.name)) continue;
      const abs = join(dir, entry.name);
      const rel = relative(base, abs);
      if (rel.startsWith('..')) continue;
      results.push(abs);
    }
  }
  return results.sort();
}

function shouldTokenReplace(filePath) {
  if (TEXT_EXT.has(extname(filePath).toLowerCase())) return true;
  try {
    const buf = readFileSync(filePath, { encoding: null });
    const sample = buf.subarray(0, 512);
    return !sample.includes(0);
  } catch {
    return false;
  }
}

// --- Argument parsing ---

export function parseArgs(argv) {
  const args = argv.slice(2);

  // Top-level flags that short-circuit
  if (args.includes('--help') || args.includes('-h')) return { command: 'help', flags: {} };
  if (args.includes('--version') || args.includes('-V')) return { command: 'version', flags: {} };

  const command = args[0] && !args[0].startsWith('-') ? args[0] : 'init';
  const rest = command === args[0] ? args.slice(1) : args;

  const flags = { template: 'default', json: false, dryRun: false, out: '', accent: 'emerald' };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--template' && rest[i + 1]) {
      flags.template = rest[++i];
    } else if (rest[i] === '--json') {
      flags.json = true;
    } else if (rest[i] === '--dry-run') {
      flags.dryRun = true;
    } else if (rest[i] === '--out' && rest[i + 1]) {
      flags.out = rest[++i];
    } else if (rest[i] === '--accent' && rest[i + 1]) {
      flags.accent = rest[++i];
    }
  }

  return { command, flags };
}

function runHelp() {
  console.log(`
Usage: site-theme <command> [options]

Commands:
  init              Scaffold a new site from a template (default)
  handbook          Add Starlight handbook to an existing site
  front-door        Verify the repo's AI-native front door (README/AGENTS.md)
  list-templates    Show available templates

Options:
  --template <name> Template to use (default: "default")
  --accent <color>  Starlight accent color (default: "emerald")
                    Options: emerald, amber, blue, rose, violet, cyan, pink
  --dry-run         Preview files without creating them
  --out <dir>       Output directory (default: current directory)
  --json            Output as JSON (list-templates only)
  --help, -h        Show this help message
  --version, -V     Show version number
`);
}

function runVersion() {
  console.log(pkgVersion);
}

function getAvailableTemplates() {
  return readdirSync(templatesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const metaPath = join(templatesDir, d.name, 'template.json');
      if (!existsSync(metaPath)) return null;
      try {
        const meta = JSON.parse(readFileSync(metaPath, 'utf-8'));
        return { name: d.name, ...meta };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

// --- Commands ---

function runListTemplates(flags) {
  const templates = getAvailableTemplates();

  if (templates.length === 0) {
    die('No templates found.');
  }

  if (flags.json) {
    console.log(JSON.stringify({ templates }, null, 2));
    return;
  }

  console.log('');
  console.log('Available templates:');
  console.log('');
  for (const t of templates) {
    const tags = t.tags?.length ? ` \x1b[90m[${t.tags.join(', ')}]\x1b[0m` : '';
    console.log(`  \x1b[36m${t.name.padEnd(14)}\x1b[0m ${t.description}${tags}`);
  }
  console.log('');
  console.log('Usage: npx @mcptoolshop/site-theme init --template <name>');
  console.log('');
}

function runInit(flags) {
  const templateName = flags.template;
  const templateDir = resolveTemplateDir(templatesDir, templateName);
  const dryRun = flags.dryRun;
  const outDir = flags.out ? resolve(cwd, flags.out) : cwd;

  // Path traversal guard: resolved path must stay strictly within templates/
  if (!templateDir) {
    die(`Invalid template name "${templateName}" — path traversal not allowed.`);
  }

  if (!existsSync(templateDir)) {
    const available = getAvailableTemplates()
      .map((t) => t.name)
      .join(', ');
    die(`Template "${templateName}" not found. Available: ${available}`);
  }

  const siteDir = join(outDir, 'site');

  if (!dryRun && existsSync(siteDir)) {
    die('site/ directory already exists. Remove it first or run from a different repo.');
  }

  // Read repo's package.json (from outDir, which is the target project root)
  const pkgPath = join(outDir, 'package.json');
  let pkg = {};
  if (existsSync(pkgPath)) {
    try {
      pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    } catch {
      // ignore parse errors
    }
  }

  const packageName = pkg.name || 'my-package';
  const brandName = unscopeName(packageName);
  const description = pkg.description || 'A tool by mcp-tool-shop';
  const repoUrl =
    (typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url)
      ?.replace(/\.git$/, '')
      ?.replace(/^git\+/, '') || `https://github.com/mcp-tool-shop-org/${extractRepoNameFromGit() || brandName}`;
  const npmUrl = pkg.private ? '' : `https://www.npmjs.com/package/${packageName}`;
  const logoBadge = deriveBadge(brandName);
  const basePath = `/${extractRepoName(repoUrl) || brandName}`;

  const vars = {
    PACKAGE_NAME: packageName,
    BRAND_NAME: brandName,
    DESCRIPTION: description,
    REPO_URL: repoUrl,
    NPM_URL: npmUrl,
    LOGO_BADGE: logoBadge,
    BASE_PATH: basePath,
    THEME_VERSION: pkgVersion,
  };

  // Build the manifest of files to create
  const plan = [];
  const templateSiteDir = join(templateDir, 'site');
  const useRecursive = existsSync(templateSiteDir);

  if (useRecursive) {
    // Recursive mode: walk templates/<name>/site/ and copy all files
    const files = walkDir(templateSiteDir, templateSiteDir);
    for (const abs of files) {
      const rel = relative(templateSiteDir, abs).replace(/\\/g, '/');
      plan.push({ dest: `site/${rel}`, source: abs, target: join(siteDir, rel) });
    }
  } else {
    // Flat .tpl mode: map template files to output paths
    const tplFiles = readdirSync(templateDir).filter((f) => f.endsWith('.tpl'));
    const fileMap = {
      'astro.config.mjs.tpl': 'astro.config.mjs',
      'package.json.tpl': 'package.json',
      'tsconfig.json.tpl': 'tsconfig.json',
      'global.css.tpl': 'src/styles/global.css',
      'index.astro.tpl': 'src/pages/index.astro',
      'site-config.ts.tpl': 'src/site-config.ts',
    };
    for (const tpl of tplFiles) {
      if (tpl === 'pages.yml.tpl') continue;
      const dest = fileMap[tpl];
      if (!dest) continue;
      plan.push({ dest: `site/${dest}`, tpl, target: join(siteDir, dest) });
    }
  }

  // pages.yml.tpl lives at template root for all modes
  const pagesYmlPath = join(templateDir, 'pages.yml.tpl');
  if (existsSync(pagesYmlPath)) {
    const workflowDest = join(outDir, '.github', 'workflows', 'pages.yml');
    if (!existsSync(workflowDest)) {
      plan.push({ dest: '.github/workflows/pages.yml', tpl: 'pages.yml.tpl', target: workflowDest });
    }
  }

  const faviconSrc = join(__dirname, '..', 'assets', 'favicon.svg');
  if (existsSync(faviconSrc)) {
    plan.push({
      dest: 'site/public/favicon.svg',
      source: faviconSrc,
      target: join(siteDir, 'public', 'favicon.svg'),
    });
  }

  // --- Dry run: print what would be created and exit ---
  if (dryRun) {
    console.log('');
    console.log(`\x1b[33mDry run\x1b[0m — template: ${templateName}`);
    console.log('');
    console.log('Files that would be created:');
    for (const f of plan) {
      console.log(`  ${f.dest}`);
    }
    const gitignorePath = join(outDir, '.gitignore');
    if (!existsSync(gitignorePath) || !readFileSync(gitignorePath, 'utf-8').includes('site/.astro/')) {
      console.log('  .gitignore (updated)');
    }
    console.log('');
    console.log('Variables:');
    for (const [k, v] of Object.entries(vars)) {
      if (v) console.log(`  ${k}: ${v}`);
    }
    console.log('');
    return;
  }

  // --- Execute: create files ---
  info(`Template: ${templateName}`);
  info(`Package: ${packageName}`);
  info(`Brand: ${brandName} (${logoBadge})`);
  info(`Base path: ${basePath}`);
  if (flags.out) info(`Output: ${outDir}`);
  info('');

  for (const f of plan) {
    if (f.source) {
      // Recursive mode: copy with optional token replacement
      mkdirSync(dirname(f.target), { recursive: true });
      if (shouldTokenReplace(f.source)) {
        let content = applyVars(readFileSync(f.source, 'utf-8'), vars);
        if (f.dest === 'site/src/site-config.ts' && !npmUrl) {
          content = content.replace(/^\s*npmUrl:.*\r?\n/m, '');
        }
        writeFileSync(f.target, content, 'utf-8');
      } else {
        copyFileSync(f.source, f.target);
      }
    } else {
      // Flat .tpl mode
      let content = applyVars(readTemplate(templateName, f.tpl), vars);
      if (f.dest === 'site/src/site-config.ts' && !npmUrl) {
        content = content.replace(/^\s*npmUrl:.*\r?\n/m, '');
      }
      writeFile(f.target, content);
    }
    info(`Created ${f.dest}`);
  }

  // Update .gitignore with site/.astro/ if needed
  const gitignorePath = join(outDir, '.gitignore');
  if (existsSync(gitignorePath)) {
    const gitignoreContent = readFileSync(gitignorePath, 'utf-8');
    if (!gitignoreContent.includes('site/.astro/')) {
      writeFileSync(gitignorePath, `${gitignoreContent.trimEnd()}\nsite/.astro/\n`, 'utf-8');
      info('Added site/.astro/ to .gitignore');
    } else {
      info('Skipped .gitignore (site/.astro/ already present)');
    }
  } else {
    writeFileSync(gitignorePath, 'node_modules/\nsite/.astro/\n', 'utf-8');
    info('Created .gitignore with site/.astro/');
  }

  console.log('');
  console.log('\x1b[32mDone!\x1b[0m Site scaffold created.');
  console.log('');
  console.log('Next steps:');
  console.log(`  cd site && npm install`);
  console.log(`  Edit src/site-config.ts with your content`);
  console.log(`  npm run dev`);
  console.log('');
  console.log('To deploy to GitHub Pages:');
  console.log(`  1. Push to GitHub`);
  console.log(`  2. Repo → Settings → Pages → Source → "GitHub Actions"`);
  console.log(`  3. Push any change to site/ to trigger the first deploy`);
  console.log('');
}

// --- Handbook command ---

function readRepoVars(outDir) {
  const pkgPath = join(outDir, 'package.json');
  let pkg = {};
  if (existsSync(pkgPath)) {
    try {
      pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
    } catch {
      /* ignore */
    }
  }
  const packageName = pkg.name || 'my-package';
  const brandName = unscopeName(packageName);
  const description = pkg.description || 'A tool by mcp-tool-shop';
  const repoUrl =
    (typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url)
      ?.replace(/\.git$/, '')
      ?.replace(/^git\+/, '') || `https://github.com/mcp-tool-shop-org/${extractRepoNameFromGit() || brandName}`;
  const basePath = `/${extractRepoName(repoUrl) || brandName}`;
  return { packageName, brandName, description, repoUrl, basePath };
}

function runHandbook(flags) {
  const dryRun = flags.dryRun;
  const outDir = flags.out ? resolve(cwd, flags.out) : cwd;
  const siteDir = join(outDir, 'site');
  const accentName = flags.accent;

  // Guards
  if (!existsSync(siteDir)) {
    die('site/ directory not found. Run "npx @mcptoolshop/site-theme init" first.');
  }
  const handbookDir = join(siteDir, 'src', 'content', 'docs', 'handbook');
  if (!dryRun && existsSync(handbookDir)) {
    die('site/src/content/docs/handbook/ already exists. Remove it first to regenerate.');
  }
  const accent = resolveAccent(accentName);
  if (!accent) {
    die(`Unknown accent "${accentName}". Available: ${Object.keys(ACCENT_MAP).join(', ')}`);
  }

  const { packageName, brandName, description, repoUrl, basePath } = readRepoVars(outDir);
  const vars = {
    PACKAGE_NAME: packageName,
    BRAND_NAME: brandName,
    DESCRIPTION: description,
    REPO_URL: repoUrl,
    BASE_PATH: basePath,
  };

  // Build file plan
  const plan = [];

  // 1. content.config.ts (the critical one with docsLoader)
  plan.push({
    dest: 'site/src/content.config.ts',
    target: join(siteDir, 'src', 'content.config.ts'),
    content: `import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
};
`,
  });

  // 2. starlight-custom.css
  plan.push({
    dest: 'site/src/styles/starlight-custom.css',
    target: join(siteDir, 'src', 'styles', 'starlight-custom.css'),
    content: buildStarlightCustomCss(accentName),
  });

  // 2b. Accessible Starlight Search & MarkdownContent overrides
  plan.push({
    dest: 'site/src/components/Search.astro',
    target: join(siteDir, 'src', 'components', 'Search.astro'),
    content: buildStarlightSearchOverride(),
  });
  plan.push({
    dest: 'site/src/components/MarkdownContent.astro',
    target: join(siteDir, 'src', 'components', 'MarkdownContent.astro'),
    content: buildStarlightMarkdownContentOverride(),
  });

  // 3. astro.config.mjs with Starlight integration
  plan.push({
    dest: 'site/astro.config.mjs',
    target: join(siteDir, 'astro.config.mjs'),
    content: applyVars(
      `// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://mcp-tool-shop-org.github.io',
  base: '{{BASE_PATH}}',
  integrations: [
    starlight({
      title: '{{BRAND_NAME}}',
      description: '{{DESCRIPTION}}',
      disable404Route: true,
      components: {
        Search: './src/components/Search.astro',
        MarkdownContent: './src/components/MarkdownContent.astro',
      },
      social: [
        { icon: 'github', label: 'GitHub', href: '{{REPO_URL}}' },
      ],
      sidebar: [
        {
          label: 'Handbook',
          items: [{ autogenerate: { directory: 'handbook' } }],
        },
      ],
      customCss: ['./src/styles/starlight-custom.css'],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
`,
      vars,
    ),
  });

  // 4. Handbook pages
  plan.push({
    dest: 'site/src/content/docs/handbook/index.md',
    target: join(handbookDir, 'index.md'),
    content: applyVars(
      `---
title: {{BRAND_NAME}} Handbook
description: Complete guide to {{BRAND_NAME}}.
sidebar:
  order: 0
---

Welcome to the **{{BRAND_NAME}}** handbook.

## Getting Started

See the [Getting Started](./getting-started/) guide for installation and basic usage.

## Reference

See the [Reference](./reference/) page for API details, configuration options, and advanced usage.
`,
      vars,
    ),
  });

  plan.push({
    dest: 'site/src/content/docs/handbook/getting-started.md',
    target: join(handbookDir, 'getting-started.md'),
    content: applyVars(
      `---
title: Getting Started
description: How to install and use {{BRAND_NAME}}.
sidebar:
  order: 1
---

## Install

\`\`\`bash
npm install {{PACKAGE_NAME}}
\`\`\`

## Quick Start

<!-- Replace with your actual quick start guide -->

\`\`\`js
// Example usage
import { ... } from '{{PACKAGE_NAME}}';
\`\`\`
`,
      vars,
    ),
  });

  plan.push({
    dest: 'site/src/content/docs/handbook/reference.md',
    target: join(handbookDir, 'reference.md'),
    content: applyVars(
      `---
title: Reference
description: API reference and configuration options for {{BRAND_NAME}}.
sidebar:
  order: 2
---

## API

<!-- Document your public API, CLI commands, or configuration options here -->

## Configuration

<!-- Document configuration options here -->
`,
      vars,
    ),
  });

  // --- Dry run ---
  if (dryRun) {
    console.log('');
    console.log(`\x1b[33mDry run\x1b[0m — handbook (accent: ${accentName})`);
    console.log('');
    console.log('Files that would be created/overwritten:');
    for (const f of plan) {
      console.log(`  ${f.dest}`);
    }
    console.log('  site/package.json (patched: @astrojs/starlight added)');
    console.log('  site/src/site-config.ts (patched: handbookUrl + secondaryCta → handbook)');
    console.log('');
    console.log('Variables:');
    for (const [k, v] of Object.entries(vars)) {
      if (v) console.log(`  ${k}: ${v}`);
    }
    console.log('');
    return;
  }

  // --- Execute ---
  info(`Handbook: accent=${accentName}`);
  info(`Package: ${packageName}`);
  info(`Brand: ${brandName}`);
  info('');

  // Write planned files
  for (const f of plan) {
    writeFile(f.target, f.content);
    info(`Created ${f.dest}`);
  }

  // Patch site/package.json — add @astrojs/starlight dep
  const sitePkgPath = join(siteDir, 'package.json');
  if (existsSync(sitePkgPath)) {
    try {
      const sitePkg = JSON.parse(readFileSync(sitePkgPath, 'utf-8'));
      if (!sitePkg.dependencies) sitePkg.dependencies = {};
      if (!sitePkg.dependencies['@astrojs/starlight']) {
        sitePkg.dependencies['@astrojs/starlight'] = '^0.42.0';
        writeFileSync(sitePkgPath, `${JSON.stringify(sitePkg, null, 2)}\n`, 'utf-8');
        info('Patched site/package.json (added @astrojs/starlight)');
      } else {
        info('Skipped site/package.json (@astrojs/starlight already present)');
      }
    } catch {
      info('Warning: could not patch site/package.json');
    }
  }

  // Patch site-config.ts — add handbookUrl and update secondaryCta to handbook link
  const siteConfigPath = join(siteDir, 'src', 'site-config.ts');
  if (existsSync(siteConfigPath)) {
    let configContent = readFileSync(siteConfigPath, 'utf-8');
    let patched = false;

    if (!/\bhandbookUrl\s*:/.test(configContent)) {
      const repoLinePattern = /^(\s*repoUrl:[^\r\n]+)(\r?\n)/m;
      if (repoLinePattern.test(configContent)) {
        configContent = configContent.replace(repoLinePattern, "$1$2  handbookUrl: 'handbook/',$2");
        patched = true;
      }
    }

    const ctaPattern = /secondaryCta:\s*\{[^}]+\}/;
    if (ctaPattern.test(configContent)) {
      configContent = configContent.replace(
        ctaPattern,
        "secondaryCta: { href: 'handbook/', label: 'Read the Handbook' }",
      );
      patched = true;
    }

    if (patched) {
      writeFileSync(siteConfigPath, configContent, 'utf-8');
      info('Patched site/src/site-config.ts (handbookUrl + secondaryCta → handbook)');
    }
  }

  console.log('');
  console.log('\x1b[32mDone!\x1b[0m Handbook scaffold created.');
  console.log('');
  console.log('Next steps:');
  console.log('  cd site && npm install');
  console.log('  Edit the handbook pages in src/content/docs/handbook/');
  console.log('  npm run build');
  console.log('');
}

// --- Dispatch ---

function isDirectExecution() {
  try {
    return Boolean(process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)));
  } catch {
    return false;
  }
}

export async function runCli(argv = process.argv) {
  if (argv[2] === 'front-door') {
    // Delegate the front-door verifier (its own arg surface; astro-free module).
    const { mainAsync } = await import('./front-door/index.mjs');
    await mainAsync(argv.slice(3));
    return;
  }
  const { command, flags } = parseArgs(argv);

  switch (command) {
    case 'init':
      runInit(flags);
      break;
    case 'list-templates':
      runListTemplates(flags);
      break;
    case 'help':
      runHelp();
      break;
    case 'version':
      runVersion();
      break;
    case 'handbook':
      runHandbook(flags);
      break;
    default:
      die(`Unknown command: "${command}". Use "init", "handbook", "front-door", or "list-templates".`);
  }
}

if (isDirectExecution()) {
  await runCli(process.argv);
}
