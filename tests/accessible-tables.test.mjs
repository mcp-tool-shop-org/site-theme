import { describe, expect, it } from 'vitest';
import { wrapAccessibleTablesHtml } from '../lib/accessible-tables.mjs';

describe('wrapAccessibleTablesHtml', () => {
  it('wraps Markdown tables in keyboard-focusable group containers with heading-derived unique labels and col scopes', () => {
    const input = [
      '<h2>Layout</h2>',
      '<h3><a href="#baselayout">BaseLayout</a></h3>',
      '<h4>Props</h4>',
      '<table><thead><tr><th>Prop</th><th>Type</th></tr></thead><tbody><tr><td>title</td><td>string</td></tr></tbody></table>',
      '<h3>Hero</h3>',
      '<h4>Props</h4>',
      '<table><thead><tr><th>Prop</th><th>Type</th></tr></thead><tbody></tbody></table>',
      '<table><thead><tr><th>Extra</th><th>Info</th></tr></thead><tbody></tbody></table>',
    ].join('\n');

    const output = wrapAccessibleTablesHtml(input);
    expect(output).toContain(
      '<div class="st-table-wrap" tabindex="0" role="group" aria-label="BaseLayout Props table">',
    );
    expect(output).toContain('<div class="st-table-wrap" tabindex="0" role="group" aria-label="Hero Props table">');
    expect(output).toContain('<div class="st-table-wrap" tabindex="0" role="group" aria-label="Hero Props table (2)">');
    expect(output).toContain('<th scope="col">Prop</th>');
    expect(output).not.toContain('role="region"');
  });

  it('uses numbered fallback labels when no heading precedes a table', () => {
    const input = '<table><thead><tr><th>A</th></tr></thead></table><table><thead><tr><th>B</th></tr></thead></table>';
    const output = wrapAccessibleTablesHtml(input);
    expect(output).toContain('aria-label="Table 1"');
    expect(output).toContain('aria-label="Table 2"');
  });

  it('does not double-wrap tables already inside .st-table-wrap and preserves explicit scope', () => {
    const input =
      '<div class="st-table-wrap" tabindex="0"><table><thead><tr><th scope="colgroup">Col</th></tr></thead></table></div>';
    const output = wrapAccessibleTablesHtml(input);
    expect(output.match(/st-table-wrap/g)).toHaveLength(1);
    expect(output).toContain('<th scope="colgroup">Col</th>');
  });

  it('returns html untouched when no tables are present', () => {
    expect(wrapAccessibleTablesHtml('<p>Hello world</p>')).toBe('<p>Hello world</p>');
    expect(wrapAccessibleTablesHtml('')).toBe('');
  });
});
