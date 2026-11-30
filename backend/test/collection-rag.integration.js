const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { loader, response } = require('./helpers');
if (!process.env.TEST_DATABASE_URL) throw new Error('Temporary database required');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }) });
(async () => {
  const owner = await db.user.create({ data: { name: 'RAG owner', email: 'rag-owner@example.test', is_email_verified: true } });
  const other = await db.user.create({ data: { name: 'RAG other', email: 'rag-other@example.test', is_email_verified: true } });
  const category = await db.category.create({ data: { name: 'RAG fixtures' } });
  const doc = await db.document.create({ data: { title: 'Giải thuật', file_url: '/uploads/rag-test.txt', file_type: 'txt', user_id: other.id, category_id: category.id, status: 'APPROVED', visibility: 'PUBLIC' } });
  const collection = await db.collection.create({ data: { name: 'RAG collection', user_id: owner.id, items: { create: { document_id: doc.id, position: 0 } } } });
  let calls = 0, changeDuringAnswer = false, broken = false;
  const ask = loader({ 'db.js': db,
    'services/rag/extract.js': { extract: async () => [{ page: null, text: 'Tìm kiếm nhị phân cần mảng sắp xếp.' }] },
    'services/gemini.service.js': { complete: async () => {
      calls++;
      if (changeDuringAnswer) await db.document.update({ where: { id: doc.id }, data: { visibility: 'PRIVATE' } });
      if (broken) throw new Error('Provider secret error');
      return { reply: 'Nhị phân cần mảng sắp xếp [1].' };
    } },
  }, { ACCOUNT_QUOTAS_ENABLED: 'true', FREE_AI_DAILY_LIMIT: '1' })('controllers/collectionChatController.js').ask;
  async function call(userId = owner.id, message = 'nhị phân') {
    const res = response();
    await ask({ user: { userId, role: 'USER' }, params: { id: String(collection.id) }, body: { message, documentIds: [doc.id] } }, res);
    return res;
  }
  const charges = () => db.usageReservation.count({ where: { user_id: owner.id } });
  assert.equal((await call(other.id)).statusCode, 404);
  assert.equal(calls, 0);
  assert.equal((await call(owner.id, 'photosynthesis')).data.status, 'no_evidence');
  assert.equal(await charges(), 0);
  broken = true;
  assert.equal((await call()).statusCode, 503);
  assert.equal(await charges(), 0, 'provider failure refunds AI');
  broken = false; changeDuringAnswer = true;
  assert.equal((await call()).statusCode, 403, 'revocation during generation discards answer');
  assert.equal(await charges(), 0);
  changeDuringAnswer = false;
  const previousCalls = calls;
  assert.equal((await call()).statusCode, 403);
  assert.equal(calls, previousCalls, 'private source is rejected before AI');
  const group = await db.studyGroup.create({ data: { name: 'RAG grant', owner_id: other.id,
    members: { create: [{ user_id: other.id, role: 'OWNER' }, { user_id: owner.id, role: 'MEMBER' }] },
    documents: { create: { document_id: doc.id, shared_by: other.id, owner_grant: true } },
  } });
  assert.equal((await call()).statusCode, 200, 'current group grant permits reading inside personal collection');
  assert.equal(await charges(), 1);
  assert.equal((await call()).statusCode, 429, 'successful answer consumes AI quota');
  await db.usageReservation.deleteMany({ where: { user_id: owner.id } });
  await db.groupMember.delete({ where: { group_id_user_id: { group_id: group.id, user_id: owner.id } } });
  assert.equal((await call()).statusCode, 403, 'leaving group revokes RAG access');
  await db.document.update({ where: { id: doc.id }, data: { visibility: 'PUBLIC' } });
  await db.collectionItem.deleteMany({ where: { collection_id: collection.id } });
  assert.equal((await call()).statusCode, 403, 'removed collection item is unavailable');
  assert.equal(await charges(), 0);
  console.log('PASS collection RAG PostgreSQL: owner isolation, private/group/membership access, revoke during AI, no-evidence/provider refund and quota enforcement.');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
