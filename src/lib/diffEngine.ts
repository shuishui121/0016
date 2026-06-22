import type { ScriptVersion, ScriptLine, AlignedRow, DiffSegment, LineDiffMarker, DiffType } from '@/types';
import { computeDiffCleanup, DiffOperation, DmpDiff, simpleHash, computeLineHash } from './diffMatchPatch';

function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export interface DiffResult {
  alignedRows: AlignedRow[];
  diffs: DiffSegment[];
  lineMarkers: Record<string, LineDiffMarker[]>;
  timeMs: number;
  totalChars: number;
}

export interface LCSItem {
  idx1: number;
  idx2: number;
  length: number;
}

function lcsBacktrack(
  dp: number[][],
  lines1: string[],
  lines2: string[],
  startI: number,
  startJ: number
): Array<{ idx1: number | null; idx2: number | null; content: string; op: 'equal' | 'delete' | 'insert' }> {
  const stack: Array<{ i: number; j: number; processed: boolean }> = [{ i: startI, j: startJ, processed: false }];
  const temp: Array<{ idx1: number | null; idx2: number | null; content: string; op: 'equal' | 'delete' | 'insert' }> = [];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const { i, j, processed } = frame;

    if (processed) {
      stack.pop();
      if (!(i === 0 && j === 0)) {
        let op: 'equal' | 'delete' | 'insert';
        let idx1: number | null = null;
        let idx2: number | null = null;
        let content = '';

        if (i === 0) {
          op = 'insert';
          idx2 = j - 1;
          content = lines2[j - 1];
        } else if (j === 0) {
          op = 'delete';
          idx1 = i - 1;
          content = lines1[i - 1];
        } else if (lines1[i - 1] === lines2[j - 1]) {
          op = 'equal';
          idx1 = i - 1;
          idx2 = j - 1;
          content = lines1[i - 1];
        } else if (dp[i][j - 1] > dp[i - 1][j]) {
          op = 'insert';
          idx2 = j - 1;
          content = lines2[j - 1];
        } else {
          op = 'delete';
          idx1 = i - 1;
          content = lines1[i - 1];
        }

        temp.push({ idx1, idx2, content, op });
      }
      continue;
    }

    frame.processed = true;

    if (i === 0 && j === 0) {
      continue;
    }

    if (i === 0) {
      stack.push({ i, j: j - 1, processed: false });
    } else if (j === 0) {
      stack.push({ i: i - 1, j, processed: false });
    } else if (lines1[i - 1] === lines2[j - 1]) {
      stack.push({ i: i - 1, j: j - 1, processed: false });
    } else if (dp[i][j - 1] > dp[i - 1][j]) {
      stack.push({ i, j: j - 1, processed: false });
    } else {
      stack.push({ i: i - 1, j, processed: false });
    }
  }

  return temp;
}

