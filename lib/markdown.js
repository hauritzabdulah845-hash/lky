/**
 * 轻量级安全 Markdown 转 HTML 渲染器（支持标题、粗体、斜体、无序/有序列表、引用、表格、分隔线）
 */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inlineFormat(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // 图片：仅 https 或站内路径，懒加载；全局 img 规则保比例自适应
  s = s.replace(/!\[([^\]]*)\]\((https:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<img class="md-img" src="$2" alt="$1" loading="lazy" />');
  // 外链新窗口打开；站内相对链接（/insights/... 内链）同窗口跳转
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  s = s.replace(/\[([^\]]+)\]\((\/[^\s)]*)\)/g, '<a href="$2">$1</a>');
  return s;
}

function slugifyHeading(text) {
  const base = String(text || '').replace(/[*_`]/g, '').trim().toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return base || 'section';
}
// 与 renderMarkdown 共用同一套锚点算法（重复标题加序号），供文章页目录使用
function extractToc(md) {
  const seen = new Map(); const toc = [];
  for (const raw of String(md || '').replace(/\r\n/g, '\n').split('\n')) {
    const m = raw.trim().match(/^(#{1,4})\s+(.+)$/);
    if (!m) continue;
    const level = Math.min(m[1].length + 1, 4);
    const text = m[2].replace(/[*_`]/g, '').trim();
    let id = slugifyHeading(text);
    const n = seen.get(id) || 0; seen.set(id, n + 1);
    if (n) id = `${id}-${n + 1}`;
    toc.push({ level, text, id });
  }
  return toc;
}

function renderMarkdown(md) {
  const seenHeadings = new Map();
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  let html = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      html += '<hr class="md-hr" />\n';
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length + 1, 4);
      let hid = slugifyHeading(headingMatch[2]);
      const hn = seenHeadings.get(hid) || 0; seenHeadings.set(hid, hn + 1);
      if (hn) hid = `${hid}-${hn + 1}`;
      html += `<h${level} class="md-h${level}" id="${hid}">${inlineFormat(headingMatch[2])}</h${level}>\n`;
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      html += `<blockquote class="md-quote">${quoteLines.map(inlineFormat).join('<br />')}</blockquote>\n`;
      continue;
    }

    // Markdown Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1].trim())) {
      const parseRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const headers = parseRow(lines[i]);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html += '<div class="md-table-wrap"><table class="md-table"><thead><tr>' +
        headers.map(h => `<th>${inlineFormat(h)}</th>`).join('') +
        '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + headers.map((_, idx) => `<td>${inlineFormat(r[idx] || '')}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>\n';
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      html += '<ul class="md-ul">\n';
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        html += `<li>${inlineFormat(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>\n`;
        i++;
      }
      html += '</ul>\n';
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      html += '<ol class="md-ol">\n';
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        html += `<li>${inlineFormat(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>\n`;
        i++;
      }
      html += '</ol>\n';
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|[-*+]\s+|\d+\.\s+|>|-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    html += `<p class="md-p">${inlineFormat(paraLines.join(' '))}</p>\n`;
  }

  return html;
}

module.exports = { escapeHtml, renderMarkdown, extractToc, slugifyHeading };
