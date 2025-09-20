@echo off
echo Starting Real-Time Data Pipeline...
echo.
echo This will start all services using Docker Compose
echo Make sure Docker Desktop is running!
echo.
pause

echo Cleaning up any existing containers...
docker-compose down -v

echo Building and starting all services...
docker-compose up --build

pause