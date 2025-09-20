@echo off
echo Adding sample metrics data...

docker-compose exec -T postgres psql -U admin -d realtime_pipeline -c "
-- Clear existing metrics
DELETE FROM pipeline_metrics;

-- Insert sample metrics with recent timestamps
INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags, timestamp) VALUES
('kafka-producer', 'messages_sent', 150, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '1 hour'),
('kafka-producer', 'messages_sent', 200, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '30 minutes'),
('kafka-producer', 'messages_sent', 180, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '15 minutes'),
('kafka-producer', 'messages_sent', 220, 'count', '{\"topic\": \"raw-data\"}', NOW()),

('kafka-consumer', 'messages_processed', 145, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '1 hour'),
('kafka-consumer', 'messages_processed', 195, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '30 minutes'),
('kafka-consumer', 'messages_processed', 175, 'count', '{\"topic\": \"raw-data\"}', NOW() - INTERVAL '15 minutes'),
('kafka-consumer', 'messages_processed', 210, 'count', '{\"topic\": \"raw-data\"}', NOW()),

('ai-service', 'anomalies_detected', 5, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '1 hour'),
('ai-service', 'anomalies_detected', 8, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '30 minutes'),
('ai-service', 'anomalies_detected', 3, 'count', '{\"model\": \"isolation_forest\"}', NOW() - INTERVAL '15 minutes'),
('ai-service', 'anomalies_detected', 12, 'count', '{\"model\": \"isolation_forest\"}', NOW()),

('backend', 'api_requests', 45, 'count', '{\"endpoint\": \"health\"}', NOW() - INTERVAL '1 hour'),
('backend', 'api_requests', 67, 'count', '{\"endpoint\": \"metrics\"}', NOW() - INTERVAL '30 minutes'),
('backend', 'api_requests', 89, 'count', '{\"endpoint\": \"data\"}', NOW() - INTERVAL '15 minutes'),
('backend', 'api_requests', 123, 'count', '{\"endpoint\": \"anomalies\"}', NOW()),

('database', 'connections_active', 3, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '1 hour'),
('database', 'connections_active', 5, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '30 minutes'),
('database', 'connections_active', 4, 'count', '{\"database\": \"realtime_pipeline\"}', NOW() - INTERVAL '15 minutes'),
('database', 'connections_active', 6, 'count', '{\"database\": \"realtime_pipeline\"}', NOW());

SELECT 'Sample metrics added successfully!' as result;
SELECT COUNT(*) as total_metrics FROM pipeline_metrics;
"

echo ✅ Sample metrics added!
echo Now check http://localhost:3000 metrics section
pause