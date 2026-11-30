const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { loader } = require('./helpers');
if (!process.env.TEST_DATABASE_URL) throw new Error('Temporary database required');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL }) });
const load = loader({ '../db': db });
const collections = load('controllers/collectionController.js');
const notifications = load('controllers/notificationController.js');
async function call(controller, method, user, params = {}, body = {}) {
  const res = { statusCode: 200, set() {}, setHeader() {}, status(code) { this.statusCode = code; return this; }, json(data) { this.data = data; } };
  await controller[method]({ user, params, body, query: {} }, res);
  return res;
}
(async () => {
  const people = [];
  for (let i = 0; i < 6; i++) people.push(await db.user.create({ data: {
    name: `Notification ${i}`, email: `collection-notice-${i}@example.test`, is_email_verified: i !== 5,
    is_active: i !== 4, role: i === 3 ? 'ADMIN' : 'USER',
  } }));
  const [owner, follower, outsider, admin, disabled, unverified] = people.map(p => ({ userId: p.id, role: p.role }));
  const category = await db.category.create({ data: { name: 'Notification fixtures' } });
  const documents = [];
  for (let i = 0; i < 6; i++) documents.push(await db.document.create({ data: {
    title: `Secret title ${i}`, file_url: 'https://private.invalid/source', file_type: 'pdf', user_id: owner.userId,
    category_id: category.id, status: i === 1 ? 'PENDING' : 'APPROVED',
  } }));
  const collection = await db.collection.create({ data: { user_id: owner.userId, name: 'Private-safe collection', visibility: 'PUBLIC' } });
  const params = { id: collection.id };
  for (const user of [follower, admin, disabled, unverified]) await db.collectionFollow.create({ data: { collection_id: collection.id, user_id: user.userId } });
  // Following the owner alone must not subscribe to collection updates.
  await db.follow.create({ data: { follower_id: outsider.userId, following_id: owner.userId } });
  const add = (i, controller = collections) => call(controller, 'addItem', owner, params, { document_id: documents[i].id });
  const results = await Promise.all(Array.from({ length: 5 }, () => add(0)));
  assert.ok(results.every(r => r.statusCode === 200));
  assert.equal(await db.notification.count({ where: { user_id: { in: people.map(p => p.id) } } }), 2);
  for (const excluded of [owner, outsider, disabled, unverified]) assert.equal(await db.notification.count({ where: { user_id: excluded.userId } }), 0);
  const stored = await db.notification.findFirst({ where: { user_id: follower.userId } });
  assert.ok(!stored.content.includes(collection.name) && !stored.content.includes('Secret title'));
  const feed = await call(notifications, 'getNotifications', follower);
  assert.equal(feed.data.unreadCount, 1);
  assert.ok(feed.data.notifications[0].content.includes(collection.name));
  assert.ok(feed.data.notifications[0].content.includes(documents[0].title));
  assert.equal(feed.data.notifications[0].link, `/collections/${collection.id}?document=${documents[0].id}`);
  await call(notifications, 'markAllRead', follower);
  assert.equal((await call(notifications, 'getNotifications', follower)).data.unreadCount, 0);
  assert.equal((await call(notifications, 'getNotifications', admin)).data.unreadCount, 1);
  assert.equal((await call(notifications, 'getNotifications', outsider)).data.notifications.length, 0);

  await add(1); // Draft visible to admin, not normal follower.
  assert.equal(await db.notification.count({ where: { user_id: follower.userId } }), 1);
  assert.equal(await db.notification.count({ where: { user_id: admin.userId } }), 2);
  await db.document.update({ where: { id: documents[0].id }, data: { status: 'PENDING' } });
  let hidden = (await call(notifications, 'getNotifications', follower)).data.notifications[0];
  assert.equal(hidden.link, null);
  assert.ok(!hidden.content.includes(collection.name) && !hidden.content.includes('Secret title'));
  await db.document.update({ where: { id: documents[0].id }, data: { status: 'APPROVED' } });
  await call(collections, 'removeItem', owner, { ...params, documentId: documents[0].id });
  assert.equal((await call(notifications, 'getNotifications', follower)).data.notifications[0].link, null);
  await add(0); // Removal and re-addition is a new event, distinct from a replay.
  assert.equal(await db.notification.count({ where: { user_id: follower.userId } }), 2);

  await call(collections, 'update', owner, params, { name: collection.name, visibility: 'PRIVATE' });
  await add(2);
  assert.equal(await db.notification.count({ where: { user_id: follower.userId } }), 2);
  const privateFeed = (await call(notifications, 'getNotifications', follower)).data;
  assert.ok(privateFeed.notifications.every(n => n.link === null && !n.content.includes(collection.name)));
  await call(collections, 'update', owner, params, { name: collection.name, visibility: 'PUBLIC' });
  assert.equal(await db.notification.count({ where: { user_id: follower.userId } }), 2, 'No retroactive notification when made public');
  await call(collections, 'unfollow', follower, params);
  await add(3);
  assert.equal(await db.notification.count({ where: { user_id: follower.userId } }), 2);

  // A notification write failure must roll back the new item, then a retry delivers once.
  const failing = loader({ '../db': {
    $transaction: work => db.$transaction(tx => work(new Proxy(tx, {
      get(target, property) {
        if (property === 'notification') return { createMany: async () => { throw new Error('simulated notification failure'); } };
        return Reflect.get(target, property);
      },
    }))),
  } })('controllers/collectionController.js');
  assert.equal((await add(4, failing)).statusCode, 503);
  assert.equal(await db.collectionItem.count({ where: { collection_id: collection.id, document_id: documents[4].id } }), 0);
  assert.equal((await add(4)).statusCode, 200);
  assert.equal((await add(4)).statusCode, 200);
  assert.equal(await db.notification.count({ where: { user_id: admin.userId, link: `/collections/${collection.id}?document=${documents[4].id}` } }), 1);

  await db.document.update({ where: { id: documents[4].id }, data: { removed_by_admin: true } });
  assert.equal((await call(notifications, 'getNotifications', admin)).data.notifications.find(n => n.content.includes(documents[4].title)), undefined);
  await db.notification.create({ data: { user_id: follower.userId, content: 'Thông báo cũ', link: '/profile' } });
  await call(collections, 'remove', owner, params);
  const deleted = (await call(notifications, 'getNotifications', follower)).data.notifications;
  assert.ok(deleted.filter(n => n.content !== 'Thông báo cũ').every(n => n.link === null));
  assert.equal(deleted.find(n => n.content === 'Thông báo cũ').link, '/profile');
  console.log('PASS collection notifications: recipients, owner-only follow exclusion, concurrent replay, draft/private filtering, revoke/remove/delete redaction, read-all isolation, rollback/retry and legacy notifications.');
})().finally(() => db.$disconnect()).catch(error => { console.error(error); process.exitCode = 1; });
