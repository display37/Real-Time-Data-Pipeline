-- Create tables for the real-time pipeline

-- Raw data table
CREATE TABLE IF NOT EXISTS raw_data (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    device_id VARCHAR(100),
    sensor_type VARCHAR(50),
    value DECIMAL(10,4),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Processed data table
CREATE TABLE IF NOT EXISTS processed_data (
    id SERIAL PRIMARY KEY,
    raw_data_id INTEGER REFERENCES raw_data(id),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    device_id VARCHAR(100),
    sensor_type VARCHAR(50),
    original_value DECIMAL(10,4),
    processed_value DECIMAL(10,4),
    processing_method VARCHAR(100),
    confidence_score DECIMAL(5,4),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Anomalies table
CREATE TABLE IF NOT EXISTS anomalies (
    id SERIAL PRIMARY KEY,
    raw_data_id INTEGER REFERENCES raw_data(id),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    device_id VARCHAR(100),
    sensor_type VARCHAR(50),
    value DECIMAL(10,4),
    anomaly_type VARCHAR(50),
    anomaly_score DECIMAL(5,4),
    is_anomaly BOOLEAN DEFAULT TRUE,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pipeline metrics table
CREATE TABLE IF NOT EXISTS pipeline_metrics (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    service_name VARCHAR(100),
    metric_name VARCHAR(100),
    metric_value DECIMAL(15,6),
    unit VARCHAR(20),
    tags JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_raw_data_timestamp ON raw_data(timestamp);
CREATE INDEX IF NOT EXISTS idx_raw_data_device_id ON raw_data(device_id);
CREATE INDEX IF NOT EXISTS idx_processed_data_timestamp ON processed_data(timestamp);
CREATE INDEX IF NOT EXISTS idx_processed_data_device_id ON processed_data(device_id);
CREATE INDEX IF NOT EXISTS idx_anomalies_timestamp ON anomalies(timestamp);
CREATE INDEX IF NOT EXISTS idx_anomalies_device_id ON anomalies(device_id);
CREATE INDEX IF NOT EXISTS idx_anomalies_is_anomaly ON anomalies(is_anomaly);
CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_timestamp ON pipeline_metrics(timestamp);
CREATE INDEX IF NOT EXISTS idx_pipeline_metrics_service ON pipeline_metrics(service_name);

-- Insert some initial sample data
INSERT INTO raw_data (device_id, sensor_type, value, metadata) VALUES
('device_001', 'temperature', 23.5, '{"location": "warehouse_a", "floor": 1}'),
('device_002', 'humidity', 65.2, '{"location": "warehouse_a", "floor": 1}'),
('device_003', 'pressure', 1013.25, '{"location": "warehouse_b", "floor": 2}'),
('device_001', 'temperature', 24.1, '{"location": "warehouse_a", "floor": 1}'),
('device_002', 'humidity', 63.8, '{"location": "warehouse_a", "floor": 1}'),
('device_003', 'pressure', 1012.95, '{"location": "warehouse_b", "floor": 2}'),
('device_004', 'vibration', 0.15, '{"location": "machine_room", "equipment": "conveyor_belt"}'),
('device_005', 'noise', 45.3, '{"location": "office_area", "floor": 3}'),
('device_006', 'light', 320.7, '{"location": "office_area", "floor": 3}'),
('device_004', 'vibration', 0.18, '{"location": "machine_room", "equipment": "conveyor_belt"}');

-- Insert initial pipeline metrics
INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags) VALUES
('kafka-producer', 'messages_sent', 10, 'count', '{"topic": "raw-data"}'),
('kafka-consumer', 'messages_processed', 10, 'count', '{"topic": "raw-data"}'),
('ai-service', 'anomalies_detected', 0, 'count', '{"model": "isolation_forest"}'),
('backend', 'api_requests', 0, 'count', '{"endpoint": "health"}'),
('database', 'connections_active', 1, 'count', '{"database": "realtime_pipeline"}');


