import { describe, expect, it } from 'vitest';

import { renderMarkdown } from '../src/markdown';

describe('renderMarkdown', () => {
  it('renders a plain paragraph', () => {
    expect(renderMarkdown('Hello world')).toBe('<p>Hello world</p>');
  });

  it('renders headings', () => {
    expect(renderMarkdown('# Title')).toBe('<h1>Title</h1>');
    expect(renderMarkdown('### Subheading')).toBe('<h3>Subheading</h3>');
  });

  it('renders bold and italic text', () => {
    expect(renderMarkdown('**bold** and *italic*')).toBe(
      '<p><strong>bold</strong> and <em>italic</em></p>',
    );
    expect(renderMarkdown('__bold__ and _italic_')).toBe(
      '<p><strong>bold</strong> and <em>italic</em></p>',
    );
  });

  it('renders inline code', () => {
    expect(renderMarkdown('Run `npm test` now')).toBe('<p>Run <code>npm test</code> now</p>');
  });

  it('renders fenced code blocks verbatim (escaped)', () => {
    const markdown = ['```', 'const x = 1;', '<b>not bold</b>', '```'].join('\n');
    expect(renderMarkdown(markdown)).toBe(
      '<pre><code>const x = 1;\n&lt;b&gt;not bold&lt;/b&gt;</code></pre>',
    );
  });

  it('renders unordered and ordered lists', () => {
    expect(renderMarkdown(['- one', '- two', '- three'].join('\n'))).toBe(
      '<ul><li>one</li><li>two</li><li>three</li></ul>',
    );
    expect(renderMarkdown(['1. first', '2. second'].join('\n'))).toBe(
      '<ol><li>first</li><li>second</li></ol>',
    );
  });

  it('renders safe http(s)/mailto links', () => {
    expect(renderMarkdown('[Example](https://example.com)')).toBe(
      '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer">Example</a></p>',
    );
    expect(renderMarkdown('[Email](mailto:me@example.com)')).toBe(
      '<p><a href="mailto:me@example.com" target="_blank" rel="noopener noreferrer">Email</a></p>',
    );
  });

  it('does not turn unsafe link schemes into anchors', () => {
    expect(renderMarkdown('[Click](javascript:alert(1))')).toBe(
      '<p>[Click](javascript:alert(1))</p>',
    );
  });

  it('joins multiple lines within a paragraph with <br>', () => {
    expect(renderMarkdown('line one\nline two')).toBe('<p>line one<br>line two</p>');
  });

  it('separates paragraphs on blank lines', () => {
    expect(renderMarkdown('first para\n\nsecond para')).toBe('<p>first para</p><p>second para</p>');
  });

  it('escapes raw HTML so it is not rendered unsafely', () => {
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).toBe(
      '<p>&lt;img src=x onerror=alert(1)&gt;</p>',
    );
    expect(renderMarkdown('<script>alert(1)</script>')).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>',
    );
  });

  it('escapes HTML-significant characters embedded in otherwise-plain text', () => {
    expect(renderMarkdown('A & B < C > D "quoted"')).toBe(
      '<p>A &amp; B &lt; C &gt; D &quot;quoted&quot;</p>',
    );
  });

  it('returns an empty string for empty input', () => {
    expect(renderMarkdown('')).toBe('');
  });
});
