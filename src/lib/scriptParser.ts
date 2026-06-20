import type { ScriptLine, ScriptVersion, LineType, TocNode } from '@/types';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function identifyLineType(content: string, zheName: string | undefined, qupaiName: string | undefined): {
  type: LineType;
  speaker?: string;
  newZheName?: string;
  newQupaiName?: string;
} {
  const trimmed = content.trim();

  if (!trimmed) {
    return { type: 'text' };
  }

  const zheMatch = trimmed.match(/^第[一二三四五六七八九十百千万\d]+[出折]\s*(.+)?$/);
  if (zheMatch) {
    return { type: 'zhe', newZheName: trimmed };
  }

  const qupaiMatch = trimmed.match(/^【([^】]+)】$/);
  if (qupaiMatch) {
    return { type: 'qupai', newQupaiName: qupaiMatch[1] };
  }

  const stageMatch = trimmed.match(/^[（(〔\[]([^）)〕\]]+)[）)〕\]]$/);
  if (stageMatch) {
    return { type: 'stage' };
  }

  const speechMatch = trimmed.match(/^([^：:]+)：(.+)$/);
  if (speechMatch && speechMatch[1].length < 10) {
    return { type: 'speech', speaker: speechMatch[1] };
  }

  return { type: 'text' };
}

export function parseScript(
  text: string,
  name: string,
  source: string = 'imported',
  metadata: Record<string, string> = {}
): ScriptVersion {
  const lines = text.split(/\r?\n/);
  const parsedLines: ScriptLine[] = [];
  let currentZheName: string | undefined;
  let currentQupaiName: string | undefined;
  let lineNumber = 1;

  for (const rawLine of lines) {
    const { type, speaker, newZheName, newQupaiName } = identifyLineType(
      rawLine,
      currentZheName,
      currentQupaiName
    );

    if (newZheName) {
      currentZheName = newZheName;
      currentQupaiName = undefined;
    }
    if (newQupaiName) {
      currentQupaiName = newQupaiName;
    }

    const line: ScriptLine = {
      id: generateId(),
      lineNumber,
      content: rawLine,
      type,
    };

    if (currentZheName || currentQupaiName || speaker) {
      line.metadata = {};
      if (currentZheName) line.metadata.zheName = currentZheName;
      if (currentQupaiName) line.metadata.qupaiName = currentQupaiName;
      if (speaker) line.metadata.speaker = speaker;
    }

    parsedLines.push(line);
    lineNumber++;
  }

  return {
    id: generateId(),
    name,
    source,
    lines: parsedLines,
    metadata,
  };
}

export function generateToc(version: ScriptVersion, diffCounts?: Map<number, number>): TocNode[] {
  const toc: TocNode[] = [];
  let currentZheNode: TocNode | null = null;
  let zheStartLine = 0;
  let qupaiStartLine = 0;

  for (let i = 0; i < version.lines.length; i++) {
    const line = version.lines[i];

    if (line.type === 'zhe') {
      if (currentZheNode) {
        currentZheNode.endLine = i - 1;
        if (currentZheNode.children && currentZheNode.children.length > 0) {
          const lastChild = currentZheNode.children[currentZheNode.children.length - 1];
          lastChild.endLine = i - 1;
          lastChild.diffCount = calculateDiffCount(lastChild.startLine, lastChild.endLine, diffCounts);
        }
        currentZheNode.diffCount = calculateDiffCount(zheStartLine, i - 1, diffCounts);
      }

      zheStartLine = i;
      currentZheNode = {
        id: generateId(),
        name: line.content.trim(),
        type: 'zhe',
        startLine: i,
        endLine: version.lines.length - 1,
        diffCount: 0,
        children: [],
      };
      toc.push(currentZheNode);
      qupaiStartLine = i + 1;
    }

    if (line.type === 'qupai' && currentZheNode && currentZheNode.children) {
      if (currentZheNode.children.length > 0) {
        const prevChild = currentZheNode.children[currentZheNode.children.length - 1];
        prevChild.endLine = i - 1;
        prevChild.diffCount = calculateDiffCount(prevChild.startLine, prevChild.endLine, diffCounts);
      }
      qupaiStartLine = i;

      const qupaiNode: TocNode = {
        id: generateId(),
        name: line.content.trim(),
        type: 'qupai',
        startLine: i,
        endLine: version.lines.length - 1,
        diffCount: 0,
      };
      currentZheNode.children.push(qupaiNode);
    }
  }

  if (currentZheNode) {
    currentZheNode.endLine = version.lines.length - 1;
    if (currentZheNode.children && currentZheNode.children.length > 0) {
      const lastChild = currentZheNode.children[currentZheNode.children.length - 1];
      lastChild.endLine = version.lines.length - 1;
      lastChild.diffCount = calculateDiffCount(lastChild.startLine, lastChild.endLine, diffCounts);
    }
    currentZheNode.diffCount = calculateDiffCount(zheStartLine, version.lines.length - 1, diffCounts);
  }

  return toc;
}

function calculateDiffCount(start: number, end: number, diffCounts?: Map<number, number>): number {
  if (!diffCounts) return 0;
  let count = 0;
  for (let i = start; i <= end; i++) {
    count += diffCounts.get(i) || 0;
  }
  return count;
}

export function findLineByNumber(version: ScriptVersion, lineNumber: number): ScriptLine | undefined {
  return version.lines.find((l) => l.lineNumber === lineNumber);
}

export function getLineContent(lines: ScriptLine[]): string[] {
  return lines.map((l) => l.content);
}
