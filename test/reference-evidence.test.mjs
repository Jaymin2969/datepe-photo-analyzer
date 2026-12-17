import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { scorePhoto } from '../public/scoring.js';
const read = async name => JSON.parse(await readFile(new URL(`../artifacts/real-photo-${name}-evidence.json`,import.meta.url)));
test('browser-exported real-photo evidence replays exactly through current rules',async()=>{
  for(const set of ['quality','edge'])for(const r of (await read(set)).reports){const replay=scorePhoto(r.metrics,r.checks);assert.equal(r.version,'2.0.0');assert.equal(replay.score,r.score);assert.deepEqual(replay.factors,r.factors);assert.equal(replay.verdict,r.verdict);}
});
test('real photo degrades under controlled blur, clipping and downsampling',async()=>{
  const [original,blurred,clipped]=(await read('quality')).reports;
  const [group,blank,low]=(await read('edge')).reports;
  assert.equal(original.metrics.faceCount,1);assert.ok(original.score>blurred.score);assert.ok(original.score>clipped.score);assert.ok(original.score>low.score);
  assert.ok(original.metrics.normalizedDetail>blurred.metrics.normalizedDetail);
  assert.ok(clipped.metrics.highlightClipFraction>original.metrics.highlightClipFraction);
  assert.equal(group.metrics.faceCount,2);assert.equal(group.eligibleForRanking,false);
  assert.equal(blank.metrics.faceCount,0);assert.equal(blank.score,null);assert.equal(blank.review,true);
});
