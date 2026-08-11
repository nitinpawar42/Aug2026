require('dotenv').config();
require('./db/seed');

const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const shippingRoutes = require('./routes/shipping');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const razorpayService = require('./services/razorpay');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Swastik Handicrafts API',
    razorpay_configured: razorpayService.isConfigured(),
    database: 'SQLite',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Serve React build in production
const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Swastik Handicrafts API running on http://localhost:${PORT}`);
  console.log(`Razorpay: ${razorpayService.isConfigured() ? 'live keys loaded' : 'demo mode (set RAZORPAY_KEY_ID/SECRET)'}`);
});
