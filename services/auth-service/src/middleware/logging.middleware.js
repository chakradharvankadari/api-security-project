const pool = require('../config/database');

/**
 * Log all API requests to database for anomaly detection
 */
async function requestLogger(req, res, next) {
  const startTime = Date.now();

  // Capture response
  res.on('finish', async () => {
    const responseTime = Date.now() - startTime;
    const userId = req.user?.userId || null;
    
    try {
      await pool.query(
        `INSERT INTO api_requests_log 
         (user_id, endpoint, http_method, response_status, response_time_ms, ip_address, user_agent) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          userId,
          req.originalUrl,
          req.method,
          res.statusCode,
          responseTime,
          req.ip,
          req.get('user-agent') || 'unknown'
        ]
      );
    } catch (error) {
      console.error('Request logging error:', error.message);
      // Don't block request if logging fails
    }
  });

  next();
}

module.exports = { requestLogger };
