@echo off
echo 🚀 Starting Complete Real-Time Data Pipeline...
echo ===============================================
echo Services: Kafka + Zookeeper + AI/ML + Backend + Frontend + Database
echo.

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Step 1: Cleaning up previous containers...
docker-compose -f docker-compose.complete.yml down -v
docker system prune -f

echo Step 2: Starting Zookeeper first...
docker-compose -f docker-compose.complete.yml up -d zookeeper
echo Waiting for Zookeeper to be ready...
timeout /t 15 /nobreak

echo Step 3: Starting Kafka...
docker-compose -f docker-compose.complete.yml up -d kafka
echo Waiting for Kafka to be ready...
timeout /t 20 /nobreak

echo Step 4: Starting PostgreSQL...
docker-compose -f docker-compose.complete.yml up -d postgres
echo Waiting for PostgreSQL to be ready...
timeout /t 15 /nobreak

echo Step 5: Starting Kafka Producer...
docker-compose -f docker-compose.complete.yml up -d kafka-producer

echo Step 6: Starting Kafka Consumer...
docker-compose -f docker-compose.complete.yml up -d kafka-consumer

echo Step 7: Starting AI/ML Service...
docker-compose -f docker-compose.complete.yml up -d ai-service

echo Step 8: Starting Backend API...
docker-compose -f docker-compose.complete.yml up -d backend

echo Step 9: Starting Frontend...
docker-compose -f docker-compose.complete.yml up -d frontend

echo Step 10: Waiting for all services to stabilize...
timeout /t 30 /nobreak

echo Step 11: Checking service status...
docker-compose -f docker-compose.complete.yml ps

echo.
echo ✅ Complete Pipeline Started!
echo.
echo 📊 Services Running:
echo    • Zookeeper: Port 2181
echo    • Kafka: Port 9092
echo    • PostgreSQL: Port 5432
echo    • Kafka Producer: Generating data
echo    • Kafka Consumer: Processing data
echo    • AI/ML Service: Port 5000 (Anomaly Detection)
echo    • Backend API: Port 8000
echo    • Frontend Dashboard: Port 3000
echo.
echo 🌐 Access Points:
echo    • Frontend: http://localhost:3000
echo    • Backend API: http://localhost:8000
echo    • AI Service: http://localhost:5000
echo.
echo 📈 Real-time Data Flow:
echo    Producer → Kafka → Consumer → AI/ML → Database → Backend → Frontend
echo.
pause