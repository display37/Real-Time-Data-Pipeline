@echo off
echo 📊 Populating Metrics Data...
echo ============================

echo Step 1: Adding sample metrics to database...
docker-compose exec -T postgres psql -U admin -d realtime_pipeline -c "
-- Clear old data
TRUNCATE TABLE pipeline_metrics;

-- Insert comprehensive sample data
INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags, timestamp) VALUES
-- Recent data (last hour)
('kafka-producer', 'messages_sent', 250, 'count', '{\"topic\": \"raw-data\"}', NOW()),
('kafka-producer', 'messages_sent', 230, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '10 minutes'),
('kafka-producer', 'messages_sent', 210, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '20 minutes'),
('kafka-producer', 'messages_sent', 190, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '30 minutes'),
('kafka-producer', 'messages_sent', 170, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '40 minutes'),
('kafka-producer', 'messages_sent', 150, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '50 minutes'),

('kafka-consumer', 'messages_processed', 245, 'count', '{\"topic\": \"raw-data\"}', NOW()),
('kafka-consumer', 'messages_processed', 225, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '10 minutes'),
('kafka-consumer', 'messages_processed', 205, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '20 minutes'),
('kafka-consumer', 'messages_processed', 185, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '30 minutes'),
('kafka-consumer', 'messages_processed', 165, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '40 minutes'),
('kafka-consumer', 'messages_processed', 145, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '50 minutes'),

('ai-service', 'anomalies_detected', 15, 'count', '{\"model\": \"isolation_forest\"}', NOW()),
('ai-service', 'anomalies_detected', 12, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '10 minutes'),
('ai-service', 'anomalies_detected', 8, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '20 minutes'),
('ai-service', 'anomalies_detected', 5, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '30 minutes'),
('ai-service', 'anomalies_detected', 3, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '40 minutes'),
('ai-service', 'anomalies_detected', 2, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '50 minutes'),

('backend', 'api_requests', 89, 'count', '{\"endpoint\": \"metrics\"}', NOW()),
('backend', 'api_requests', 76, 'count', '{\"endpoint\": \"health\"}', NOW() - INTERVAL '10 minutes'),
('backend', 'api_requests', 65, 'count', '{\"endpoint\": \"data\"}', NOW() - INTERVAL '20 minutes'),
('backend', 'api_requests', 54, 'count', '{\"endpoint\": \"anomalies\"}', NOW() - INTERVAL '30 minutes'),
('backend', 'api_requests', 43, 'count', '{\"endpoint\": \"metrics\"}', NOW() - INTERVAL '40 minutes'),
('backend', 'api_requests', 32, 'count', '{\"endpoint\": \"health\"}', NOW() - INTERVAL '50 minutes'),

('database', 'connections_active', 8, 'count', '{\"database\": \"realtime_pipeline\"}', NOW()),
('database', 'connections_active', 7, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '10 minutes'),
('database', 'connections_active', 6, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '20 minutes'),
('database', 'connections_active', 5, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '30 minutes'),
('database', 'connections_active', 4, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '40 minutes'),
('database', 'connections_active', 3, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '50 minutes');

SELECT 'Metrics populated successfully!' as status;
SELECT COUNT(*) as total_metrics FROM pipeline_metrics;
"

echo.
echo Step 2: Testing metrics API...
curl -s http://localhost:8000/api/metrics/summary | head -c 200

echo.
echo.
echo ✅ Metrics data populated!
echo 📊 Now refresh http://localhost:3000 and check the Metrics section
echo 🔄 The metrics should now display charts and data
pause