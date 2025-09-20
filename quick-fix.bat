@echo off
echo Fixing AI Service and restarting...

echo Stopping containers...
docker-compose down

echo Rebuilding AI service...
docker-compose build ai-service

echo Starting all services...
docker-compose up -d

echo Checking status...
timeout /t 10 /nobreak
docker-compose ps

echo.
echo AI Service should now be running without Kafka timeout errors!
echo Check http://localhost:5000/health to verify
pause