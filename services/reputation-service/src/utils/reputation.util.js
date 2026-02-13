/**
 * Calculate trust score from request history
 */
function calculateTrustScore(requests) {
  const totalRequests = requests.length;
  
  if (totalRequests === 0) {
    return {
      trustScore: 0.5,
      successCount: 0,
      failureCount: 0,
      anomalyCount: 0
    };
  }

  let successCount = 0;
  let failureCount = 0;
  let anomalyCount = 0;

  requests.forEach(req => {
    if (req.is_anomaly) {
      anomalyCount++;
      failureCount++;
    } else if (req.response_status >= 200 && req.response_status < 300) {
      successCount++;
    } else {
      failureCount++;
    }
  });

  // Calculate success rate
  const successRate = successCount / totalRequests;
  
  // Calculate anomaly rate
  const anomalyRate = anomalyCount / totalRequests;

  // Weighted trust score
  const w1 = parseFloat(process.env.WEIGHT_DIRECT_REPUTATION) || 0.5;
  const w3 = parseFloat(process.env.WEIGHT_BEHAVIOR_SCORE) || 0.3;

  const trustScore = Math.max(0, Math.min(1,
    (w1 * successRate) + (w3 * (1 - anomalyRate))
  ));

  return {
    trustScore: parseFloat(trustScore.toFixed(4)),
    successCount,
    failureCount,
    anomalyCount,
    totalRequests
  };
}

/**
 * Apply time-based reputation decay
 */
function applyReputationDecay(currentScore, daysSinceLastActivity) {
  const decayRate = parseFloat(process.env.REPUTATION_DECAY_RATE) || 0.001;
  const decay = decayRate * daysSinceLastActivity;
  
  // Gradually move toward neutral (0.5)
  const neutral = 0.5;
  let newScore;

  if (currentScore > neutral) {
    newScore = Math.max(neutral, currentScore - decay);
  } else if (currentScore < neutral) {
    newScore = Math.min(neutral, currentScore + decay);
  } else {
    newScore = neutral;
  }

  return parseFloat(newScore.toFixed(4));
}

module.exports = {
  calculateTrustScore,
  applyReputationDecay
};
