const pool = require('../config/database');
const redis = require('../config/redis');
const { calculateTrustScore, applyReputationDecay } = require('../utils/reputation.util');

/**
 * Get user's reputation score
 */
async function getUserReputation(req, res) {
  try {
    const { userId } = req.params;

    // Check Redis cache first
    const cached = await redis.get(`reputation:${userId}`);
    if (cached) {
      return res.status(200).json({
        success: true,
        data: JSON.parse(cached),
        cached: true
      });
    }

    // Query database
    const result = await pool.query(
      `SELECT 
        user_id,
        trust_score,
        success_count,
        failure_count,
        total_requests,
        avg_response_time,
        last_updated
      FROM reputation_scores 
      WHERE user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User reputation not found'
      });
    }

    const reputation = result.rows[0];

    // Cache for 5 minutes
    await redis.setex(`reputation:${userId}`, 300, JSON.stringify(reputation));

    res.status(200).json({
      success: true,
      data: reputation,
      cached: false
    });

  } catch (error) {
    console.error('Get reputation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reputation',
      error: error.message
    });
  }
}

/**
 * Update reputation score based on request outcome
 */
async function updateReputation(req, res) {
  try {
    const { userId, outcome, anomalyInfo } = req.body;

    // Validate input
    if (!userId || !outcome) {
      return res.status(400).json({
        success: false,
        message: 'userId and outcome are required'
      });
    }

    // Get current reputation
    const current = await pool.query(
      'SELECT * FROM reputation_scores WHERE user_id = $1',
      [userId]
    );

    if (current.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const currentRep = current.rows[0];
    let scoreChange = 0;

    // Calculate score change based on outcome
    if (outcome === 'success') {
      scoreChange = parseFloat(process.env.REWARD_SUCCESSFUL_REQUEST) || 0.005;
    } else if (outcome === 'failure') {
      scoreChange = parseFloat(process.env.PENALTY_FAILED_REQUEST) || -0.01;
    } else if (outcome === 'anomaly' && anomalyInfo) {
      // Apply penalty based on anomaly risk level
      const riskLevel = anomalyInfo.risk_level;
      if (riskLevel === 'CRITICAL') {
        scoreChange = parseFloat(process.env.PENALTY_ANOMALY_CRITICAL) || -0.20;
      } else if (riskLevel === 'HIGH') {
        scoreChange = parseFloat(process.env.PENALTY_ANOMALY_HIGH) || -0.10;
      } else if (riskLevel === 'MEDIUM') {
        scoreChange = parseFloat(process.env.PENALTY_ANOMALY_MEDIUM) || -0.05;
      } else {
        scoreChange = parseFloat(process.env.PENALTY_ANOMALY_LOW) || -0.02;
      }
    }

    // Calculate new trust score
    const newTrustScore = Math.max(
      parseFloat(process.env.TRUST_SCORE_MIN) || 0.0,
      Math.min(
        parseFloat(process.env.TRUST_SCORE_MAX) || 1.0,
        parseFloat(currentRep.trust_score) + scoreChange
      )
    );

    // Update counters
    const newSuccessCount = outcome === 'success' 
      ? currentRep.success_count + 1 
      : currentRep.success_count;
    const newFailureCount = outcome === 'failure' || outcome === 'anomaly'
      ? currentRep.failure_count + 1
      : currentRep.failure_count;
    const newTotalRequests = currentRep.total_requests + 1;

    // Update database
    await pool.query(
      `UPDATE reputation_scores 
       SET trust_score = $1,
           success_count = $2,
           failure_count = $3,
           total_requests = $4,
           last_updated = CURRENT_TIMESTAMP
       WHERE user_id = $5`,
      [newTrustScore, newSuccessCount, newFailureCount, newTotalRequests, userId]
    );

    // Log to history
    await pool.query(
      `INSERT INTO reputation_history 
       (user_id, trust_score_before, trust_score_after, change_reason, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        userId,
        currentRep.trust_score,
        newTrustScore,
        outcome,
        JSON.stringify({ anomalyInfo, scoreChange })
      ]
    );

    // Clear Redis cache
    await redis.del(`reputation:${userId}`);

    res.status(200).json({
      success: true,
      message: 'Reputation updated successfully',
      data: {
        userId,
        previousScore: parseFloat(currentRep.trust_score),
        newScore: newTrustScore,
        change: scoreChange,
        outcome
      }
    });

  } catch (error) {
    console.error('Update reputation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update reputation',
      error: error.message
    });
  }
}

/**
 * Get reputation history for a user
 */
async function getReputationHistory(req, res) {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const result = await pool.query(
      `SELECT 
        trust_score_before,
        trust_score_after,
        change_reason,
        changed_at,
        metadata
      FROM reputation_history
      WHERE user_id = $1
      ORDER BY changed_at DESC
      LIMIT $2`,
      [userId, limit]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch history',
      error: error.message
    });
  }
}

/**
 * Get top users by reputation
 */
async function getTopUsers(req, res) {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const result = await pool.query(
      `SELECT 
        r.user_id,
        u.email,
        r.trust_score,
        r.success_count,
        r.failure_count,
        r.total_requests,
        r.last_updated
      FROM reputation_scores r
      JOIN users u ON r.user_id = u.user_id
      ORDER BY r.trust_score DESC
      LIMIT $1`,
      [limit]
    );

    res.status(200).json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });

  } catch (error) {
    console.error('Get top users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch top users',
      error: error.message
    });
  }
}

/**
 * Recalculate reputation for a user (admin function)
 */
async function recalculateReputation(req, res) {
  try {
    const { userId } = req.params;

    // Get all API request history
    const requests = await pool.query(
      `SELECT 
        response_status,
        is_anomaly,
        anomaly_score
      FROM api_requests_log
      WHERE user_id = $1
      ORDER BY request_timestamp ASC`,
      [userId]
    );

    if (requests.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No request history found for user'
      });
    }

    // Calculate reputation from scratch
    const newReputation = calculateTrustScore(requests.rows);

    // Update database
    await pool.query(
      `UPDATE reputation_scores 
       SET trust_score = $1,
           last_updated = CURRENT_TIMESTAMP
       WHERE user_id = $2`,
      [newReputation.trustScore, userId]
    );

    // Clear cache
    await redis.del(`reputation:${userId}`);

    res.status(200).json({
      success: true,
      message: 'Reputation recalculated successfully',
      data: newReputation
    });

  } catch (error) {
    console.error('Recalculate reputation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to recalculate reputation',
      error: error.message
    });
  }
}

module.exports = {
  getUserReputation,
  updateReputation,
  getReputationHistory,
  getTopUsers,
  recalculateReputation
};
