import diff_match_patch from 'diff-match-patch';

const dmp = new diff_match_patch();

export enum DiffOperation {
  DELETE = -1,
  INSERT = 1,
  EQUAL = 0,
}

export type DmpDiff = [DiffOperation, string];

export function computeDiff(text1: string, text2: string): DmpDiff[] {
  return dmp.diff_main(text1, text2);
}

export function computeDiffCleanup(
  text1: string,
  text2: string,
  cleanupSemantic: boolean = true
): DmpDiff[] {
  const diffs = dmp.diff_main(text1, text2);
  if (cleanupSemantic) {
    dmp.diff_cleanupSemantic(diffs);
  } else {
    dmp.diff_cleanupEfficiency(diffs);
  }
  return diffs;
}

export function computeLineHash(lines: string[]): Map<string, number[]> {
  const hashMap = new Map<string, number[]>();
  lines.forEach((line, index) => {
    const hash = simpleHash(line);
    const existing = hashMap.get(hash) || [];
    existing.push(index);
    hashMap.set(hash, existing);
  });
  return hashMap;
}

export function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

export function findCommonLines(
  lines1: string[],
  lines2: string[]
): Array<{ idx1: number; idx2: number; content: string }> {
  const hash1 = computeLineHash(lines1);
  const common: Array<{ idx1: number; idx2: number; content: string }> = [];

  lines2.forEach((line, idx2) => {
    const hash = simpleHash(line);
    const matches = hash1.get(hash);
    if (matches && matches.length > 0) {
      const idx1 = matches.shift()!;
      common.push({ idx1, idx2, content: line });
    }
  });

  return common;
}
