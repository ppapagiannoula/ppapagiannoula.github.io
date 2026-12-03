const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WebSocket } = require('ws');
const { once } = require('node:events');
const { Pool } = require('pg');
const base = process.env.TEST_API_URL;
const db = process.env.TEST_DATABASE_URL;
const origin = 'http://localhost:4200';
const payload = { author: null, parentId: null, payload: { kind: 'drawing', strokes: [{ d: 'M10.00 20.00 l0.01 0 L12.00 24.00', color: '#2100ef', width: 3 }] } };
async function request(path, method = 'GET', body, token) {
  return fetch(base + path, { method, headers: { Origin: origin, ...(body ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:'Bearer '+token} : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000) });
}
test('isolated API: publish, list, ownership, delete and websocket events', {timeout: 30000}, async () => {
  assert.equal(process.env.TRACES_INTEGRATION, 'isolated');
  assert.equal(new URL(db).pathname, '/traces_test');
  assert.equal(new URL(base).hostname, 'api');
  const pool = new Pool({connectionString:db});
  const ws = new WebSocket(base.replace(/^http/, 'ws') + '/events', {origin});
  try {
    await once(ws,'open');
    const events = [];
    ws.on('message', data => events.push(JSON.parse(data.toString())));
    assert.equal((await request('/health')).status,200);
    assert.equal((await request('/traces','POST',{})).status,400);
    const response = await request('/traces','POST',payload);
    assert.equal(response.status,201);
    const created = await response.json();
    assert.match(created.ownerToken,/^[a-f0-9]{64}$/);
    const otherResponse = await request('/traces','POST',payload);
    assert.equal(otherResponse.status,201);
    const other = await otherResponse.json();
    const list = await (await request('/traces')).json();
    assert.ok(list.some(x=>x.id===created.id));
    assert.ok(list.every(x=>!('ownerToken' in x)&&!('owner_hash' in x)));
    const path = '/traces/'+created.id;
    assert.equal((await request(path,'DELETE')).status,403);
    assert.equal((await request(path,'DELETE',undefined,'0'.repeat(64))).status,403);
    assert.equal((await request(path,'DELETE',undefined,other.ownerToken)).status,403);
    await pool.query('UPDATE traces SET owner_hash=NULL WHERE id=$1',[other.id]);
    assert.equal((await request('/traces/'+other.id,'DELETE',undefined,other.ownerToken)).status,403);
    assert.equal((await request(path,'DELETE',undefined,created.ownerToken)).status,200);
    const remaining = await (await request('/traces')).json();
    assert.ok(!remaining.some(x=>x.id===created.id));
    assert.ok(remaining.some(x=>x.id===other.id));
    for(let i=0;i<50 && !events.some(x=>x.type==='trace.deleted'&&x.id===created.id);i++) await new Promise(r=>setTimeout(r,50));
    assert.ok(events.some(x=>x.type==='trace.created'&&x.id===created.id));
    assert.ok(events.some(x=>x.type==='trace.deleted'&&x.id===created.id));
    assert.ok(events.every(x=>!('ownerToken' in x)));
  } finally { ws.terminate(); await pool.end(); }
});
