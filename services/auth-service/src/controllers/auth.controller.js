const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const pool = require('../config/database');
const redis = require('../config/redis');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken
} = require('../utils/jwt.util');

/**
 * Register new user
 */
async function register(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password, userId } = req.body;
    const generatedUserId = userId || `user_${Date.now()}`;

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 10);

    // Insert user
    const result = await pool.query(
      'INSERT INTO users (user_id, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, email, created_at',
      [generatedUserId, email, passwordHash]
    );

    const newUser = result.rows[0];

    // Initialize reputation score (default 0.5 for new users)
    await pool.query(
      'INSERT INTO reputation_scores (user_id, trust_score) VALUES ($1, $2)',
      [generatedUserId, 0.5]
    );

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: generatedUserId,
      email: email,
      trustScore: 0.5
    });

    const refreshToken = generateRefreshToken({
      userId: generatedUserId
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          userId: newUser.user_id,
          email: newUser.email,
          createdAt: newUser.created_at
        },
        accessToken,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
}

/**
 * Login user
 */
async function login(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user
    const result = await pool.query(
      'SELECT u.*, r.trust_score FROM users u LEFT JOIN reputation_scores r ON u.user_id = r.user_id WHERE u.email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const user = result.rows[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    );

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.user_id,
      email: user.email,
      trustScore: parseFloat(user.trust_score) || 0.5
    });

    const refreshToken = generateRefreshToken({
      userId: user.user_id
    });

    // Cache user session in Redis (optional)
    await redis.setex(
      `session:${user.user_id}`,
      3600, // 1 hour
      JSON.stringify({
        userId: user.user_id,
        email: user.email,
        trustScore: user.trust_score,
        loginAt: new Date().toISOString()
      })
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          userId: user.user_id,
          email: user.email,
          trustScore: parseFloat(user.trust_score)
        },
        accessToken,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
}

/**
 * Refresh access token
 */
async function refreshToken(req, res) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token required'
      });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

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

    // Get user's current reputation
    const result = await pool.query(
      'SELECT u.email, r.trust_score FROM users u LEFT JOIN reputation_scores r ON u.user_id = r.user_id WHERE u.user_id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const user = result.rows[0];

    // Generate new access token
    const newAccessToken = generateAccessToken({
      userId: decoded.userId,
      email: user.email,
      trustScore: parseFloat(user.trust_score) || 0.5
    });

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        accessToken: newAccessToken
      }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token',
      error: error.message
    });
  }
}

/**
 * Logout (blacklist tokens)
 */
async function logout(req, res) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token required'
      });
    }

    const decoded = verifyRefreshToken(refreshToken);

    // Add to blacklist
    await pool.query(
      'INSERT INTO token_blacklist (token_jti, user_id, expires_at) VALUES ($1, $2, $3)',
      [decoded.jti, decoded.userId, new Date(decoded.exp * 1000)]
    );

    // Clear Redis session
    await redis.del(`session:${decoded.userId}`);

    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: error.message
    });
  }
}

module.exports = {
  register,
  login,
  refreshToken,
  logout
};
