import type { Revision, EditSession, ExportFormat } from '@/types';

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function escapeMarkdown(text: string): string {
  return text.replace(/([*_`~])/g, '\\$1');
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function buildExportContent(
  content: string,
  revisions: Revision[],
  format: ExportFormat
): string {
  const sortedRevisions = [...revisions].sort((a, b) => a.startPos - b.startPos);

  if (sortedRevisions.length === 0) {
    return format === 'html' ? escapeHtml(content) : content;
  }

  let result = '';
  let cursor = 0;

  for (const rev of sortedRevisions) {
    if (rev.startPos > cursor) {
      const plainText = content.slice(cursor, rev.startPos);
      result += format === 'html' ? escapeHtml(plainText) : plainText;
    }

    if (format === 'html') {
      if (rev.type === 'insert') {
        result += `<ins class="revision-insert" data-author="${escapeHtml(rev.author)}" data-timestamp="${rev.timestamp}">${escapeHtml(rev.newText)}</ins>`;
      } else if (rev.type === 'delete') {
        result += `<del class="revision-delete" data-author="${escapeHtml(rev.author)}" data-timestamp="${rev.timestamp}">${escapeHtml(rev.oldText)}</del>`;
      } else if (rev.type === 'replace') {
        result += `<del class="revision-delete" data-author="${escapeHtml(rev.author)}" data-timestamp="${rev.timestamp}">${escapeHtml(rev.oldText)}</del>`;
        result += `<ins class="revision-insert" data-author="${escapeHtml(rev.author)}" data-timestamp="${rev.timestamp}">${escapeHtml(rev.newText)}</ins>`;
      }
    } else {
      if (rev.type === 'insert') {
        result += `+++${rev.newText}+++`;
      } else if (rev.type === 'delete') {
        result += `---${rev.oldText}---`;
      } else if (rev.type === 'replace') {
        result += `---${rev.oldText}---`;
        result += `+++${rev.newText}+++`;
      }
    }

    cursor = rev.endPos;
  }

  if (cursor < content.length) {
    const plainText = content.slice(cursor);
    result += format === 'html' ? escapeHtml(plainText) : plainText;
  }

  return result;
}

export function exportToHtml(
  editSession: EditSession,
  versionName: string
): string {
  const bodyContent = buildExportContent(editSession.content, editSession.revisions, 'html');
  const lines = bodyContent.split('\n').map((line) => `<div>${line || '&nbsp;'}</div>`).join('');

  const revisionList = editSession.revisions
    .map(
      (rev) => `
    <li class="revision-item">
      <span class="revision-type ${rev.type}">
        ${rev.type === 'insert' ? '新增' : rev.type === 'delete' ? '删除' : '替换'}
      </span>
      <span class="revision-author">${escapeHtml(rev.author)}</span>
      <span class="revision-time">${formatDate(rev.timestamp)}</span>
      ${rev.type !== 'delete' ? `<span class="revision-new">${escapeHtml(rev.newText.slice(0, 50))}${rev.newText.length > 50 ? '...' : ''}</span>` : ''}
    </li>
  `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(versionName)} - 修订版</title>
  <style>
    body {
      font-family: "SimSun", "STSong", "宋体", serif;
      line-height: 1.8;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
      color: #333;
      background-color: #faf6e8;
    }
    h1 {
      text-align: center;
      color: #333;
      border-bottom: 2px solid #e0d8c0;
      padding-bottom: 10px;
    }
    .meta {
      text-align: center;
      color: #666;
      font-size: 0.9em;
      margin-bottom: 30px;
    }
    .content {
      white-space: pre-wrap;
      font-size: 16px;
      line-height: 2;
    }
    ins {
      text-decoration: underline;
      text-decoration-color: #22c55e;
      text-decoration-thickness: 2px;
      background-color: rgba(34, 197, 94, 0.1);
      color: #15803d;
    }
    del {
      text-decoration: line-through;
      text-decoration-color: #ef4444;
      text-decoration-thickness: 2px;
      background-color: rgba(239, 68, 68, 0.1);
      color: #b91c1c;
    }
    .revisions-list {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 2px solid #e0d8c0;
    }
    .revisions-list h2 {
      font-size: 1.2em;
      color: #333;
    }
    .revisions-list ul {
      list-style: none;
      padding: 0;
    }
    .revision-item {
      padding: 8px 12px;
      margin: 4px 0;
      background-color: rgba(255, 255, 255, 0.5);
      border-radius: 4px;
      font-size: 0.9em;
      display: flex;
      gap: 12px;
      align-items: center;
    }
    .revision-type {
      padding: 2px 8px;
      border-radius: 3px;
      font-size: 0.8em;
      font-weight: bold;
    }
    .revision-type.insert {
      background-color: #dcfce7;
      color: #166534;
    }
    .revision-type.delete {
      background-color: #fee2e2;
      color: #991b1b;
    }
    .revision-type.replace {
      background-color: #fef3c7;
      color: #92400e;
    }
    .revision-author {
      color: #333;
    }
    .revision-time {
      color: #666;
      font-size: 0.85em;
    }
    .revision-new {
      color: #166534;
      font-style: italic;
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(versionName)}</h1>
  <div class="meta">
    <p>修订人：${escapeHtml(editSession.author)}</p>
    <p>修订时间：${formatDate(editSession.lastModified)}</p>
    <p>修订数量：${editSession.revisions.length} 处</p>
  </div>
  <div class="content">${lines}</div>
  <div class="revisions-list">
    <h2>修订清单</h2>
    <ul>${revisionList}</ul>
  </div>
</body>
</html>`;
}

export function exportToMarkdown(
  editSession: EditSession,
  versionName: string
): string {
  const bodyContent = buildExportContent(editSession.content, editSession.revisions, 'markdown');

  const revisionList = editSession.revisions
    .map((rev, idx) => {
      const typeText = rev.type === 'insert' ? '新增' : rev.type === 'delete' ? '删除' : '替换';
      return `${idx + 1}. **${typeText}** - ${rev.author} - ${formatDate(rev.timestamp)}
   ${rev.type !== 'delete' ? `新内容：${rev.newText}` : ''}
   ${rev.type !== 'insert' ? `原内容：${rev.oldText}` : ''}`;
    })
    .join('\n\n');

  return `# ${versionName}（修订版）

## 修订信息

- **修订人**：${editSession.author}
- **修订时间**：${formatDate(editSession.lastModified)}
- **修订数量**：${editSession.revisions.length} 处

---

## 正文

${bodyContent}

---

## 修订清单

${revisionList}
`;
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportScript(
  editSession: EditSession,
  versionName: string,
  format: ExportFormat
): void {
  if (format === 'html') {
    const html = exportToHtml(editSession, versionName);
    downloadFile(html, `${versionName}-修订版.html`, 'text/html;charset=utf-8');
  } else {
    const markdown = exportToMarkdown(editSession, versionName);
    downloadFile(markdown, `${versionName}-修订版.md`, 'text/markdown;charset=utf-8');
  }
}
