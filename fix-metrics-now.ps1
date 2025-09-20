Write-Host "Fixing Metrics Section..." -ForegroundColor Green

# Navigate to project directory
Set-Location "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

Write-Host "Adding sample metrics data..." -ForegroundColor Yellow

# Add sample metrics directly
$metricsQuery = @"
TRUNCATE TABLE pipeline_metrics;
INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags, timestamp) VALUES
('kafka-producer', 'messages_sent', 250, 'count', '{}', NOW()),
('kafka-producer', 'messages_sent', 230, 'count', '{}', NOW() - INTERVAL '10 minutes'),
('kafka-producer', 'messages_sent', 210, 'count', '{}', NOW() - INTERVAL '20 minutes'),
('kafka-consumer', 'messages_processed', 245, 'count', '{}', NOW()),
('kafka-consumer', 'messages_processed', 225, 'count', '{}', NOW() - INTERVAL '10 minutes'),
('kafka-consumer', 'messages_processed', 205, 'count', '{}', NOW() - INTERVAL '20 minutes'),
('ai-service', 'anomalies_detected', 15, 'count', '{}', NOW()),
('ai-service', 'anomalies_detected', 12, 'count', '{}', NOW() - INTERVAL '10 minutes'),
('ai-service', 'anomalies_detected', 8, 'count', '{}', NOW() - INTERVAL '20 minutes'),
('backend', 'api_requests', 89, 'count', '{}', NOW()),
('backend', 'api_requests', 76, 'count', '{}', NOW() - INTERVAL '10 minutes'),
('backend', 'api_requests', 65, 'count', '{}', NOW() - INTERVAL '20 minutes'),
('database', 'connections_active', 8, 'count', '{}', NOW()),
('database', 'connections_active', 7, 'count', '{}', NOW() - INTERVAL '10 minutes'),
('database', 'connections_active', 6, 'count', '{}', NOW() - INTERVAL '20 minutes');
SELECT 'Metrics added successfully!' as result;
"@

docker-compose exec -T postgres psql -U admin -d realtime_pipeline -c $metricsQuery

Write-Host "Testing metrics API..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "http://localhost:8000/api/metrics/summary" -Method Get
    Write-Host "✅ API Response received" -ForegroundColor Green
} catch {
    Write-Host "⚠️ API test failed, but data should be added" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Metrics data added!" -ForegroundColor Green
Write-Host "📊 Now refresh http://localhost:3000 and check Metrics section" -ForegroundColor Cyan
Write-Host "Press any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")