/**
 * A small, deliberately-limited Markdown-to-HTML converter used to render
 * task titles/descriptions in view mode (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 *
 * This is a pure, DOM-free function so it can be unit tested in isolation.
 * It is intentionally *not* a full CommonMark implementation: it supports
 * just the common syntax useful for short task text (headings, bold,
 * italics, inline code, fenced code blocks, links, and simple bullet/numbered
 * lists). All text content is HTML-escaped before any markdown constructs are
 * substituted in, so the output is always safe to assign via `innerHTML`
 * without a separate sanitization pass or external dependency (e.g. no raw
 * HTML, `<script>` tags, or `on*` event handler attributes can appear in the
 * result, and link targets are restricted to `http(s)`/`mailto` schemes).
 */

/** Escapes the five HTML-significant characters so text is safe to inject as HTML. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Allow-listed URL schemes for Markdown links; anything else is rendered as plain text. */
const SAFE_URL_PATTERN = /^(https?:|mailto:)/i;

/**
 * Applies inline-level markdown (bold, italics, inline code, links) to an
 * already-escaped line of text. Order matters: inline code is handled first
 * so that markdown syntax inside a code span is not further transformed.
 */
function renderInline(escapedText: string): string {
  let result = escapedText;

  // Inline code: `code`
  result = result.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Links: [label](url) — only http(s)/mailto URLs are turned into <a>; otherwise left as plain text.
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label: string, url: string) => {
    const trimmedUrl = url.trim();
    if (!SAFE_URL_PATTERN.test(trimmedUrl)) {
      return match;
    }
    return `<a href="${trimmedUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold: **text** or __text__
  result = result.replace(/(\*\*|__)(.+?)\1/g, '<strong>$2</strong>');

  // Italics: *text* or _text_ (after bold, so ** isn't mistaken for *).
  result = result.replace(/(\*|_)(.+?)\1/g, '<em>$2</em>');

  return result;
}

interface Block {
  html: string;
}

/** Renders a fenced code block's raw (unescaped) content lines as an escaped `<pre><code>`. */
function renderCodeBlock(lines: readonly string[]): string {
  return `<pre><code>${escapeHtml(lines.join('\n'))}</code></pre>`;
}

/** Renders a run of consecutive list-item lines (all bulleted or all numbered) as `<ul>`/`<ol>`. */
function renderList(items: readonly string[], ordered: boolean): string {
  const tag = ordered ? 'ol' : 'ul';
  const itemsHtml = items.map((item) => `<li>${renderInline(escapeHtml(item))}</li>`).join('');
  return `<${tag}>${itemsHtml}</${tag}>`;
}

const HEADING_PATTERN = /^(#{1,6})\s+(.*)$/;
const UNORDERED_ITEM_PATTERN = /^[-*+]\s+(.*)$/;
const ORDERED_ITEM_PATTERN = /^\d+[.)]\s+(.*)$/;
const CODE_FENCE_PATTERN = /^```/;

/**
 * Converts a Markdown string to a safe HTML string.
 *
 * Supported syntax: `#`-`######` headings, `**bold**`/`__bold__`,
 * `*italic*`/`_italic_`, `` `inline code` ``, fenced ``` code blocks ```,
 * `[label](url)` links (http/https/mailto only), and `-`/`*`/`+` bulleted or
 * `1.` numbered lists. Paragraphs are separated by blank lines; single
 * line breaks within a paragraph become `<br>`. Anything not recognized as
 * one of the above is rendered as plain (HTML-escaped) text.
 */
export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];

  let index = 0;
  let paragraphLines: string[] = [];

  function flushParagraph(): void {
    if (paragraphLines.length === 0) {
      return;
    }
    const html = paragraphLines.map((line) => renderInline(escapeHtml(line))).join('<br>');
    blocks.push({ html: `<p>${html}</p>` });
    paragraphLines = [];
  }

  while (index < lines.length) {
    const line = lines[index] ?? '';

    if (CODE_FENCE_PATTERN.test(line)) {
      flushParagraph();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !CODE_FENCE_PATTERN.test(lines[index] ?? '')) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      // Skip the closing fence, if present.
      index += 1;
      blocks.push({ html: renderCodeBlock(codeLines) });
      continue;
    }

    const headingMatch = HEADING_PATTERN.exec(line);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1]?.length ?? 1;
      const content = headingMatch[2] ?? '';
      blocks.push({ html: `<h${level}>${renderInline(escapeHtml(content))}</h${level}>` });
      index += 1;
      continue;
    }

    const unorderedMatch = UNORDERED_ITEM_PATTERN.exec(line);
    const orderedMatch = ORDERED_ITEM_PATTERN.exec(line);
    if (unorderedMatch || orderedMatch) {
      flushParagraph();
      const ordered = orderedMatch !== null;
      const itemPattern = ordered ? ORDERED_ITEM_PATTERN : UNORDERED_ITEM_PATTERN;
      const items: string[] = [];
      while (index < lines.length) {
        const match = itemPattern.exec(lines[index] ?? '');
        if (!match) {
          break;
        }
        items.push(match[1] ?? '');
        index += 1;
      }
      blocks.push({ html: renderList(items, ordered) });
      continue;
    }

    if (line.trim().length === 0) {
      flushParagraph();
      index += 1;
      continue;
    }

    paragraphLines.push(line);
    index += 1;
  }
  flushParagraph();

  return blocks.map((block) => block.html).join('');
}
