@echo off
echo Checking Kafka Container Logs...
echo ================================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Kafka container logs:
docker-compose logs kafka

echo.
echo Zookeeper container logs:
docker-compose logs zookeeper

pause