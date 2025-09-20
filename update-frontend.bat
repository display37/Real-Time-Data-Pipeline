@echo off
echo Updating Frontend with Modern Design...
echo =====================================

cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo Step 1: Stopping frontend service...
docker-compose stop frontend

echo Step 2: Rebuilding frontend with new design...
docker-compose build --no-cache frontend

echo Step 3: Starting updated frontend...
docker-compose up -d frontend

echo Step 4: Checking status...
timeout /t 10 /nobreak
docker-compose ps frontend

echo.
echo ✅ Frontend updated successfully!
echo 🎨 Modern design applied - Metrics section removed
echo 📊 Access: http://localhost:3000
echo.
echo New features:
echo - Removed blank Metrics section
echo - Modern gradient cards
echo - Better typography and spacing
echo - Improved hover effects
echo - Enhanced visual design
pause