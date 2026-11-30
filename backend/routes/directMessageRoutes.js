const router = require('express').Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { rateLimit } = require('express-rate-limit');
const c = require('../controllers/directMessageController');
router.use(verifyToken);
const writeLimit = rateLimit({ windowMs: 60000, limit: 40, keyGenerator: req => String(req.user.userId), standardHeaders: 'draft-7', legacyHeaders: false,
  message: { message: 'Bạn thao tác quá nhanh. Hãy chờ một phút rồi thử lại.' } });
router.get('/people', c.people);
router.get('/unread', c.unread);
router.get('/threads', c.list);
router.post('/threads', writeLimit, c.open);
router.get('/threads/:id/messages', c.messages);
router.post('/threads/:id/messages', writeLimit, c.send);
router.put('/threads/:id/read', c.read);
module.exports = router;
