# 🚀 Step-by-Step Commands to Run the Project

## Prerequisites Check
1. **Docker Desktop** must be installed and running
2. Open Command Prompt or PowerShell as Administrator

## Step 1: Navigate to Project Directory
```cmd
cd "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"
```

## Step 2: Clean Any Existing Containers
```cmd
docker-compose down -v
docker system prune -f
```

## Step 3: Use the Simple Docker Compose (Recommended)
```cmd
docker-compose -f docker-compose.simple.yml up --build
```

**OR** if you want to use the full version:
```cmd
docker-compose up --build
```

## Step 4: Wait for All Services to Start
You should see logs from all services. Wait until you see:
- ✅ Kafka broker started
- ✅ PostgreSQL ready to accept connections
- ✅ Backend API server running on port 8000
- ✅ Frontend server running on port 3000

## Step 5: Access the Application
Open your web browser and go to:
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs (if available)

## Troubleshooting Commands

### If you get port conflicts:
```cmd
# Check what's using the ports
netstat -ano | findstr :3000
netstat -ano | findstr :8000
netstat -ano | findstr :9092
netstat -ano | findstr :5432

# Kill processes if needed (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### If Docker build fails:
```cmd
# Clean everything and rebuild
docker-compose down -v
docker system prune -a -f
docker-compose -f docker-compose.simple.yml build --no-cache
docker-compose -f docker-compose.simple.yml up
```

### If services don't start properly:
```cmd
# Check individual service logs
docker-compose logs kafka-producer
docker-compose logs kafka-consumer
docker-compose logs backend
docker-compose logs frontend
```

### To stop the application:
Press `Ctrl+C` in the terminal, then run:
```cmd
docker-compose down
```

### To completely clean up:
```cmd
docker-compose down -v
docker system prune -a
docker volume prune
```

## Expected Behavior
1. **Terminal**: You'll see logs from all services
2. **Frontend (localhost:3000)**: React dashboard with real-time data
3. **Backend (localhost:8000)**: API endpoints responding
4. **Data Flow**: Producer → Kafka → Consumer → AI Service → Database → Backend → Frontend

## Quick Test Commands
```cmd
# Test if Kafka is working
docker-compose exec kafka kafka-topics --list --bootstrap-server localhost:9092

# Test if PostgreSQL is working
docker-compose exec postgres psql -U admin -d realtime_pipeline -c "\dt"

# Test backend API
curl http://localhost:8000/api/health
```

## If Everything Fails
Use the batch file for automated setup:
```cmd
start.bat
```