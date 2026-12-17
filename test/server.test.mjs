import test from 'node:test';
import assert from 'node:assert/strict';
import { server } from '../server.mjs';
test('serves app with same-origin model assets and rejects uploads',async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {const base=`http://127.0.0.1:${server.address().port}`;const res=await fetch(base);assert.equal(res.status,200);assert.match(await res.text(),/Photo Studio/);assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);assert.match(res.headers.get('content-security-policy'),/wasm-unsafe-eval/);assert.equal((await fetch(base,{method:'POST',body:'private image'})).status,405);assert.equal((await fetch(base+'/missing')).status,404);assert.equal((await fetch(base+'/scoring.js')).status,200);assert.equal((await fetch(base+'/vendor/mediapipe/vision_bundle.mjs')).headers.get('content-type'),'text/javascript');assert.equal((await fetch(base+'/vendor/mediapipe/wasm/vision_wasm_internal.wasm',{method:'HEAD'})).headers.get('content-type'),'application/wasm');}
  finally {await new Promise(resolve=>server.close(resolve));}
});
