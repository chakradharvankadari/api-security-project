const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const reputationRoutes = require('./routes/reputation.routes');
const { errorHandler } = require('./middleware/error.middleware');
const { prometheusMiddleware, metricsEndpoint } = require('./middleware/metrics.middleware');

const app = express();
const PORT = process.env.PORT || 3001;

// Security Middleware
app.use(helmet());
app.use(cors());

// Body Parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan('combined'));

// Prometheus Metrics
app.use(prometheusMiddleware);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'reputation-service',
    uptime: process.uptime()
  });
});

// Metrics Endpoint
app.get('/metrics', metricsEndpoint);

// Routes
app.use('/api/reputation', reputationRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Error Handler
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Reputation Service running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`📈 Metrics available at: http://localhost:${PORT}/metrics`);
});

module.exports = app;
