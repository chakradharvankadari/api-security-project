from typing import Dict
import numpy as np
from model_loader import model, scaler, metadata
from feature_engineering import extract_features_from_request

def detect_anomaly(request_data: Dict) -> Dict:
    """Detect if API request is anomalous"""
    try:
        # Extract and scale features
        features = extract_features_from_request(request_data)
        features_scaled = scaler.transform(features)
        
        # Predict
        prediction = model.predict(features_scaled)[0]
        anomaly_score = model.score_samples(features_scaled)[0]
        
        # Determine risk level
        if anomaly_score < -1.0:
            risk_level = "CRITICAL"
        elif anomaly_score < -0.5:
            risk_level = "HIGH"
        elif anomaly_score < 0:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"
        
        # Calculate confidence
        confidence = 1 / (1 + np.exp(anomaly_score))
        
        return {
            "is_anomaly": bool(prediction == -1),
            "anomaly_score": float(anomaly_score),
            "risk_level": risk_level,
            "confidence": float(confidence),
            "model_version": metadata['version']
        }
        
    except Exception as e:
        return {
            "is_anomaly": False,
            "anomaly_score": 0.0,
            "risk_level": "UNKNOWN",
            "confidence": 0.0,
            "error": str(e)
        }
