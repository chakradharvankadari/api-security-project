const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth.routes');
const protectedRoutes = require('./routes/protected.routes');
const { errorHandler } = require('./middleware/error.middleware');
const { requestLogger } = require('./middleware/logging.middleware');
const { prometheusMiddleware, metricsEndpoint } = require('./middleware/metrics.middleware');
const { authenticateToken } = require('./middleware/auth.middleware');
const { anomalyCheckMiddleware } = require('./middleware/anomaly_check.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Body Parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
app.use(morgan('combined'));
app.use(requestLogger);

// Prometheus Metrics
app.use(prometheusMiddleware);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'auth-service',
    uptime: process.uptime()
  });
});

// Metrics Endpoint
app.get('/metrics', metricsEndpoint);

// Public Auth Routes
app.use('/api/auth', authRoutes);

// Protected Routes with JWT Authentication and Anomaly Detection Middleware
app.use('/api/protected', authenticateToken, anomalyCheckMiddleware, protectedRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Global Error Handler
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Auth Service running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔒 Security: Helmet, CORS, Rate Limiting enabled`);
  console.log(`📈 Metrics available at: http://localhost:${PORT}/metrics`);
});

module.exports = app;
