# 🚀 Quick Start Guide

## Prerequisites
1. **Docker Desktop** - Download from https://www.docker.com/products/docker-desktop/
2. **8GB+ RAM** recommended
3. **Windows 10/11** with WSL2 enabled

## Step-by-Step Setup

### Method 1: Using Batch File (Easiest)
1. Open the project folder
2. Double-click `start.bat`
3. Wait for all services to start (5-10 minutes first time)

### Method 2: Using Command Line
1. Open Command Prompt or PowerShell
2. Navigate to project directory:
   ```cmd
   cd "C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline"
   ```
3. Run the following commands:
   ```cmd
   docker-compose down -v
   docker-compose up --build
   ```

## Access Points
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## Troubleshooting

### If Docker fails to start:
1. Make sure Docker Desktop is running
2. Enable WSL2 integration in Docker Desktop settings
3. Restart Docker Desktop

### If ports are already in use:
```cmd
# Stop any existing containers
docker-compose down -v

# Check what's using the ports
netstat -ano | findstr :3000
netstat -ano | findstr :8000
netstat -ano | findstr :9092
```

### If build fails:
```cmd
# Clean Docker cache
docker system prune -a
docker-compose build --no-cache
```

## What You'll See
1. **Terminal logs** showing all services starting
2. **Frontend** at localhost:3000 with real-time dashboard
3. **Backend API** at localhost:8000 with data endpoints
4. **Live data streaming** and anomaly detection

## Stopping the Application
Press `Ctrl+C` in the terminal or close the command window.

To completely clean up:
```cmd
docker-compose down -v
docker system prune
```