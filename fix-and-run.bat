@echo off
echo 🚀 Starting Real-Time Data Pipeline Setup...
echo ==========================================

echo 📁 Navigating to project directory...
cd /d "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"

echo 🧹 Cleaning up previous builds...
docker-compose down

echo 🔨 Building and starting all services...
docker-compose up --build -d

echo ⏳ Waiting for services to start (60 seconds)...
timeout /t 60 /nobreak

echo 🏥 Checking service status...
docker-compose ps

echo.
echo 🎉 Setup complete! Your Real-Time Data Pipeline is now running.
echo.
echo 📊 Access Points:
echo    • Frontend Dashboard: http://localhost:3000
echo    • Backend API: http://localhost:8000
echo    • API Documentation: http://localhost:8000/docs
echo    • AI Service: http://localhost:5000
echo.
echo 🔧 Management Commands:
echo    • View logs: docker-compose logs -f
echo    • Stop services: docker-compose down
echo    • Restart services: docker-compose restart
echo.
echo 📚 Next Steps:
echo    1. Open http://localhost:3000 to see the dashboard
echo    2. Check the API documentation at http://localhost:8000/docs
echo    3. Monitor the pipeline health in the dashboard
echo.
echo Happy streaming! 🎊
pause