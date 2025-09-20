@echo off
echo Testing All Services...
echo ======================

echo Testing Database Connection:
docker-compose exec postgres pg_isready -U admin -d realtime_pipeline
if %errorlevel% equ 0 (
    echo ✅ Database: OK
) else (
    echo ❌ Database: FAILED
)

echo.
echo Testing AI Service:
curl -s -o nul -w "%%{http_code}" http://localhost:5000/health
if %errorlevel% equ 0 (
    echo ✅ AI Service: OK
) else (
    echo ❌ AI Service: FAILED
)

echo.
echo Testing Backend API:
curl -s -o nul -w "%%{http_code}" http://localhost:8000/api/health
if %errorlevel% equ 0 (
    echo ✅ Backend: OK
) else (
    echo ❌ Backend: FAILED
)

echo.
echo Testing Frontend:
curl -s -o nul -w "%%{http_code}" http://localhost:3000
if %errorlevel% equ 0 (
    echo ✅ Frontend: OK
) else (
    echo ❌ Frontend: FAILED
)

echo.
echo Service Status:
docker-compose ps

pause