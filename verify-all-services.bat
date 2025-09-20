@echo off
echo 🔍 Verifying All Services...
echo ===========================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Checking service status...
docker-compose -f docker-compose.complete.yml ps

echo.
echo Testing service endpoints...

echo 1. Testing Zookeeper...
docker-compose -f docker-compose.complete.yml exec zookeeper echo "Zookeeper is running"

echo 2. Testing Kafka...
docker-compose -f docker-compose.complete.yml exec kafka kafka-topics --list --bootstrap-server localhost:9092

echo 3. Testing PostgreSQL...
docker-compose -f docker-compose.complete.yml exec postgres pg_isready -U admin -d realtime_pipeline

echo 4. Testing Backend API...
curl -s http://localhost:8000/api/health

echo 5. Testing AI Service...
curl -s http://localhost:5000/health

echo 6. Testing Frontend...
curl -s -o nul -w "Status: %%{http_code}" http://localhost:3000

echo.
echo 📊 Data Flow Test...
echo Checking recent data in database...
docker-compose -f docker-compose.complete.yml exec -T postgres psql -U admin -d realtime_pipeline -c "SELECT COUNT(*) as total_records FROM raw_data;"

echo.
echo ✅ Service verification complete!
pause