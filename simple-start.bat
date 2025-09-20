@echo off
echo Fixing Docker build issues and starting services...

echo Step 1: Clean everything
docker-compose down -v
docker system prune -f

echo Step 2: Build services one by one
docker-compose build --no-cache kafka-producer
docker-compose build --no-cache kafka-consumer  
docker-compose build --no-cache ai-service
docker-compose build --no-cache backend
docker-compose build --no-cache frontend

echo Step 3: Start services
docker-compose up -d

echo Step 4: Check status
timeout /t 15 /nobreak
docker-compose ps

echo.
echo Services should be running at:
echo - Frontend: http://localhost:3000
echo - Backend: http://localhost:8000
echo - AI Service: http://localhost:5000
pause