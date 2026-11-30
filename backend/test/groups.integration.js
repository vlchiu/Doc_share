const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { loader, response } = require('./helpers');
if (!process.env.TEST_DATABASE_URL) throw new Error('Temporary database required');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }) });
const load = loader({ '../db': db });
const g = load('controllers/groupController.js');
const docs = load('controllers/documentController.js');
const privacy = load('controllers/documentPrivacyController.js');
const conversations = load('controllers/conversationController.js');
const notices = load('controllers/notificationController.js');
const access = load('utils/documentAccess.js');
const file = loader({
  'db.js': db,
  'utils/documentStorage.js': { sourceForDocument: () => ({ url: 'https://fixture.invalid/file' }) },
  axios: { get: async () => ({ data: Buffer.from('private group file fixture') }) },
})('controllers/fileController.js');
async function download(document, user) {
  const result = response();
  await file.downloadDocumentFile({ document, user }, result);
  return result;
}
async function call(controller, method, user, params = {}, body = {}, extra = {}) {
  const res = { statusCode: 200, headers: {}, set() {}, setHeader(k,v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(data) { this.data = data; return this; } };
  await controller[method]({ user, params, body, query: {}, ...extra }, res); return res;
}
const ok = r => { assert.equal(r.statusCode, 200, JSON.stringify(r.data)); return r.data; };
(async () => {
  const people = [];
  for (let i = 0; i < 5; i++) people.push(await db.user.create({ data: { name: `Group user ${i}`, email: `group-${i}@example.test`, is_email_verified: true, role: i === 4 ? 'ADMIN' : 'USER' } }));
  const [a, b, c, outsider, admin] = people.map(p => ({ userId: p.id, role: p.role, tokenVersion: 1 }));
  const group = ok(await call(g, 'create', a, {}, { name: 'Study team', description: 'Private group' }));
  const id = { id: group.id };
  assert.equal((await call(g, 'read', outsider, id)).statusCode, 404);
  assert.equal((await call(g, 'read', admin, id)).statusCode, 404, 'Global admin is not automatically a group member');
  const invite = async (actor, target) => {
    ok(await call(g, 'invite', actor, id, { email: people.find(p => p.id === target.userId).email }));
    return (await db.groupInvitation.findUnique({ where: { group_id_user_id: { group_id: group.id, user_id: target.userId } } })).id;
  };
  const invB = await invite(a, b);
  await invite(a, b);
  assert.equal(await db.notification.count({ where: { user_id: b.userId } }), 1);
  assert.equal((await call(g, 'respond', outsider, { invitationId: invB }, { action: 'accept' })).statusCode, 404);
  ok(await call(g, 'respond', b, { invitationId: invB }, { action: 'accept' }));
  assert.equal((await call(g, 'respond', b, { invitationId: invB }, { action: 'accept' })).statusCode, 409);
  assert.equal((await call(g, 'invite', b, id, { email: people[2].email })).statusCode, 403);
  assert.equal((await call(g, 'changeRole', b, { ...id, userId: a.userId }, { role: 'MANAGER' })).statusCode, 403);
  ok(await call(g, 'changeRole', a, { ...id, userId: b.userId }, { role: 'MANAGER' }));
  const invC = await invite(b, c);
  ok(await call(g, 'respond', c, { invitationId: invC }, { action: 'accept' }));
  assert.equal((await call(g, 'removeMember', b, { ...id, userId: a.userId })).statusCode, 400);
  assert.equal((await call(g, 'remove', b, id)).statusCode, 403);
  const invOut = await invite(a, outsider);
  await db.groupInvitation.update({ where: { id: invOut }, data: { expires_at: new Date(0) } });
  assert.equal((await call(g, 'respond', outsider, { invitationId: invOut }, { action: 'accept' })).statusCode, 409);
  await invite(a, outsider);
  ok(await call(g, 'cancelInvite', a, { ...id, invitationId: invOut }));
  assert.equal((await call(g, 'respond', outsider, { invitationId: invOut }, { action: 'accept' })).statusCode, 409);
  await invite(a, outsider);
  ok(await call(g, 'respond', outsider, { invitationId: invOut }, { action: 'decline' }));

  const category = await db.category.create({ data: { name: 'Group fixtures' } });
  const makeDoc = data => db.document.create({ data: { title: 'Private study document', file_url: 'https://secret.invalid/source', file_type: 'pdf', category_id: category.id, user_id: a.userId, status: 'APPROVED', visibility: 'PRIVATE', ...data } });
  const privateDoc = await makeDoc({});
  const publicDoc = await makeDoc({ title: 'Public document', visibility: 'PUBLIC' });
  const pendingDoc = await makeDoc({ title: 'Pending document', status: 'PENDING' });
  assert.equal(await access.canAccessDocument(privateDoc, b), false);
  assert.equal((await call(g, 'share', b, id, { document_id: privateDoc.id })).statusCode, 403);
  assert.equal((await call(g, 'share', a, id, { document_id: pendingDoc.id })).statusCode, 403);
  const adds = await Promise.all(Array.from({ length: 4 }, () => call(g, 'share', a, id, { document_id: privateDoc.id })));
  adds.forEach(ok);
  assert.equal(await db.groupDocument.count({ where: { group_id: group.id, document_id: privateDoc.id } }), 1);
  assert.equal(await db.notification.count({ where: { user_id: b.userId, content: 'Nhóm học tập vừa được chia sẻ thêm tài liệu.' } }), 1);
  assert.equal(await access.canAccessDocument(privateDoc, b), true);
  const downloaded = await download(privateDoc, b);
  assert.equal(downloaded.statusCode, 200);
  assert.equal(downloaded.data.toString(), 'private group file fixture');
  assert.equal(await access.canAccessDocument(privateDoc, outsider), false);
  const queryVisible = await db.document.findMany({ where: { id: privateDoc.id, ...access.readableWhere(b) } });
  assert.equal(queryVisible.length, 1);
  const detail = ok(await call(docs, 'getDocumentById', b, { id: privateDoc.id }));
  assert.equal(detail.file_url, undefined);
  const publicList = ok(await call(docs, 'getAllDocuments', undefined));
  assert.ok(!publicList.documents.some(d => d.id === privateDoc.id));
  const publicProfile = ok(await call(docs, 'getUserDocuments', undefined, { userId: a.userId }));
  assert.ok(!publicProfile.documents.some(d => d.id === privateDoc.id));
  await db.savedDocument.create({ data: { user_id: b.userId, document_id: privateDoc.id } });
  assert.ok(ok(await call(docs, 'getSavedDocuments', b)).some(d => d.id === privateDoc.id));
  const convoResult = await call(conversations, 'create', b, {}, { documentId: privateDoc.id });
  assert.equal(convoResult.statusCode, 201);
  const convo = convoResult.data;
  // A public bookmark shared by someone else is NOT an owner grant when switched private.
  ok(await call(g, 'share', c, id, { document_id: publicDoc.id }));
  const changed = ok(await call(privacy, 'update', a, { id: publicDoc.id }, { visibility: 'PRIVATE' }, { document: publicDoc })).document;
  assert.equal(await access.canAccessDocument(changed, b), false);
  ok(await call(g, 'share', a, id, { document_id: publicDoc.id }));
  assert.equal(await access.canAccessDocument(changed, b), true);

  const collection = ok(await call(g, 'createCollection', c, id, { name: 'Group collection' }));
  ok(await call(g, 'addCollectionItem', c, { ...id, collectionId: collection.id }, { document_id: privateDoc.id }));
  assert.equal((await call(g, 'updateCollection', outsider, { ...id, collectionId: collection.id }, { name: 'Hacked' })).statusCode, 404);
  const group2 = ok(await call(g, 'create', c, {}, { name: 'Another group' }));
  assert.equal((await call(g, 'addCollectionItem', c, { id: group2.id, collectionId: collection.id }, { document_id: privateDoc.id })).statusCode, 404);
  assert.equal(ok(await call(g, 'collections', b, id))[0].items[0].file_url, undefined);
  const posts = await Promise.all(Array.from({ length: 3 }, () => call(g, 'post', c, id, { content: 'Xin chào nhóm', request_id: 'post-request-001' })));
  posts.forEach(ok);
  assert.equal(await db.groupPost.count({ where: { group_id: group.id } }), 1);
  assert.equal((await call(g, 'post', c, id, { content: 'Khác', request_id: 'post-request-001' })).statusCode, 409);
  assert.equal((await call(g, 'deletePost', outsider, { ...id, postId: posts[0].data.id })).statusCode, 404);
  ok(await call(g, 'deletePost', b, { ...id, postId: posts[0].data.id }));
  // A manager cannot remove another manager or self-promote.
  ok(await call(g, 'changeRole', a, { ...id, userId: c.userId }, { role: 'MANAGER' }));
  assert.equal((await call(g, 'removeMember', b, { ...id, userId: c.userId })).statusCode, 403);
  ok(await call(g, 'removeMember', b, { ...id, userId: b.userId }));
  assert.equal(await access.canAccessDocument(privateDoc, b), false);
  const deniedFile = await download(privateDoc, b);
  assert.equal(deniedFile.statusCode, 403);
  assert.equal(Buffer.isBuffer(deniedFile.data), false);
  assert.equal((await call(docs, 'getDocumentById', b, { id: privateDoc.id })).statusCode, 404);
  assert.ok(!ok(await call(docs, 'getSavedDocuments', b)).some(d => d.id === privateDoc.id));
  assert.equal((await call(conversations, 'messages', b, { id: convo.id })).statusCode, 403);
  const feed = ok(await call(notices, 'getNotifications', b));
  assert.ok(feed.notifications.filter(n => n.content.includes('nhóm bạn không còn')).every(n => n.link === null));
  // Transfer is atomic and the old owner can leave only after handing over ownership.
  assert.equal((await call(g, 'removeMember', a, { ...id, userId: a.userId })).statusCode, 400);
  ok(await call(g, 'transfer', a, id, { user_id: c.userId }));
  assert.equal(ok(await call(g, 'read', c, id)).role, 'OWNER');
  assert.equal((await call(g, 'changeRole', a, { ...id, userId: c.userId }, { role: 'MEMBER' })).statusCode, 403);
  ok(await call(g, 'removeMember', a, { ...id, userId: a.userId }));
  assert.equal(await access.canAccessDocument(privateDoc, c), false, 'Leaving owner revokes owner-granted shares');
  assert.equal(await db.groupCollectionItem.count({ where: { collection_id: collection.id } }), 0);
  ok(await call(g, 'remove', c, id));
  assert.ok(await db.document.findUnique({ where: { id: privateDoc.id } }));
  assert.equal(await db.groupMember.count({ where: { group_id: group.id } }), 0);
  assert.equal(await db.groupInvitation.count({ where: { group_id: group.id } }), 0);
  assert.equal(await db.groupCollection.count({ where: { group_id: group.id } }), 0);
  // Retain a complete fixture to exercise backup/restore on all new relation tables.
  const fixture = ok(await call(g, 'create', a, {}, { name: 'Restore group' }));
  const fixtureId = { id: fixture.id };
  ok(await call(g, 'invite', a, fixtureId, { email: people[1].email }));
  ok(await call(g, 'share', a, fixtureId, { document_id: privateDoc.id }));
  const fixtureCollection = ok(await call(g, 'createCollection', a, fixtureId, { name: 'Restore collection' }));
  ok(await call(g, 'addCollectionItem', a, { ...fixtureId, collectionId: fixtureCollection.id }, { document_id: privateDoc.id }));
  ok(await call(g, 'post', a, fixtureId, { content: 'Restore discussion', request_id: 'restore-post-001' }));
  console.log('PASS study groups: invitations/expiry/replay/roles, private document authorization, public-list exclusion, collection isolation, discussion idempotency, leave/read/saved/chat revocation, ownership transfer and safe deletion.');
})().finally(() => db.$disconnect()).catch(error => { console.error(error); process.exitCode = 1; });
