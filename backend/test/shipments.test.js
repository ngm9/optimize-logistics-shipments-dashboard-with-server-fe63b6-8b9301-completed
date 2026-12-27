const { test } = require('node:test');
const assert = require('node:assert/strict');

// Integration checks against the running stack; no database writes.
const base = process.env.API_URL || 'http://localhost:5000';
async function get(query = '') {
  const response = await fetch(`${base}/api/v1/shipments${query}`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('server-timing'), null);
  return response.json();
}

test('default page is bounded at 1000 and preserves the listing envelope', async () => {
  const data = await get();
  assert.deepEqual(Object.keys(data).sort(), ['items', 'limit', 'page', 'total']);
  assert.equal(data.page, 1);
  assert.equal(data.limit, 1000);
  assert.equal(data.items.length, Math.min(1000, data.total));
  assert.ok(data.total > 0, 'run with seeded sample data');
  assert.deepEqual(Object.keys(data.items[0]).sort(),
    ['_id', 'priority', 'status', 'trackingNumber', 'updatedAt', 'weightKg']);
});

test('pages are stable, ordered, disjoint, and use the requested size', async () => {
  const first = await get('?page=1&limit=25');
  const second = await get('?page=2&limit=25');
  const repeat = await get('?page=1&limit=25');
  assert.deepEqual(first, repeat);
  assert.equal(second.total, first.total);
  assert.equal(second.page, 2);
  assert.equal(second.limit, 25);
  const rows = [...first.items, ...second.items];
  assert.equal(new Set(rows.map((row) => row._id)).size, rows.length);
  assert.deepEqual(rows, [...rows].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt) || b._id.localeCompare(a._id)));
});

test('each status filters rows and totals, including empty status for all', async () => {
  const all = await get('?limit=25&status=');
  let total = 0;
  for (const status of ['pending', 'in_transit', 'delivered', 'cancelled']) {
    const result = await get(`?limit=25&status=${status}`);
    assert.ok(result.items.every((row) => row.status === status));
    assert.equal(result.items.length, Math.min(25, result.total));
    total += result.total;
  }
  assert.equal(total, all.total);
});

test('out-of-range pages keep the total and return no rows', async () => {
  const first = await get('?limit=1000');
  const page = Math.ceil(first.total / 1000) + 1;
  const result = await get(`?limit=1000&page=${page}`);
  assert.equal(result.total, first.total);
  assert.equal(result.page, page);
  assert.deepEqual(result.items, []);
});

test('malformed pagination and filters return JSON 400 errors', async () => {
  for (const query of [
    'page=0', 'page=-1', 'page=1.5', 'page=1abc', 'page=', 'page=1e2',
    'page=9007199254740992', 'page=9007199254740991&limit=1000',
    'limit=0', 'limit=-1', 'limit=1.5', 'limit=1001', 'limit=foo', 'limit=',
    'page=1&page=2', 'limit=25&limit=50', 'status=pending&status=delivered',
    'page[x]=1', 'limit[]=25', 'status[$ne]=pending', 'status=unknown'
  ]) {
    const response = await fetch(`${base}/api/v1/shipments?${query}`);
    assert.equal(response.status, 400, query);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.equal(typeof (await response.json()).error, 'string');
  }
});

test('invalid JSON and unknown endpoints use JSON errors', async () => {
  const invalid = await fetch(`${base}/api/v1/shipments`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  });
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'Invalid JSON body' });
  const missing = await fetch(`${base}/api/v1/does-not-exist`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Not Found' });
});
