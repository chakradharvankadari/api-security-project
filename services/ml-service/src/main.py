from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import uvicorn
from anomaly_detector import detect_anomaly
from model_loader import metadata
import os

app = FastAPI(
    title="API Anomaly Detection Service",
    version="1.0.0"
)

class APIRequest(BaseModel):
    user_id: str
    endpoint: str
    http_method: str
    response_time_ms: int
    ip_address: str
    
    # Behavioral features
    inter_duration_sec: Optional[float] = 1.0
    api_uniqueness: Optional[float] = 0.5
    sequence_length: Optional[int] = 10
    session_duration_min: Optional[float] = 30.0
    num_sessions: Optional[int] = 50
    num_users: Optional[int] = 100
    num_unique_apis: Optional[int] = 20

@app.get("/")
async def root():
    return {
        "service": "API Anomaly Detection",
        "status": "running",
        "model_version": metadata['version']
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "model_loaded": True
    }

@app.post("/detect")
async def detect_single_request(request: APIRequest):
    """Detect anomaly for a single API request"""
    try:
        result = detect_anomaly(request.dict())
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/model/info")
async def model_info():
    """Get model metadata"""
    return {"success": True, "data": metadata}

if __name__ == "__main__":
    port = int(os.getenv('ML_SERVICE_PORT', 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
