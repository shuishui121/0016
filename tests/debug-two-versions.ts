import { sampleVersions } from '../src/lib/sampleScripts';
import { parseScript } from '../src/lib/scriptParser';
import { computeMultiVersionDiff } from '../src/lib/diffEngine';

const parsedVersions = sampleVersions.map((sv) =>
  parseScript(sv.text, sv.name, sv.source, sv.metadata)
);

console.log('Total versions:', parsedVersions.length);
for (const v of parsedVersions) {
  console.log(`  - ${v.name}: ${v.lines.length} lines, ${v.lines.reduce((s,l) => s + l.content.length, 0)} chars`);
}

console.log('\n=== Testing 2 versions (first two) ===');
const twoVersions = parsedVersions.slice(0, 2);
const result2 = computeMultiVersionDiff(twoVersions);
console.log(`Time: ${result2.timeMs.toFixed(2)}ms`);
console.log(`Total chars: ${result2.totalChars}`);
console.log(`Aligned rows: ${result2.alignedRows.length}`);
console.log(`Total diffs: ${result2.diffs.length}`);
console.log(`Has diff rows: ${result2.alignedRows.filter(r => r.hasDiff).length}`);

console.log('\nDiff types breakdown:');
const typeCount2: Record<string, number> = {};
for (const d of result2.diffs) {
  typeCount2[d.type] = (typeCount2[d.type] || 0) + 1;
}
console.log('  ', typeCount2);

console.log('\n=== Testing 3 versions (first three) ===');
const threeVersions = parsedVersions.slice(0, 3);
const result3 = computeMultiVersionDiff(threeVersions);
console.log(`Time: ${result3.timeMs.toFixed(2)}ms`);
console.log(`Total chars: ${result3.totalChars}`);
console.log(`Aligned rows: ${result3.alignedRows.length}`);
console.log(`Total diffs: ${result3.diffs.length}`);
console.log(`Has diff rows: ${result3.alignedRows.filter(r => r.hasDiff).length}`);

console.log('\nDiff types breakdown:');
const typeCount3: Record<string, number> = {};
for (const d of result3.diffs) {
  typeCount3[d.type] = (typeCount3[d.type] || 0) + 1;
}
console.log('  ', typeCount3);

console.log('\n=== Testing 4 versions (all) ===');
const result4 = computeMultiVersionDiff(parsedVersions);
console.log(`Time: ${result4.timeMs.toFixed(2)}ms`);
console.log(`Total chars: ${result4.totalChars}`);
console.log(`Aligned rows: ${result4.alignedRows.length}`);
console.log(`Total diffs: ${result4.diffs.length}`);
console.log(`Has diff rows: ${result4.alignedRows.filter(r => r.hasDiff).length}`);

console.log('\nDiff types breakdown:');
const typeCount4: Record<string, number> = {};
for (const d of result4.diffs) {
  typeCount4[d.type] = (typeCount4[d.type] || 0) + 1;
}
console.log('  ', typeCount4);

console.log('\n=== Line markers for version 0 (first 3 diff rows) ===');
const vid0 = twoVersions[0].id;
const markers0 = result2.lineMarkers[vid0];
console.log(`Total line markers for version 0: ${markers0.length}`);
for (let i = 0; i < Math.min(3, markers0.length); i++) {
  const m = markers0[i];
  console.log(`  Marker ${i}: lineId=${m.lineId.substring(0, 8)}... segments=${JSON.stringify(m.segments)}`);
}
