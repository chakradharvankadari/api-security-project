const { verifyAccessToken } = require('../utils/jwt.util');
const pool = require('../config/database');

/**
 * Verify JWT token and attach user to request
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    // Check if token is blacklisted
    const blacklisted = await pool.query(
      'SELECT * FROM token_blacklist WHERE token_jti = $1',
      [decoded.jti]
    );

    if (blacklisted.rows.length > 0) {
      return res.status(401).json({
        success: false,
        message: 'Token has been revoked'
      });
    }

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      trustScore: decoded.trustScore,
      jti: decoded.jti
    };

    next();

  } catch (error) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token',
      error: error.message
    });
  }
}

/**
 * Check reputation threshold (optional middleware)
 */
function requireHighReputation(threshold = 0.7) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (req.user.trustScore < threshold) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Minimum trust score ${threshold} required. Your score: ${req.user.trustScore}`
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireHighReputation
};
