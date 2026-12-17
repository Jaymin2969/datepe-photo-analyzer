import test from 'node:test';
import assert from 'node:assert/strict';
import { server } from '../server.mjs';
test('serves app with no outbound connections and rejects uploads',async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {const base=`http://127.0.0.1:${server.address().port}`;const res=await fetch(base);assert.equal(res.status,200);assert.match(await res.text(),/Photo Studio/);assert.match(res.headers.get('content-security-policy'),/connect-src 'none'/);assert.equal((await fetch(base,{method:'POST',body:'private image'})).status,405);assert.equal((await fetch(base+'/missing')).status,404);assert.equal((await fetch(base+'/scoring.js')).status,200);}
  finally {await new Promise(resolve=>server.close(resolve));}
});
