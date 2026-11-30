const { readableWhere } = require('./documentAccess');
const GENERIC = 'Bộ sưu tập bạn theo dõi vừa có thêm tài liệu mới.';

// Persist only a generic message and identifiers. Resolve names at read time so
// an old notification cannot disclose content after access has been revoked.
async function notifyCollectionAddition(tx, collection, document, actorId) {
  if (collection.visibility !== 'PUBLIC' || document.deleted_at || document.removed_by_admin) return;
  const followers = await tx.collectionFollow.findMany({
    where: {
      collection_id: collection.id,
      user_id: { not: actorId },
      user: {
        is_active: true,
        is_email_verified: true,
        ...(document.status === 'APPROVED' && document.visibility !== 'PRIVATE' ? {} : { OR: [{ role: 'ADMIN' }, { id: document.user_id }, ...(document.status === 'APPROVED' ? [{ group_memberships: { some: { group: { documents: { some: { document_id: document.id, owner_grant: true } } } } } }] : [])] }),
      },
    },
    select: { user_id: true },
  });
  if (!followers.length) return;
  await tx.notification.createMany({ data: followers.map(({ user_id }) => ({
    user_id,
    content: GENERIC,
    link: `/collections/${collection.id}?document=${document.id}`,
  })) });
}

function reference(notification) {
  const match = /^\/collections\/([1-9]\d*)\?document=([1-9]\d*)$/.exec(notification.link || '');
  if (!match) return null;
  const collectionId = Number(match[1]), documentId = Number(match[2]);
  return Number.isSafeInteger(collectionId) && Number.isSafeInteger(documentId) ? { collectionId, documentId } : null;
}

async function resolveCollectionNotifications(db, notifications, user) {
  const refs = notifications.map(reference).filter(Boolean);
  if (!refs.length) return notifications;
  const collections = await db.collection.findMany({
    where: { id: { in: [...new Set(refs.map(r => r.collectionId))] }, visibility: 'PUBLIC' },
    select: {
      id: true, name: true,
      items: {
        where: { document_id: { in: [...new Set(refs.map(r => r.documentId))] }, document: readableWhere(user) },
        select: { document: { select: { id: true, title: true } } },
      },
    },
  });
  const available = new Map();
  for (const collection of collections) {
    for (const { document } of collection.items) {
      available.set(`${collection.id}:${document.id}`, `Bộ sưu tập “${collection.name}” vừa thêm tài liệu “${document.title}”.`);
    }
  }
  return notifications.map(notification => {
    const ref = reference(notification);
    if (!ref) return notification;
    const content = available.get(`${ref.collectionId}:${ref.documentId}`);
    return content ? { ...notification, content } : {
      ...notification,
      content: 'Một bộ sưu tập bạn theo dõi đã có cập nhật. Nội dung hiện không còn khả dụng.',
      link: null,
    };
  });
}
module.exports = { notifyCollectionAddition, resolveCollectionNotifications };
