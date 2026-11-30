const test = require('node:test');
const assert = require('node:assert/strict');
const { loader, response } = require('./helpers');
const { chunks, retrieve, validateAnswer } = require('../services/rag/retrieve');
const { parse, kindOf } = require('../services/rag/extract');

test('RAG retrieval finds Vietnamese text, preserves pages, includes multiple documents and rejects unrelated queries', () => {
  const rows = [
    ...chunks({ id: 1, title: 'Algorithms' }, [{ page: 7, text: 'Tìm kiếm nhị phân cần mảng được sắp xếp.' }]),
    ...chunks({ id: 2, title: 'Algorithms II' }, [{ page: null, text: 'Độ phức tạp tìm kiếm nhị phân là logarit.' }]),
  ];
  const found = retrieve(rows, 'tim kiem nhi phan');
  assert.equal(found.length, 2);
  assert.equal(found.find(row => row.documentId === 1).page, 7);
  assert.equal(retrieve(rows, 'photosynthesis biology').length, 0);
  assert.equal(validateAnswer('Mảng sắp xếp [1], logarit [2].', found).length, 2);
  assert.throws(() => validateAnswer('No sources', found), /INVALID_CITATIONS/);
  assert.throws(() => validateAnswer('Invented [999]', found), /INVALID_CITATIONS/);
});
test('RAG worker extracts actual UTF-8 and rejects cancelled work and unsupported formats', async () => {
  const result = await parse(Buffer.from('Tài liệu tiếng Việt'), 'txt');
  assert.equal(result[0].text, 'Tài liệu tiếng Việt');
  assert.equal(result[0].page, null);
  const controller = new AbortController(); controller.abort();
  assert.throws(() => parse(Buffer.from('x'), 'txt', controller.signal));
  assert.throws(() => kindOf({ file_type: 'powerpoint', file_url: '/uploads/a.pptx' }), /UNSUPPORTED/);
  await assert.rejects(parse(Buffer.from('x'.repeat(200001)), 'txt'), /TOO_LARGE/);
});
function fixture({ missing = false, changedAt = 0, reply = 'Nhị phân cần sắp xếp [1].', unreadable = false } = {}) {
  let reads = 0, calls = 0, extracts = 0;
  const db = {
    collection: { findFirst: async () => missing ? null : { id: 1 } },
    collectionItem: { findMany: async () => {
      reads++;
      return [{ document: { id: 1, title: 'Giải thuật', content_version: changedAt && reads >= changedAt ? 2 : 1, file_url: 'private-source' } }];
    } },
  };
  const ask = loader({ 'db.js': db,
    'services/rag/extract.js': { extract: async () => { extracts++; if (unreadable) throw new Error('NO_TEXT'); return [{ page: 3, text: 'Nhị phân cần sắp xếp.' }]; } },
    'services/gemini.service.js': { complete: async () => { calls++; return { reply }; } },
  })('controllers/collectionChatController.js').ask;
  return { async run(body = { message: 'nhị phân', documentIds: [1] }) { const res = response(); await ask({ params: { id: '1' }, user: { userId: 1, role: 'USER' }, body }, res); return res; },
    counts: () => ({ calls, extracts }) };
}
test('collection answer cites real excerpts without storage URLs and has no-store', async () => {
  const f = fixture(), res = await f.run();
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.equal(res.data.sources[0].page, 3);
  assert.equal(res.data.sources[0].excerpt, 'Nhị phân cần sắp xếp.');
  assert.equal(res.data.sources[0].url, '/documents/1');
  assert.ok(!JSON.stringify(res.data).includes('private-source'));
});
test('collection ownership and malformed selections are rejected before extraction/provider', async () => {
  const f = fixture({ missing: true });
  assert.equal((await f.run()).statusCode, 404);
  assert.equal((await f.run({ message: 'x', documentIds: [1, 1] })).statusCode, 400);
  assert.equal((await f.run({ message: 'x', documentIds: [1,2,3,4,5,6,7,8,9] })).statusCode, 400);
  assert.deepEqual(f.counts(), { calls: 0, extracts: 0 });
});
test('content changes before provider and after provider discard results', async () => {
  const before = fixture({ changedAt: 2 });
  assert.equal((await before.run()).statusCode, 409);
  assert.equal(before.counts().calls, 0);
  const after = fixture({ changedAt: 3 });
  assert.equal((await after.run()).statusCode, 409);
  assert.equal(after.counts().calls, 1);
});
test('unreadable or irrelevant files return no evidence without AI', async () => {
  const f = fixture({ unreadable: true });
  const res = await f.run();
  assert.equal(res.data.status, 'no_evidence');
  assert.match(res.data.skipped[0].reason, /OCR/);
  assert.equal(f.counts().calls, 0);
  const g = fixture();
  assert.equal((await g.run({ message: 'biology', documentIds: [1] })).data.status, 'no_evidence');
  assert.equal(g.counts().calls, 0);
});
test('fabricated citations never reach the client', async () => {
  const res = await fixture({ reply: 'Invented [900]' }).run();
  assert.equal(res.statusCode, 503);
  assert.equal(res.data.reply, undefined);
});

test('real PDF and DOCX parsers extract fixture content with truthful page metadata', async () => {
  const fs = require('node:fs/promises');
  const path = require('node:path');
  const pdf = await parse(await fs.readFile(path.join(__dirname, 'fixtures/rag/sample.pdf')), 'pdf');
  assert.equal(pdf[0].page, 1);
  assert.match(pdf[0].text, /Binary search needs sorted input/);
  const word = await parse(await fs.readFile(path.join(__dirname, 'fixtures/rag/sample.docx')), 'docx');
  assert.equal(word[0].page, null);
  assert.match(word[0].text, /Tìm kiếm nhị phân/);
});
