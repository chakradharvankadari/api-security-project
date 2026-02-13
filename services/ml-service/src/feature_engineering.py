import numpy as np
from typing import Dict

def extract_features_from_request(request_data: Dict) -> np.ndarray:
    """
    Extract 7 features matching training schema
    
    Features:
    1. inter_api_access_duration(sec)
    2. api_access_uniqueness
    3. sequence_length(count)
    4. vsession_duration(min)
    5. num_sessions
    6. num_users
    7. num_unique_apis
    """
    
    inter_duration = request_data.get('inter_duration_sec', 1.0)
    api_uniqueness = request_data.get('api_uniqueness', 0.5)
    sequence_length = request_data.get('sequence_length', 10)
    session_duration = request_data.get('session_duration_min', 30)
    num_sessions = request_data.get('num_sessions', 50)
    num_users = request_data.get('num_users', 100)
    num_unique_apis = request_data.get('num_unique_apis', 20)
    
    features = np.array([
        inter_duration,
        api_uniqueness,
        sequence_length,
        session_duration,
        num_sessions,
        num_users,
        num_unique_apis
    ]).reshape(1, -1)
    
    return features
