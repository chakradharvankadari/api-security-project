const axios = require('axios');
const redis = require('../config/redis');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const REPUTATION_SERVICE_URL = process.env.REPUTATION_SERVICE_URL || 'http://localhost:3001';

async function anomalyCheckMiddleware(req, res, next) {
  try {
    if (!req.user) {
      return next();
    }

    // Prepare request data for ML service with behavior features
    const requestData = {
      user_id: req.user.userId,
      endpoint: req.originalUrl,
      http_method: req.method,
      response_time_ms: 0, // Placeholder: to be filled on response finish
      ip_address: req.ip,

      // TODO: Calculate real behavior features dynamically or pass defaults
      inter_duration_sec: 1.0,
      api_uniqueness: 0.5,
      sequence_length: 10,
      session_duration_min: 30,
      num_sessions: 50,
      num_users: 100,
      num_unique_apis: 20
    };

    // Perform anomaly detection by calling ML service
    const mlResponse = await axios.post(`${ML_SERVICE_URL}/detect`, requestData, { timeout: 2000 });
    const anomalyData = mlResponse.data.data;

    // Attach anomaly result to request for logging or auditing
    req.anomalyCheck = anomalyData;

    // Log anomaly to database or Redis (optional)
    if (anomalyData.is_anomaly) {
      console.warn(`⚠️ Anomaly detected for user ${req.user.userId} with risk ${anomalyData.risk_level}`);

      // Update reputation: call reputation service endpoint
      await axios.post(`${REPUTATION_SERVICE_URL}/api/reputation/update`, {
        userId: req.user.userId,
        outcome: 'anomaly',
        anomalyInfo: anomalyData
      }).catch(err => {
        console.error('Error updating reputation from anomaly:', err.message);
      });

      // Optionally block request if risk is critical
      if (anomalyData.risk_level === 'CRITICAL') {
        return res.status(403).json({
          success: false,
          message: 'Request blocked due to suspicious activity',
          anomalyScore: anomalyData.anomaly_score
        });
      }
    } else {
      // If not anomaly, consider as successful request and reward
      await axios.post(`${REPUTATION_SERVICE_URL}/api/reputation/update`, {
        userId: req.user.userId,
        outcome: 'success'
      }).catch(err => {
        console.error('Error updating reputation for success:', err.message);
      });
    }

    next();
  } catch (error) {
    console.error('Anomaly check error:', error.message);
    // Allow request to proceed if ML or Reputation services fail
    next();
  }
}

module.exports = { anomalyCheckMiddleware };
