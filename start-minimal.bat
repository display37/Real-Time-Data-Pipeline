@echo off
echo Starting Minimal Real-Time Pipeline (No Kafka)...

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Cleaning up...
docker-compose -f docker-compose.minimal.yml down -v

echo Starting core services...
docker-compose -f docker-compose.minimal.yml up --build

echo.
echo Access at:
echo - Frontend: http://localhost:3000
echo - Backend: http://localhost:8000
echo - AI Service: http://localhost:5000
pause