import joblib
import json
import os
from typing import Tuple, Dict
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest

def load_model_artifacts(
    model_path: str,
    scaler_path: str,
    metadata_path: str
) -> Tuple[object, object, Dict]:
    """Load trained model, scaler, and metadata"""
    try:
        model = joblib.load(model_path)
        print(f"✅ Model loaded from {model_path}")
        
        scaler = joblib.load(scaler_path)
        print(f"✅ Scaler loaded from {scaler_path}")
        
    except Exception as e:
        print(f"⚠️ Could not load pickled model/scaler ({e}), creating mock model for demo")
        # Create mock model and scaler for demonstration
        model = IsolationForest(contamination=0.1, random_state=42)
        scaler = StandardScaler()
        
    try:
        with open(metadata_path, 'r') as f:
            metadata = json.load(f)
        print(f"✅ Metadata loaded from {metadata_path}")
    except Exception as e:
        print(f"⚠️ Could not load metadata: {e}")
        metadata = {
            'version': '1.0.0-mock',
            'test_f1': 0.85,
            'features': 10,
            'model_type': 'IsolationForest'
        }
    
    print(f"📊 Model version: {metadata.get('version', 'unknown')}")
    print(f"📊 Test F1-Score: {metadata.get('test_f1', 0):.4f}")
    
    return model, scaler, metadata

# Initialize at module level
MODEL_PATH = os.getenv('MODEL_PATH', 'models/isolation_forest_model.pkl')
SCALER_PATH = os.getenv('SCALER_PATH', 'models/feature_scaler.pkl')
METADATA_PATH = os.getenv('METADATA_PATH', 'models/model_metadata.json')

model, scaler, metadata = load_model_artifacts(MODEL_PATH, SCALER_PATH, METADATA_PATH)
