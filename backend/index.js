const express = require('express');
const cors = require('cors');
const compression = require('compression');
require('dotenv').config(); // PHẢI chạy trước tất cả

const passport = require('passport');

const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const followRoutes = require('./routes/followRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const chatRoutes = require('./routes/chatRoutes');

// Khởi tạo Google Strategy SAU khi dotenv đã load
require('./controllers/googleAuthController');
const googleAuthRoutes = require('./routes/googleAuthRoutes');

const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else {
      console.log('CORS blocked:', origin, '| Allowed:', allowedOrigins);
      callback(new Error('Not allowed by CORS'));
    }
  },
  exposedHeaders: ['X-Download-Count'],
  credentials: true
}));

app.use(compression());
app.use(express.json());
app.use(passport.initialize());

// Bỏ qua trang cảnh báo ngrok cho tất cả request
app.use((req, res, next) => {
  res.setHeader('ngrok-skip-browser-warning', 'true');
  next();
});

// Original uploads are served only through the authorized document endpoint.
// Public avatars are stored separately on Cloudinary.
app.get('/uploads/:filename', require('./controllers/avatarController').legacyAvatar);

app.get('/api/test', (req, res) => {
  res.json({ message: "🚀 Backend Document Sharing Web đang chạy mượt mà!" });
});

app.use('/api/auth', authRoutes);
app.use('/api/auth', googleAuthRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/messages', require('./routes/directMessageRoutes'));
app.use('/api/groups', require('./routes/groupRoutes'));
app.use('/api/collections', require('./routes/collectionRoutes'));
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/follow', followRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/web-search', require('./routes/webSearchRoutes'));
app.use(require('./middleware/errorHandler'));

require('./jobs/cleanupRegistrations').startRegistrationCleanup();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server Backend đang chạy tại http://localhost:${PORT}`);
  console.log(`Google OAuth: ${process.env.GOOGLE_CLIENT_ID ? '✅ Configured' : '❌ Missing GOOGLE_CLIENT_ID'}`);
});
