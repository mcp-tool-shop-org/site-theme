import { describe, expect, it } from 'vitest';
import { makePreBlocksFocusable } from '../lib/accessible-code.mjs';

describe('makePreBlocksFocusable', () => {
  it('adds tabindex="0" to bare and attributed <pre> elements', () => {
    const input = '<p>Install:</p><pre><code>npm i pkg</code></pre><pre class="sh"><code>ls</code></pre>';
    const output = makePreBlocksFocusable(input);
    expect(output).toBe(
      '<p>Install:</p><pre tabindex="0"><code>npm i pkg</code></pre><pre tabindex="0" class="sh"><code>ls</code></pre>',
    );
  });

  it('preserves existing tabindex attributes and handles uppercase tags and quoted > characters', () => {
    const input =
      '<pre tabindex="-1"><code>skip</code></pre><PRE data-cmd="a > b"><code>run</code></PRE><pre data-tabindex="x"><code>ok</code></pre>';
    const output = makePreBlocksFocusable(input);
    expect(output).toBe(
      '<pre tabindex="-1"><code>skip</code></pre><PRE tabindex="0" data-cmd="a > b"><code>run</code></PRE><pre tabindex="0" data-tabindex="x"><code>ok</code></pre>',
    );
  });

  it('returns input unchanged when no <pre> tags exist or input is empty', () => {
    expect(makePreBlocksFocusable('<p>Use <code>&lt;pre&gt;</code> for code</p>')).toBe(
      '<p>Use <code>&lt;pre&gt;</code> for code</p>',
    );
    expect(makePreBlocksFocusable('')).toBe('');
    expect(makePreBlocksFocusable(undefined)).toBe('');
  });
});