function alignTwoVersions(lines1: ScriptLine[], lines2: ScriptLine[]): Array<{
  idx1: number | null;
  idx2: number | null;
  hasDiff: boolean;
}> {
  const content1 = lines1.map((l) => l.content);
  const content2 = lines2.map((l) => l.content);

  const hash1 = content1.map((c) => simpleHash(c));
  const hash2 = content2.map((c) => simpleHash(c));

  const m = content1.length;
  const n = content2.length;

  if (m === n) {
    let allSame = true;
    for (let i = 0; i < m; i++) {
      if (hash1[i] !== hash2[i] || content1[i] !== content2[i]) {
        allSame = false;
        break;
      }
    }
    if (allSame) {
      return content1.map((_, i) => ({ idx1: i, idx2: i, hasDiff: false }));
    }
  }

  const MAX_SIZE = 1500;
  if (m > MAX_SIZE || n > MAX_SIZE) {
    const result: Array<{ idx1: number | null; idx2: number | null; hasDiff: boolean }> = [];

    const hashToLines1 = new Map<string, number[]>();
    for (let i = 0; i < m; i++) {
      const h = hash1[i];
      if (!hashToLines1.has(h)) {
        hashToLines1.set(h, []);
      }
      hashToLines1.get(h)!.push(i);
    }

    const matches: Array<{ i: number; j: number }> = [];
    const used1 = new Set<number>();
    const used2 = new Set<number>();

    for (let j = 0; j < n; j++) {
      const h = hash2[j];
      const indices1 = hashToLines1.get(h);
      if (indices1) {
        for (const i of indices1) {
          if (!used1.has(i) && !used2.has(j) && content1[i] === content2[j]) {
            matches.push({ i, j });
            used1.add(i);
            used2.add(j);
            break;
          }
        }
      }
    }

    matches.sort((a, b) => a.i - b.i);

    let i = 0, j = 0;
    let matchIdx = 0;

    while (i < m || j < n) {
      if (matchIdx < matches.length) {
        const match = matches[matchIdx];

        while (i < match.i) {
          result.push({ idx1: i, idx2: null, hasDiff: true });
          i++;
        }
        while (j < match.j) {
          result.push({ idx1: null, idx2: j, hasDiff: true });
          j++;
        }

        while (matchIdx < matches.length) {
          const curr = matches[matchIdx];
          if (curr.i === i && curr.j === j) {
            result.push({ idx1: i, idx2: j, hasDiff: false });
            i++;
            j++;
            matchIdx++;
          } else {
            break;
          }
        }
      } else {
        const remaining1 = m - i;
        const remaining2 = n - j;

        if (remaining1 > 0 && remaining2 > 0) {
          const blockSize = 300;
          const blockI = Math.min(i + blockSize, m);
          const blockJ = Math.min(j + blockSize, n);

          const blockContent1 = content1.slice(i, blockI);
          const blockContent2 = content2.slice(j, blockJ);

          const bm = blockContent1.length;
          const bn = blockContent2.length;

          const blockDp: Uint16Array[] = Array(bm + 1).fill(null).map(() => new Uint16Array(bn + 1));

          for (let bi = 1; bi <= bm; bi++) {
            const bh1 = simpleHash(blockContent1[bi - 1]);
            for (let bj = 1; bj <= bn; bj++) {
              if (bh1 === simpleHash(blockContent2[bj - 1]) && blockContent1[bi - 1] === blockContent2[bj - 1]) {
                blockDp[bi][bj] = blockDp[bi - 1][bj - 1] + 1;
              } else {
                blockDp[bi][bj] = Math.max(blockDp[bi - 1][bj], blockDp[bi][bj - 1]);
              }
            }
          }

          const blockAlignment = lcsBacktrack(
            blockDp as unknown as number[][],
            blockContent1,
            blockContent2,
            bm,
            bn
          );

          for (const a of blockAlignment) {
            result.push({
              idx1: a.idx1 !== null ? i + a.idx1 : null,
              idx2: a.idx2 !== null ? j + a.idx2 : null,
              hasDiff: a.op !== 'equal',
            });
          }

          i = blockI;
          j = blockJ;
        } else {
          while (i < m) {
            result.push({ idx1: i, idx2: null, hasDiff: true });
            i++;
          }
          while (j < n) {
            result.push({ idx1: null, idx2: j, hasDiff: true });
            j++;
          }
        }
      }
    }

    return result;
  }

  const dp: Uint16Array[] = Array(m + 1).fill(null).map(() => new Uint16Array(n + 1));

  for (let i = 1; i <= m; i++) {
    const h1 = hash1[i - 1];
    for (let j = 1; j <= n; j++) {
      if (h1 === hash2[j - 1] && content1[i - 1] === content2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const alignment = lcsBacktrack(dp as unknown as number[][], content1, content2, m, n);

  return alignment.map((a) => ({
    idx1: a.idx1,
    idx2: a.idx2,
    hasDiff: a.op !== 'equal',
  }));
}

function alignMultiVersions(versions: ScriptVersion[]): AlignedRow[] {
  if (versions.length === 0) return [];
  if (versions.length === 1) {
    return versions[0].lines.map((line, idx) => ({
      id: generateId(),
      rowIndex: idx,
      versionLines: { [versions[0].id]: line },
      hasDiff: false,
      diffIds: [],
    }));
  }

  let result: AlignedRow[] = [];
  let currentVersions = [versions[0]];

  for (let v = 1; v < versions.length; v++) {
    const nextVersion = versions[v];
    const existingLines = result.length > 0
      ? result.map((row) => row.versionLines[currentVersions[0].id])
      : versions[0].lines;

    const validExistingLines = existingLines.filter((l): l is ScriptLine => l !== null && l !== undefined);
    const alignment = alignTwoVersions(validExistingLines, nextVersion.lines);

    const newRows: AlignedRow[] = [];
    let rowIndex = 0;
    let existingIdx = 0;

    for (const align of alignment) {
      const versionLines: Record<string, ScriptLine | null> = {};

      if (result.length > 0 && align.idx1 !== null) {
        const sourceRow = result[align.idx1];
        for (const vid of currentVersions.map((cv) => cv.id)) {
          versionLines[vid] = sourceRow.versionLines[vid] || null;
        }
      } else if (result.length === 0 && align.idx1 !== null) {
        versionLines[currentVersions[0].id] = versions[0].lines[align.idx1];
      } else {
        for (const vid of currentVersions.map((cv) => cv.id)) {
          versionLines[vid] = null;
        }
      }

      versionLines[nextVersion.id] = align.idx2 !== null ? nextVersion.lines[align.idx2] : null;

      const hasDiff = align.hasDiff || Object.values(versionLines).some((l, i, arr) => {
        if (l === null) return arr.some((l2) => l2 !== null);
        return arr.some((l2) => l2 !== null && l2.content !== l.content);
      });

      newRows.push({
        id: generateId(),
        rowIndex,
        versionLines,
        hasDiff,
        diffIds: [],
      });

      rowIndex++;
      if (align.idx1 !== null) existingIdx++;
    }

    result = newRows;
    currentVersions.push(nextVersion);
  }

  return result;
}

function classifyDiff(
  versionIds: string[],
  versionContents: Array<string | null>
): DiffType {
  const nonNullContents = versionContents.filter((c): c is string => c !== null);
  if (nonNullContents.length === 0) return 'same';

  const uniqueContents = new Set(nonNullContents);
  if (uniqueContents.size === 1 && nonNullContents.length === versionIds.length) {
    return 'same';
  }

  if (nonNullContents.length === 1) {
    return 'unique';
  }

  if (nonNullContents.length < versionIds.length) {
    return 'missing';
  }

  return 'variation';
}

function computeCharDiffsForRow(
  row: AlignedRow,
  versionIds: string[]
): { segments: DiffSegment[]; markers: Record<string, LineDiffMarker> } {
  const segments: DiffSegment[] = [];
  const markers: Record<string, LineDiffMarker> = {};

  for (const vid of versionIds) {
    const line = row.versionLines[vid];
    markers[vid] = {
      lineId: line?.id || generateId(),
      versionId: vid,
      segments: [],
    };
  }

  const versionContents = versionIds.map((vid) => row.versionLines[vid]?.content ?? null);
  const diffType = classifyDiff(versionIds, versionContents);

  if (diffType === 'same') {
    return { segments, markers };
  }

  const nonNullVersions = versionIds.filter((vid) => row.versionLines[vid] !== null);
  const missingVersions = versionIds.filter((vid) => row.versionLines[vid] === null);

  if (diffType === 'unique') {
    for (const vid of nonNullVersions) {
      const line = row.versionLines[vid]!;
      const diffId = generateId();
      segments.push({
        id: diffId,
        type: 'unique',
        content: line.content,
        versionIds: nonNullVersions,
        startLine: line.lineNumber,
        endLine: line.lineNumber,
        startChar: 0,
        endChar: line.content.length,
      });
      markers[vid].segments.push({
        start: 0,
        end: line.content.length,
        type: 'unique',
        diffId,
      });
    }
    return { segments, markers };
  }

  if (diffType === 'missing') {
    const presentVersions = nonNullVersions;

    if (presentVersions.length === 0) {
      return { segments, markers };
    }

    for (const vid of presentVersions) {
      const line = row.versionLines[vid]!;
      const diffId = generateId();
      segments.push({
        id: diffId,
        type: 'missing',
        content: line.content,
        versionIds: presentVersions,
        startLine: line.lineNumber,
        endLine: line.lineNumber,
        startChar: 0,
        endChar: line.content.length,
      });
      markers[vid].segments.push({
        start: 0,
        end: line.content.length,
        type: 'missing',
        diffId,
      });
    }

    return { segments, markers };
  }

  if (nonNullVersions.length <= 1) {
    return { segments, markers };
  }

  const baseVersion = nonNullVersions[0];
  const baseContent = row.versionLines[baseVersion]!.content;

  for (let i = 1; i < nonNullVersions.length; i++) {
    const compareVersion = nonNullVersions[i];
    const compareContent = row.versionLines[compareVersion]!.content;

    if (baseContent === compareContent) continue;

    const charDiffs = computeDiffCleanup(baseContent, compareContent);

    let basePos = 0;
    let comparePos = 0;

    for (const [op, text] of charDiffs) {
      if (op === DiffOperation.EQUAL) {
        basePos += text.length;
        comparePos += text.length;
      } else if (op === DiffOperation.DELETE) {
        const diffId = generateId();
        const baseLine = row.versionLines[baseVersion]!;

        segments.push({
          id: diffId,
          type: 'variation',
          content: text,
          versionIds: [baseVersion],
          startLine: baseLine.lineNumber,
          endLine: baseLine.lineNumber,
          startChar: basePos,
          endChar: basePos + text.length,
        });

        markers[baseVersion].segments.push({
          start: basePos,
          end: basePos + text.length,
          type: 'variation',
          diffId,
        });

        basePos += text.length;
      } else if (op === DiffOperation.INSERT) {
        const diffId = generateId();
        const compareLine = row.versionLines[compareVersion]!;

        segments.push({
          id: diffId,
          type: 'variation',
          content: text,
          versionIds: [compareVersion],
          startLine: compareLine.lineNumber,
          endLine: compareLine.lineNumber,
          startChar: comparePos,
          endChar: comparePos + text.length,
        });

        markers[compareVersion].segments.push({
          start: comparePos,
          end: comparePos + text.length,
          type: 'variation',
          diffId,
        });

        comparePos += text.length;
      }
    }
  }

  return { segments, markers };
}

export function computeMultiVersionDiff(versions: ScriptVersion[]): DiffResult {
  const startTime = performance.now();

  const sortedVersions = [...versions].sort((a, b) => b.lines.length - a.lines.length);
  const versionIds = sortedVersions.map((v) => v.id);

  let totalChars = 0;
  for (const v of sortedVersions) {
    for (const line of v.lines) {
      totalChars += line.content.length;
    }
  }

  const alignedRows = alignMultiVersions(sortedVersions);

  const allDiffs: DiffSegment[] = [];
  const allLineMarkers: Record<string, LineDiffMarker[]> = {};

  for (const vid of versionIds) {
    allLineMarkers[vid] = [];
  }

  for (const row of alignedRows) {
    if (!row.hasDiff) continue;

    const { segments, markers } = computeCharDiffsForRow(row, versionIds);

    for (const seg of segments) {
      allDiffs.push(seg);
      if (!row.diffIds.includes(seg.id)) {
        row.diffIds.push(seg.id);
      }
    }

    for (const vid of versionIds) {
      if (markers[vid] && markers[vid].segments.length > 0) {
        allLineMarkers[vid].push(markers[vid]);
      }
    }
  }

  const endTime = performance.now();

  return {
    alignedRows,
    diffs: allDiffs,
    lineMarkers: allLineMarkers,
    timeMs: endTime - startTime,
    totalChars,
  };
}

export function getDiffById(diffs: DiffSegment[], id: string): DiffSegment | undefined {
  return diffs.find((d) => d.id === id);
}

export function getDiffsForLine(diffs: DiffSegment[], lineNumber: number): DiffSegment[] {
  return diffs.filter((d) => d.startLine <= lineNumber && d.endLine >= lineNumber);
}

export function getVersionContentForDiff(
  versions: ScriptVersion[],
  diff: DiffSegment
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const v of versions) {
    if (diff.versionIds.includes(v.id)) {
      result[v.name] = diff.content;
    } else {
      const line = v.lines.find((l) => l.lineNumber >= diff.startLine && l.lineNumber <= diff.endLine);
      if (line) {
        result[v.name] = line.content.slice(diff.startChar, diff.endChar);
      } else {
        result[v.name] = '';
      }
    }
  }
  return result;
}
