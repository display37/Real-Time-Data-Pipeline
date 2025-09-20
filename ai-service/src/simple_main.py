import asyncio
import json
import os
import time
from datetime import datetime
import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Simple FastAPI app without Kafka dependencies
app = FastAPI(title="AI/ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple anomaly detector
class SimpleAnomalyDetector:
    def __init__(self):
        self.data_history = []
        
    def detect_anomaly(self, data_point):
        value = data_point.get('value', 0)
        sensor_type = data_point.get('sensor_type', 'unknown')
        
        # Simple threshold-based anomaly detection
        thresholds = {
            'temperature': {'min': 5, 'max': 35},
            'humidity': {'min': 20, 'max': 80},
            'pressure': {'min': 990, 'max': 1020},
            'vibration': {'min': 0, 'max': 0.3},
            'noise': {'min': 0, 'max': 60}
        }
        
        threshold = thresholds.get(sensor_type, {'min': 0, 'max': 100})
        is_anomaly = value < threshold['min'] or value > threshold['max']
        
        return {
            'is_anomaly': is_anomaly,
            'anomaly_score': abs(value - (threshold['max'] + threshold['min']) / 2) / 100,
            'anomaly_type': f"{sensor_type}_anomaly" if is_anomaly else "normal",
            'description': f"Value {value} for {sensor_type} sensor"
        }

detector = SimpleAnomalyDetector()

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-service-simple",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/detect-anomaly")
async def detect_anomaly_endpoint(data: dict):
    result = detector.detect_anomaly(data)
    return {
        **result,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/model-status")
async def model_status():
    return {
        "is_fitted": True,
        "training_samples": len(detector.data_history),
        "model_type": "simple_threshold"
    }

if __name__ == "__main__":
    uvicorn.run(
        "simple_main:app",
        host="0.0.0.0",
        port=5000,
        reload=False,
        log_level="info"
    )