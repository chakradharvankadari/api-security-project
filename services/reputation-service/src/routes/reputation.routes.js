const express = require('express');
const {
  getUserReputation,
  updateReputation,
  getReputationHistory,
  getTopUsers,
  recalculateReputation
} = require('../controllers/reputation.controller');

const router = express.Router();

// Get user reputation
router.get('/user/:userId', getUserReputation);

// Update reputation (called by auth service)
router.post('/update', updateReputation);

// Get reputation history
router.get('/history/:userId', getReputationHistory);

// Get top users by reputation
router.get('/top', getTopUsers);

// Recalculate reputation (admin)
router.post('/recalculate/:userId', recalculateReputation);

module.exports = router;
