@echo off
echo Starting All Services...
echo =======================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Step 1: Stopping any existing services...
docker-compose down -v

echo Step 2: Starting PostgreSQL first...
docker-compose up -d postgres

echo Step 3: Waiting for PostgreSQL to be ready...
timeout /t 20 /nobreak

echo Step 4: Starting all other services...
docker-compose up -d

echo Step 5: Checking service status...
docker-compose ps

echo Step 6: Adding sample metrics data...
timeout /t 10 /nobreak
docker-compose exec -T postgres psql -U admin -d realtime_pipeline -c "INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, timestamp) VALUES ('kafka-producer', 'messages_sent', 250, 'count', NOW()), ('kafka-consumer', 'messages_processed', 245, 'count', NOW()), ('ai-service', 'anomalies_detected', 15, 'count', NOW()), ('backend', 'api_requests', 89, 'count', NOW()), ('database', 'connections_active', 8, 'count', NOW()) ON CONFLICT DO NOTHING;"

echo.
echo ✅ All services should now be running!
echo 📊 Check: http://localhost:3000
pause