const express = require('express');
const { authenticateToken, requireHighReputation } = require('../middleware/auth.middleware');
const pool = require('../config/database');

const router = express.Router();

/**
 * Get user profile (requires authentication)
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.user_id, u.email, u.created_at, u.last_login, 
              r.trust_score, r.success_count, r.failure_count, r.total_requests
       FROM users u 
       LEFT JOIN reputation_scores r ON u.user_id = r.user_id 
       WHERE u.user_id = $1`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile',
      error: error.message
    });
  }
});

/**
 * Admin endpoint (requires high reputation)
 */
router.get('/admin/stats', authenticateToken, requireHighReputation(0.8), async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_users,
        AVG(trust_score) as avg_trust_score,
        SUM(total_requests) as total_api_requests
      FROM reputation_scores
    `);

    res.status(200).json({
      success: true,
      data: stats.rows[0]
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch stats',
      error: error.message
    });
  }
});

module.exports = router;
