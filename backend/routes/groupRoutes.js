const router = require('express').Router();
const c = require('../controllers/groupController');
router.use(require('../middleware/authMiddleware').verifyToken);
router.use(require('express-rate-limit').rateLimit({
  windowMs: 60000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false,
  keyGenerator: req => String(req.user.userId), skip: req => req.method === 'GET',
  message: { message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' },
}));
router.get('/', c.list);
router.post('/', c.create);
router.get('/invitations', c.invitations);
router.post('/invitations/:invitationId/respond', c.respond);
router.get('/:id', c.read);
router.put('/:id', c.update);
router.delete('/:id', c.remove);
router.post('/:id/invitations', c.invite);
router.delete('/:id/invitations/:invitationId', c.cancelInvite);
router.patch('/:id/members/:userId', c.changeRole);
router.delete('/:id/members/:userId', c.removeMember);
router.post('/:id/transfer', c.transfer);
router.get('/:id/documents', c.documents);
router.post('/:id/documents', c.share);
router.delete('/:id/documents/:documentId', c.unshare);
router.get('/:id/collections', c.collections);
router.post('/:id/collections', c.createCollection);
router.put('/:id/collections/:collectionId', c.updateCollection);
router.delete('/:id/collections/:collectionId', c.deleteCollection);
router.post('/:id/collections/:collectionId/items', c.addCollectionItem);
router.delete('/:id/collections/:collectionId/items/:documentId', c.removeCollectionItem);
router.get('/:id/posts', c.posts);
router.post('/:id/posts', c.post);
router.delete('/:id/posts/:postId', c.deletePost);
module.exports = router;
