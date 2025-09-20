import asyncio
import json
import os
import sys
import time
from datetime import datetime
from typing import Dict, List, Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from kafka import KafkaConsumer, KafkaProducer
from loguru import logger
from psycopg2 import pool
from pydantic import BaseModel
import uvicorn

# Configure logging
logger.remove()
logger.add(sys.stdout, level="INFO", format="{time} | {level} | {message}")
logger.add("logs/ai_service.log", rotation="10 MB", level="DEBUG")

# Environment variables
KAFKA_BROKER = os.getenv("KAFKA_BROKER", "kafka:29092")
KAFKA_TOPIC_PROCESSED = os.getenv("KAFKA_TOPIC_PROCESSED", "processed-data")
KAFKA_TOPIC_ANOMALIES = os.getenv("KAFKA_TOPIC_ANOMALIES", "anomalies")
POSTGRES_HOST = os.getenv("POSTGRES_HOST", "postgres")
POSTGRES_DB = os.getenv("POSTGRES_DB", "realtime_pipeline")
POSTGRES_USER = os.getenv("POSTGRES_USER", "admin")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "admin123")
ANOMALY_THRESHOLD = float(os.getenv("ANOMALY_THRESHOLD", "0.7"))
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama3-8b-8192")

# Initialize FastAPI app
app = FastAPI(title="AI/ML Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection pool
db_pool = None

# Groq client
groq_client = None
if GROQ_API_KEY:
    groq_client = Groq(api_key=GROQ_API_KEY)

# Kafka consumers and producers
kafka_consumer = None
kafka_producer = None

# WebSocket connections
websocket_connections: List[WebSocket] = []

# Data models
class AnomalyDetectionRequest(BaseModel):
    data: Dict
    threshold: Optional[float] = ANOMALY_THRESHOLD

class AnomalyResponse(BaseModel):
    is_anomaly: bool
    anomaly_score: float
    anomaly_type: str
    description: str
    timestamp: str

# Initialize database connection
def init_database():
    global db_pool
    
    max_retries = 10
    retry_delay = 5
    
    for attempt in range(max_retries):
        try:
            db_pool = pool.ThreadedConnectionPool(
                1, 20,
                host=POSTGRES_HOST,
                database=POSTGRES_DB,
                user=POSTGRES_USER,
                password=POSTGRES_PASSWORD
            )
            logger.info("Database connection pool initialized")
            return
            
        except Exception as e:
            logger.warning(f"Database initialization attempt {attempt + 1} failed: {e}")
            if attempt < max_retries - 1:
                logger.info(f"Retrying in {retry_delay} seconds...")
                time.sleep(retry_delay)
            else:
                logger.error(f"Failed to initialize database after {max_retries} attempts")
                raise

# Initialize Kafka connections
def init_kafka():
    global kafka_consumer, kafka_producer
    
    max_retries = 10
    retry_delay = 5
    
    for attempt in range(max_retries):
        try:
            kafka_consumer = KafkaConsumer(
                KAFKA_TOPIC_PROCESSED,
                bootstrap_servers=[KAFKA_BROKER],
                value_deserializer=lambda x: json.loads(x.decode('utf-8')),
                group_id='ai-service-consumer',
                auto_offset_reset='latest',
                request_timeout_ms=30000,
                session_timeout_ms=6000,
                heartbeat_interval_ms=3000,
                retry_backoff_ms=1000,
                consumer_timeout_ms=1000
            )
            
            kafka_producer = KafkaProducer(
                bootstrap_servers=[KAFKA_BROKER],
                value_serializer=lambda x: json.dumps(x).encode('utf-8'),
                request_timeout_ms=30000,
                retry_backoff_ms=1000,
                acks='all',
                retries=3
            )
            
            logger.info("Kafka connections initialized")
            return
            
        except Exception as e:
            logger.warning(f"Kafka initialization attempt {attempt + 1} failed: {e}")
            if attempt < max_retries - 1:
                logger.info(f"Retrying in {retry_delay} seconds...")
                time.sleep(retry_delay)
            else:
                logger.error(f"Failed to initialize Kafka after {max_retries} attempts")
                raise

# Anomaly detection using Isolation Forest
class AnomalyDetector:
    def __init__(self):
        from sklearn.ensemble import IsolationForest
        self.model = IsolationForest(contamination=0.1, random_state=42)
        self.is_fitted = False
        self.data_history = []
        
    def add_data_point(self, data_point):
        """Add a data point to the history for training"""
        self.data_history.append(data_point)
        
        # Keep only last 1000 data points
        if len(self.data_history) > 1000:
            self.data_history = self.data_history[-1000:]
            
        # Retrain model every 100 new points
        if len(self.data_history) >= 100 and len(self.data_history) % 100 == 0:
            self.retrain_model()
    
    def retrain_model(self):
        """Retrain the anomaly detection model"""
        try:
            if len(self.data_history) < 50:
                return
                
            # Convert to DataFrame
            df = pd.DataFrame(self.data_history)
            
            # Select numerical features
            numerical_features = ['value']
            if 'fahrenheit' in df.columns:
                numerical_features.append('fahrenheit')
            if 'psi' in df.columns:
                numerical_features.append('psi')
            if 'rms_vibration' in df.columns:
                numerical_features.append('rms_vibration')
                
            X = df[numerical_features].fillna(0)
            
            # Train the model
            self.model.fit(X)
            self.is_fitted = True
            
            logger.info(f"Model retrained with {len(self.data_history)} data points")
            
        except Exception as e:
            logger.error(f"Model training error: {e}")
    
    def detect_anomaly(self, data_point):
        """Detect anomaly in a data point"""
        try:
            if not self.is_fitted or len(self.data_history) < 50:
                return {
                    'is_anomaly': False,
                    'anomaly_score': 0.0,
                    'anomaly_type': 'insufficient_data',
                    'description': 'Model not yet trained with sufficient data'
                }
            
            # Prepare features
            features = [data_point.get('value', 0)]
            if 'fahrenheit' in data_point:
                features.append(data_point['fahrenheit'])
            if 'psi' in data_point:
                features.append(data_point['psi'])
            if 'rms_vibration' in data_point:
                features.append(data_point['rms_vibration'])
            
            # Pad features if needed
            while len(features) < 4:
                features.append(0)
            
            X = np.array(features).reshape(1, -1)
            
            # Predict anomaly
            anomaly_score = self.model.decision_function(X)[0]
            is_anomaly = self.model.predict(X)[0] == -1
            
            # Determine anomaly type based on sensor type and value
            anomaly_type = self._classify_anomaly_type(data_point, anomaly_score)
            description = self._generate_anomaly_description(data_point, anomaly_type, anomaly_score)
            
            return {
                'is_anomaly': bool(is_anomaly),
                'anomaly_score': float(abs(anomaly_score)),
                'anomaly_type': anomaly_type,
                'description': description
            }
            
        except Exception as e:
            logger.error(f"Anomaly detection error: {e}")
            return {
                'is_anomaly': False,
                'anomaly_score': 0.0,
                'anomaly_type': 'error',
                'description': f'Error in anomaly detection: {str(e)}'
            }
    
    def _classify_anomaly_type(self, data_point, score):
        """Classify the type of anomaly"""
        sensor_type = data_point.get('sensor_type', 'unknown')
        value = data_point.get('value', 0)
        
        if sensor_type == 'temperature':
            if value > 35:
                return 'temperature_high'
            elif value < 5:
                return 'temperature_low'
            else:
                return 'temperature_anomaly'
                
        elif sensor_type == 'humidity':
            if value > 80:
                return 'humidity_high'
            elif value < 20:
                return 'humidity_low'
            else:
                return 'humidity_anomaly'
                
        elif sensor_type == 'pressure':
            if value > 1020:
                return 'pressure_high'
            elif value < 990:
                return 'pressure_low'
            else:
                return 'pressure_anomaly'
                
        elif sensor_type == 'vibration':
            if value > 0.3:
                return 'vibration_high'
            else:
                return 'vibration_anomaly'
                
        elif sensor_type == 'noise':
            if value > 60:
                return 'noise_high'
            else:
                return 'noise_anomaly'
                
        else:
            return 'unknown_anomaly'
    
    def _generate_anomaly_description(self, data_point, anomaly_type, score):
        """Generate a description for the anomaly"""
        sensor_type = data_point.get('sensor_type', 'unknown')
        value = data_point.get('value', 0)
        device_id = data_point.get('device_id', 'unknown')
        
        descriptions = {
            'temperature_high': f"High temperature detected on {device_id}: {value}°C",
            'temperature_low': f"Low temperature detected on {device_id}: {value}°C",
            'temperature_anomaly': f"Temperature anomaly on {device_id}: {value}°C",
            'humidity_high': f"High humidity detected on {device_id}: {value}%",
            'humidity_low': f"Low humidity detected on {device_id}: {value}%",
            'humidity_anomaly': f"Humidity anomaly on {device_id}: {value}%",
            'pressure_high': f"High pressure detected on {device_id}: {value} hPa",
            'pressure_low': f"Low pressure detected on {device_id}: {value} hPa",
            'pressure_anomaly': f"Pressure anomaly on {device_id}: {value} hPa",
            'vibration_high': f"High vibration detected on {device_id}: {value} g",
            'vibration_anomaly': f"Vibration anomaly on {device_id}: {value} g",
            'noise_high': f"High noise level detected on {device_id}: {value} dB",
            'noise_anomaly': f"Noise anomaly on {device_id}: {value} dB",
            'unknown_anomaly': f"Unknown anomaly detected on {device_id} for {sensor_type}"
        }
        
        return descriptions.get(anomaly_type, f"Anomaly detected on {device_id}")

# Initialize anomaly detector
anomaly_detector = AnomalyDetector()

# Store anomaly in database
def store_anomaly(data, anomaly_result):
    try:
        conn = db_pool.getconn()
        cursor = conn.cursor()
        
        query = """
            INSERT INTO anomalies (
                raw_data_id, timestamp, device_id, sensor_type, value,
                anomaly_type, anomaly_score, is_anomaly, description, metadata
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id
        """
        
        values = (
            data.get('db_id'),
            datetime.now(),
            data.get('device_id'),
            data.get('sensor_type'),
            data.get('value'),
            anomaly_result['anomaly_type'],
            anomaly_result['anomaly_score'],
            anomaly_result['is_anomaly'],
            anomaly_result['description'],
            json.dumps(data.get('metadata', {}))
        )
        
        cursor.execute(query, values)
        anomaly_id = cursor.fetchone()[0]
        conn.commit()
        
        db_pool.putconn(conn)
        
        logger.info(f"Anomaly stored in database: {anomaly_id}")
        return anomaly_id
        
    except Exception as e:
        logger.error(f"Database storage error: {e}")
        if 'conn' in locals():
            db_pool.putconn(conn)
        raise

# Send anomaly to Kafka
def send_anomaly_to_kafka(data, anomaly_result):
    try:
        anomaly_message = {
            'timestamp': datetime.now().isoformat(),
            'device_id': data.get('device_id'),
            'sensor_type': data.get('sensor_type'),
            'value': data.get('value'),
            'anomaly_result': anomaly_result,
            'original_data': data
        }
        
        kafka_producer.send(KAFKA_TOPIC_ANOMALIES, anomaly_message)
        kafka_producer.flush()
        
        logger.info(f"Anomaly sent to Kafka: {data.get('device_id')}")
        
    except Exception as e:
        logger.error(f"Kafka send error: {e}")
        raise

# Update pipeline metrics
def update_metrics():
    try:
        conn = db_pool.getconn()
        cursor = conn.cursor()
        
        query = """
            INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT DO NOTHING
        """
        
        values = (
            'ai-service',
            'anomalies_detected',
            1,
            'count',
            json.dumps({'model': 'isolation_forest'})
        )
        
        cursor.execute(query, values)
        conn.commit()
        
        db_pool.putconn(conn)
        
    except Exception as e:
        logger.error(f"Metrics update error: {e}")
        if 'conn' in locals():
            db_pool.putconn(conn)

# Broadcast to WebSocket connections
async def broadcast_to_websockets(message):
    if websocket_connections:
        disconnected = []
        for websocket in websocket_connections:
            try:
                await websocket.send_text(json.dumps(message))
            except:
                disconnected.append(websocket)
        
        # Remove disconnected websockets
        for ws in disconnected:
            websocket_connections.remove(ws)

# Kafka consumer task
async def consume_messages():
    logger.info("Starting Kafka consumer...")
    
    while True:
        try:
            message_pack = kafka_consumer.poll(timeout_ms=1000)
            if not message_pack:
                await asyncio.sleep(0.1)
                continue
                
            for topic_partition, messages in message_pack.items():
                for message in messages:
                    try:
                        data = message.value
                        logger.info(f"Processing message: {data.get('device_id')} - {data.get('sensor_type')}")
            
            # Add to anomaly detector training data
            anomaly_detector.add_data_point(data)
            
            # Detect anomalies
            anomaly_result = anomaly_detector.detect_anomaly(data)
            
            # If anomaly detected, store and send
            if anomaly_result['is_anomaly']:
                store_anomaly(data, anomaly_result)
                send_anomaly_to_kafka(data, anomaly_result)
                update_metrics()
                
                # Broadcast to WebSocket clients
                await broadcast_to_websockets({
                    'type': 'anomaly',
                    'data': {
                        'device_id': data.get('device_id'),
                        'sensor_type': data.get('sensor_type'),
                        'value': data.get('value'),
                        'anomaly_result': anomaly_result,
                        'timestamp': datetime.now().isoformat()
                    }
                })
            
            # Always broadcast processed data
            await broadcast_to_websockets({
                'type': 'processed_data',
                'data': {
                    'device_id': data.get('device_id'),
                    'sensor_type': data.get('sensor_type'),
                    'value': data.get('value'),
                    'anomaly_result': anomaly_result,
                    'timestamp': datetime.now().isoformat()
                }
            })
                    except Exception as e:
                        logger.error(f"Message processing error: {e}")
                        
        except Exception as e:
            logger.error(f"Kafka consumer error: {e}")
            await asyncio.sleep(5)  # Wait before retrying

# API Endpoints
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "ai-service",
        "timestamp": datetime.now().isoformat(),
        "uptime": "running"
    }

