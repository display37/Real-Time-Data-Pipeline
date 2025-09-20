@echo off
echo Fixing Database and AI Service Issues...
echo =====================================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Step 1: Stopping all services...
docker-compose down -v

echo Step 2: Starting database first...
docker-compose up -d postgres

echo Step 3: Waiting for database to be ready...
timeout /t 20 /nobreak

echo Step 4: Starting AI service...
docker-compose up -d ai-service

echo Step 5: Starting backend...
docker-compose up -d backend

echo Step 6: Starting frontend...
docker-compose up -d frontend

echo Step 7: Waiting for all services...
timeout /t 30 /nobreak

echo Step 8: Checking service status...
docker-compose ps

echo Step 9: Testing connections...
echo Testing AI Service:
curl -s http://localhost:5000/health

echo.
echo Testing Backend:
curl -s http://localhost:8000/api/health

echo.
echo Step 10: Initializing database with sample data...
docker-compose exec -T postgres psql -U admin -d realtime_pipeline -c "INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit) VALUES ('ai-service', 'status', 1, 'active'), ('backend', 'status', 1, 'active') ON CONFLICT DO NOTHING;"

echo.
echo ✅ Fix complete! 
echo.
echo Access your application:
echo - Frontend: http://localhost:3000
echo - Backend: http://localhost:8000
echo - AI Service: http://localhost:5000
echo.
pause