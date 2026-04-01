/**
 * Lightweight Markdown-to-HTML renderer for chat messages.
 *
 * Supports:
 *   - Headings (h1–h6)
 *   - Bold, italic, strikethrough, inline code
 *   - Fenced code blocks (``` with optional language label)
 *   - Ordered and unordered lists (including nested)
 *   - Horizontal rules
 *   - Blockquotes
 *   - Links and images
 *   - Line breaks / paragraphs
 *   - Tables (GFM-style)
 *
 * The output is sanitised enough for chat (no raw script tags).
 */

// ── helpers ──────────────────────────────────────────────────────────────────

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function processInline(text) {
  let result = escapeHtml(text);

  // Images  ![alt](url)
  result = result.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:6px;" />');

  // Links  [text](url)
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Bold + Italic  ***text*** or ___text___
  result = result.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  result = result.replace(/___(.+?)___/g, "<strong><em>$1</em></strong>");

  // Bold  **text** or __text__
  result = result.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/__(.+?)__/g, "<strong>$1</strong>");

  // Italic  *text* or _text_
  result = result.replace(/\*(.+?)\*/g, "<em>$1</em>");
  result = result.replace(/(?<!\w)_(.+?)_(?!\w)/g, "<em>$1</em>");

  // Strikethrough  ~~text~~
  result = result.replace(/~~(.+?)~~/g, "<del>$1</del>");

  // Inline code  `code`
  result = result.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');

  return result;
}

// ── table parser ─────────────────────────────────────────────────────────────

function parseTable(lines) {
  if (lines.length < 2) return null;

  const parseCells = (line) =>
    line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());

  const headerCells = parseCells(lines[0]);

  // Verify separator row
  const separatorCells = parseCells(lines[1]);
  const isSeparator = separatorCells.every((c) => /^:?-+:?$/.test(c));
  if (!isSeparator) return null;

  // Determine alignment
  const alignments = separatorCells.map((c) => {
    if (c.startsWith(":") && c.endsWith(":")) return "center";
    if (c.endsWith(":")) return "right";
    return "left";
  });

  const bodyRows = lines.slice(2).map(parseCells);

  let html = '<div class="md-table-wrap"><table class="md-table"><thead><tr>';
  headerCells.forEach((cell, i) => {
    html += `<th style="text-align:${alignments[i] || "left"}">${processInline(cell)}</th>`;
  });
  html += "</tr></thead><tbody>";
  bodyRows.forEach((row) => {
    html += "<tr>";
    row.forEach((cell, i) => {
      html += `<td style="text-align:${alignments[i] || "left"}">${processInline(cell)}</td>`;
    });
    html += "</tr>";
  });
  html += "</tbody></table></div>";
  return html;
}

// ── main renderer ────────────────────────────────────────────────────────────

export function renderMarkdown(source) {
  if (!source) return "";

  const lines = source.split("\n");
  const output = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // ── Fenced code blocks ───────────────────────────────────────────────
    const fenceMatch = line.match(/^```(\w*)/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      const langLabel = lang
        ? `<div class="md-code-lang">${escapeHtml(lang)}</div>`
        : "";
      output.push(
        `<div class="md-code-block">${langLabel}<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre></div>`
      );
      continue;
    }

    // ── Horizontal rule ──────────────────────────────────────────────────
    if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line)) {
      output.push('<hr class="md-hr" />');
      i++;
      continue;
    }

    // ── Tables (GFM) ────────────────────────────────────────────────────
    if (/^\|.+\|/.test(line)) {
      const tableLines = [];
      while (i < lines.length && /^\|.+\|/.test(lines[i])) {
        tableLines.push(lines[i]);
        i++;
      }
      const tableHtml = parseTable(tableLines);
      if (tableHtml) {
        output.push(tableHtml);
      } else {
        // Not a valid table, render as paragraphs
        tableLines.forEach((tl) => output.push(`<p>${processInline(tl)}</p>`));
      }
      continue;
    }

    // ── Headings ─────────────────────────────────────────────────────────
    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      output.push(
        `<h${level} class="md-heading md-h${level}">${processInline(headingMatch[2])}</h${level}>`
      );
      i++;
      continue;
    }

    // ── Blockquotes ─────────────────────────────────────────────────────
    if (/^>\s?/.test(line)) {
      const bqLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        bqLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      output.push(
        `<blockquote class="md-blockquote">${renderMarkdown(bqLines.join("\n"))}</blockquote>`
      );
      continue;
    }

    // ── Unordered lists ─────────────────────────────────────────────────
    if (/^(\s*)([-*+])\s+/.test(line)) {
      const listItems = [];
      while (i < lines.length && /^(\s*)([-*+])\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)([-*+])\s+(.*)/);
        listItems.push({
          indent: match[1].length,
          content: match[3],
        });
        i++;
      }
      output.push(buildList(listItems, "ul"));
      continue;
    }

    // ── Ordered lists ────────────────────────────────────────────────────
    if (/^(\s*)\d+\.\s+/.test(line)) {
      const listItems = [];
      while (i < lines.length && /^(\s*)\d+\.\s+/.test(lines[i])) {
        const match = lines[i].match(/^(\s*)\d+\.\s+(.*)/);
        listItems.push({
          indent: match[1].length,
          content: match[2],
        });
        i++;
      }
      output.push(buildList(listItems, "ol"));
      continue;
    }

    // ── Empty lines ──────────────────────────────────────────────────────
    if (line.trim() === "") {
      i++;
      continue;
    }

    // ── Paragraph (default) ──────────────────────────────────────────────
    output.push(`<p>${processInline(line)}</p>`);
    i++;
  }

  return output.join("\n");
}

// ── list builder (supports nesting) ──────────────────────────────────────────

function buildList(items, tag) {
  let html = `<${tag} class="md-list">`;
  let idx = 0;
  while (idx < items.length) {
    const item = items[idx];
    html += `<li>${processInline(item.content)}`;
    // collect children with greater indentation
    const children = [];
    while (
      idx + 1 < items.length &&
      items[idx + 1].indent > item.indent
    ) {
      idx++;
      children.push(items[idx]);
    }
    if (children.length) {
      html += buildList(children, tag);
    }
    html += "</li>";
    idx++;
  }
  html += `</${tag}>`;
  return html;
}