@app.post("/detect-anomaly", response_model=AnomalyResponse)
async def detect_anomaly_endpoint(request: AnomalyDetectionRequest):
    try:
        anomaly_result = anomaly_detector.detect_anomaly(request.data)
        
        return AnomalyResponse(
            is_anomaly=anomaly_result['is_anomaly'],
            anomaly_score=anomaly_result['anomaly_score'],
            anomaly_type=anomaly_result['anomaly_type'],
            description=anomaly_result['description'],
            timestamp=datetime.now().isoformat()
        )
        
    except Exception as e:
        logger.error(f"Anomaly detection endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/model-status")
async def model_status():
    return {
        "is_fitted": anomaly_detector.is_fitted,
        "training_samples": len(anomaly_detector.data_history),
        "last_training": "recent" if anomaly_detector.is_fitted else "never"
    }

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    websocket_connections.append(websocket)
    
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        websocket_connections.remove(websocket)
        logger.info("WebSocket disconnected")

# Startup event
@app.on_event("startup")
async def startup_event():
    logger.info("Starting AI/ML Service...")
    
    try:
        init_database()
        init_kafka()
        
        # Start Kafka consumer in background
        asyncio.create_task(consume_messages())
        
        logger.info("AI/ML Service started successfully")
        
    except Exception as e:
        logger.error(f"Startup error: {e}")
        raise

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down AI/ML Service...")
    
    try:
        if kafka_consumer:
            kafka_consumer.close()
        if kafka_producer:
            kafka_producer.close()
        if db_pool:
            db_pool.closeall()
        
        logger.info("AI/ML Service shut down successfully")
        
    except Exception as e:
        logger.error(f"Shutdown error: {e}")

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=5000,
        reload=False,
        log_level="info"
    )


