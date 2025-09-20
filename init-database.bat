@echo off
echo Initializing database with sample data...

echo Waiting for PostgreSQL to start...
timeout /t 10 /nobreak

echo Connecting to database and running initialization...
docker-compose exec postgres psql -U admin -d realtime_pipeline -c "
-- Insert sample data if tables are empty
INSERT INTO raw_data (device_id, sensor_type, value, metadata) 
SELECT * FROM (VALUES
  ('device_001', 'temperature', 23.5, '{\"location\": \"warehouse_a\"}'),
  ('device_002', 'humidity', 65.2, '{\"location\": \"warehouse_a\"}'),
  ('device_003', 'pressure', 1013.25, '{\"location\": \"warehouse_b\"}'),
  ('device_004', 'vibration', 0.15, '{\"location\": \"machine_room\"}'),
  ('device_005', 'noise', 45.3, '{\"location\": \"office_area\"}')
) AS v(device_id, sensor_type, value, metadata)
WHERE NOT EXISTS (SELECT 1 FROM raw_data LIMIT 1);

-- Insert sample metrics
INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags)
SELECT * FROM (VALUES
  ('ai-service', 'anomalies_detected', 5, 'count', '{}'),
  ('backend', 'api_requests', 100, 'count', '{}'),
  ('database', 'connections_active', 3, 'count', '{}')
) AS v(service_name, metric_name, metric_value, unit, tags)
WHERE NOT EXISTS (SELECT 1 FROM pipeline_metrics WHERE service_name = 'ai-service' LIMIT 1);
"

echo Database initialized successfully!
pause