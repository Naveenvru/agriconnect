const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Route imports
const authRouter = require('./routes/authRoutes');
const farmerRouter = require('./routes/farmerRoutes');
const vendorRouter = require('./routes/vendorRouters');
const customerRouter = require('./routes/customerRoutes');
const productRouter = require('./routes/product');
const orderRouter = require('./routes/orders');
const paymentRouter = require('./routes/payments');

// Initialize environment variables
dotenv.config();

// Create Express app
const app = express();

// Configuration
const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

// Parse allowed CORS origins from CORS_ORIGIN / FRONTEND_URL (comma-separated)
const parseAllowedOrigins = () => {
  const raw = [process.env.CORS_ORIGIN, process.env.FRONTEND_URL]
    .filter(Boolean)
    .join(',');

  const configured = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://localhost:4173');
  }

  return Array.from(new Set(configured));
};

const allowedOrigins = parseAllowedOrigins();
const isDevelopment = process.env.NODE_ENV !== 'production';
const localOriginRegex = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (curl, Railway health checks, server-to-server)
      if (!origin) return callback(null, true);

      const normalized = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(normalized) ||
        (isDevelopment && localOriginRegex.test(normalized))
      ) {
        return callback(null, true);
      }

      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// Serve static files for uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/farmer', farmerRouter);
app.use('/api/vendor', vendorRouter);
app.use('/api/customer', customerRouter);
app.use('/api/products', productRouter);
app.use('/api/order', orderRouter);
app.use('/api/payment', paymentRouter);

const getHealthPayload = () => {
  const dbReady = mongoose.connection.readyState === 1;
  return {
    message: 'Welcome to AgriConnect API',
    status: dbReady ? 'Running' : 'Degraded',
    database: dbReady ? 'connected' : 'disconnected',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
};

// Health check routes
app.get('/', (req, res) => {
  res.status(200).json(getHealthPayload());
});

app.get('/api/health', (req, res) => {
  const payload = getHealthPayload();
  const statusCode = payload.database === 'connected' ? 200 : 503;
  res.status(statusCode).json(payload);
});

// Global error handler (must be after all routes)
app.use((err, req, res, next) => {
  console.error('Error:', err.message);

  const statusCode = err.statusCode || (err.message?.startsWith('CORS') ? 403 : 500);
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      error: err,
    }),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    message: 'Route not found',
    path: req.originalUrl,
  });
});

// Connect to MongoDB first, then start listening on 0.0.0.0:$PORT
const startServer = async () => {
  await connectDB();
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Server is running on http://${HOST}:${PORT}`);
    console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer();
