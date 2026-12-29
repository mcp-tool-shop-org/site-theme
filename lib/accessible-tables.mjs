/**
 * Build-time HTML transformer for Starlight MarkdownContent that wraps every
 * `<table>` in a keyboard-focusable horizontal scroll container (WCAG 2.2 SC
 * 2.1.1 / 1.4.10) without emitting duplicate `region` landmarks and without
 * requiring `@astrojs/markdown-remark` (100% compatible with Astro 7 Sätteri).
 *
 * - Wraps each unwrapped `<table>...</table>` in:
 *     `<div class="st-table-wrap" tabindex="0" role="group" aria-label="...">`
 * - Derives a descriptive, deduplicated `aria-label` from preceding headings
 *   (combining parent section heading + generic subheading like "Props").
 * - Adds `scope="col"` to `<thead>` `<th>` cells when omitted.
 */

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const HTML_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
};

function decodeHtmlEntities(text) {
  return text.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => HTML_ENTITIES[entity] ?? entity);
}

function extractPlainText(html) {
  let plain = '';
  let inTag = false;
  for (let i = 0; i < html.length; i += 1) {
    const ch = html[i];
    if (ch === '<') {
      inTag = true;
    } else if (ch === '>') {
      inTag = false;
    } else if (!inTag) {
      plain += ch;
    }
  }
  return decodeHtmlEntities(plain).replace(/\s+/g, ' ').trim();
}

function buildTableLabel(stack, tableIndex) {
  if (stack.length === 0) return `Table ${tableIndex}`;
  const current = stack[stack.length - 1];
  const parent = stack.length >= 2 ? stack[stack.length - 2] : null;
  if (parent && parent.depth >= 2 && /^(props|options|parameters|fields|arguments)$/i.test(current.text)) {
    return `${parent.text} ${current.text} table`;
  }
  return `${current.text} table`;
}

function ensureTheadScopes(tableHtml) {
  return tableHtml.replace(/<thead\b[^>]*>[\s\S]*?<\/thead>/gi, (thead) =>
    thead.replace(/<th\b([^>]*)>/gi, (full, attrs) => {
      if (/\bscope\s*=/i.test(attrs)) return full;
      return `<th scope="col"${attrs}>`;
    }),
  );
}

/**
 * Wrap Markdown `<table>` blocks in keyboard-focusable `.st-table-wrap` groups
 * with unique heading-derived `aria-label` attributes and `scope="col"` headers.
 *
 * @param {string} html
 * @returns {string}
 */
export function wrapAccessibleTablesHtml(html) {
  if (typeof html !== 'string' || !/<table\b/i.test(html)) return html ?? '';

  /** @type {Array<{ depth: number, text: string }>} */
  const headingStack = [];
  /** @type {Map<string, number>} */
  const usedLabels = new Map();
  let tableIndex = 0;

  const nextUniqueLabel = () => {
    tableIndex += 1;
    const base = buildTableLabel(headingStack, tableIndex);
    const count = (usedLabels.get(base) ?? 0) + 1;
    usedLabels.set(base, count);
    return count === 1 ? base : `${base} (${count})`;
  };

  // Scan headings and top-level <table>...</table> blocks in exact source order.
  const tokenRe = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>|<table\b[^>]*>|<\/table>/gi;
  let out = '';
  let cursor = 0;
  let tableDepth = 0;
  let tableStart = -1;

  for (let m = tokenRe.exec(html); m !== null; m = tokenRe.exec(html)) {
    const matchText = m[0];
    const start = m.index;
    const end = tokenRe.lastIndex;

    if (m[1]) {
      // Heading element outside a table updates the heading stack.
      if (tableDepth === 0) {
        const depth = Number.parseInt(m[1][1], 10);
        const text = extractPlainText(m[2]);
        if (text) {
          while (headingStack.length > 0 && headingStack[headingStack.length - 1].depth >= depth) {
            headingStack.pop();
          }
          headingStack.push({ depth, text });
        }
      }
      continue;
    }

    if (/^<table\b/i.test(matchText)) {
      if (tableDepth === 0) {
        tableStart = start;
      }
      tableDepth += 1;
      continue;
    }

    // Closing </table>
    if (tableDepth > 0) {
      tableDepth -= 1;
      if (tableDepth === 0 && tableStart >= 0) {
        const prefix = html.slice(cursor, tableStart);
        const rawTable = html.slice(tableStart, end);
        const scopedTable = ensureTheadScopes(rawTable);
        const precedingWindow = html.slice(Math.max(0, tableStart - 200), tableStart);
        const alreadyWrapped = /<div\b[^>]*\bclass="[^"]*\bst-table-wrap\b[^"]*"[^>]*>\s*$/i.test(precedingWindow);

        out += prefix;
        if (alreadyWrapped) {
          out += scopedTable;
        } else {
          const label = escapeAttr(nextUniqueLabel());
          out += `<div class="st-table-wrap" tabindex="0" role="group" aria-label="${label}">${scopedTable}</div>`;
        }
        cursor = end;
        tableStart = -1;
      }
    }
  }

  out += html.slice(cursor);
  return out;
}
