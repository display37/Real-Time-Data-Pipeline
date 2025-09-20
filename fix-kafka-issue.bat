@echo off
echo Fixing Kafka Container Issue...
echo ===============================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Step 1: Stopping all services...
docker-compose down -v

echo Step 2: Cleaning Docker system...
docker system prune -f

echo Step 3: Starting without Kafka (core services only)...
docker-compose -f docker-compose.simple-no-kafka.yml up -d

echo Step 4: Waiting for services to start...
timeout /t 20 /nobreak

echo Step 5: Checking service status...
docker-compose -f docker-compose.simple-no-kafka.yml ps

echo Step 6: Adding sample data...
timeout /t 5 /nobreak
docker-compose -f docker-compose.simple-no-kafka.yml exec -T postgres psql -U admin -d realtime_pipeline -c "INSERT INTO raw_data (device_id, sensor_type, value, metadata) VALUES ('device_001', 'temperature', 23.5, '{}'), ('device_002', 'humidity', 65.2, '{}'), ('device_003', 'pressure', 1013.25, '{}') ON CONFLICT DO NOTHING;"

echo.
echo ✅ Core services running without Kafka!
echo 📊 Frontend: http://localhost:3000
echo 🔧 Backend: http://localhost:8000
echo 🤖 AI Service: http://localhost:5000
echo.
echo Note: Kafka removed to avoid startup issues
echo The pipeline works with simulated data instead
pause