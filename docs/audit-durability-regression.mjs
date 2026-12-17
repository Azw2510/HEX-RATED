// Stage 1 audit regression: reproduces the documented legacy formula, not a replacement rating.
import assert from 'node:assert/strict';
function legacy(known, missed) { return Math.round(99 * (known - missed + 4) / (known + 5)); }
for (const [known, missed, expected] of [[4,0,88],[4,4,44],[10,0,92]]) assert.equal(legacy(known, missed), expected);
// Unknown games are absent from the legacy grade calculation.
assert.equal(legacy(4, 0), 88);
console.log('PASS: legacy durability arithmetic; incomplete coverage remains a release blocker');
