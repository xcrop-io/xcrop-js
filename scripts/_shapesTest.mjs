// Response shapes copied from the live API (29/11/2026), run against dist/ with a stubbed fetch.
// 1.2.0 paginators read meta.has_next / meta.cursor, which the API never sends (it sends
// has_next_page / next_cursor), so every paginate() stopped after page one. And `found` on
// interaction checks was typed but never set. Run: npm run build && node scripts/_shapesTest.mjs
import assert from 'node:assert/strict';
import { XCrop } from '../dist/esm/index.js';

let calls = [];
function stub(responses) {
  calls = [];
  let i = 0;
  globalThis.fetch = async (url) => {
    calls.push(new URL(String(url)));
    const body = responses[Math.min(i++, responses.length - 1)];
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}
const client = new XCrop({ apiKey: 'xc_test', maxRetries: 0 });
let failed = 0;
async function test(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); }
}

const pages = [
  { data: [{ id: '1' }, { id: '2' }], meta: { total: 2, has_next_page: true, next_cursor: 'c2' } },
  { data: [{ id: '3' }], meta: { total: 1, has_next_page: true, next_cursor: 'c3' } },
  { data: [{ id: '4' }], meta: { total: 1, has_next_page: false, next_cursor: null } },
];

await test('user paginator follows next_cursor / has_next_page', async () => {
  stub(pages);
  const ids = [];
  for await (const u of client.paginate.userFollowers('x', { count: 2 })) ids.push(u.id);
  assert.deepEqual(ids, ['1', '2', '3', '4']);
  assert.deepEqual(calls.map((u) => u.searchParams.get('cursor')), [null, 'c2', 'c3']);
});

await test('tweet paginator follows next_cursor', async () => {
  stub(pages);
  let n = 0;
  for await (const _ of client.paginate.tweetQuotes('123', { count: 2 })) n++;
  assert.equal(n, 4);
});

await test('list paginator follows next_cursor', async () => {
  stub(pages);
  let n = 0;
  for await (const _ of client.paginate.listMembers('9', { count: 2 })) n++;
  assert.equal(n, 4);
});

await test('legacy has_next / cursor still read', async () => {
  stub([{ data: [{ id: '1' }], meta: { has_next: true, cursor: 'old' } }, { data: [{ id: '2' }], meta: {} }]);
  let n = 0;
  for await (const _ of client.paginate.userFollowers('x', {})) n++;
  assert.equal(n, 2);
});

await test('checkRetweet sets found from retweeted', async () => {
  stub([{ data: { retweeted: true, verified: true, scanned: { reposts: 20 } }, meta: {} }]);
  const { data } = await client.tweets.checkRetweet('123', 'jack');
  assert.equal(data.found, true);
});

await test('checkReply passes min_tags, found without verified', async () => {
  stub([{ data: { replied: true, verified: false, tags_required: 2, tags_found: 1 }, meta: {} }]);
  const { data } = await client.tweets.checkReply('123', 'jack', { min_tags: 2 });
  assert.equal(calls[0].searchParams.get('min_tags'), '2');
  assert.equal(data.found, true);
  assert.equal(data.verified, false);
});

await test('checkQuote false', async () => {
  stub([{ data: { quoted: false, verified: false }, meta: {} }]);
  const { data } = await client.tweets.checkQuote('123', 'jack');
  assert.equal(data.found, false);
});

console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
