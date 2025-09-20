# 🚀 Localhost Setup Guide - Real-Time Data Pipeline

## 📋 Prerequisites

### 1. Install Docker Desktop
- **Windows**: Download from [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- **macOS**: Download from [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- **Linux**: Follow [Docker installation guide](https://docs.docker.com/engine/install/)

### 2. Install Docker Compose
- Usually comes with Docker Desktop
- Verify with: `docker-compose --version`

### 3. Install Git (Optional)
- Download from [Git website](https://git-scm.com/downloads)

## 🛠️ Step-by-Step Setup

### Step 1: Download/Clone the Project
```bash
# If you have the project files locally, navigate to the directory:
cd C:\Users\muchl\OneDrive\Desktop\Real-Time-Data-Pipeline

# Or if cloning from a repository:
git clone <your-repo-url>
cd Real-Time-Data-Pipeline
```

### Step 2: Create Environment Configuration
```bash
# Copy the environment template
cp env.example .env

# Edit the .env file (optional - works with defaults)
notepad .env
```

**Important**: Add your Groq API key to the `.env` file:
```bash
GROQ_API_KEY=your-actual-groq-api-key-here
```

### Step 3: Create Required Directories
```bash
# Create log directories
mkdir -p kafka-producer/logs
mkdir -p kafka-consumer/logs
mkdir -p ai-service/logs
mkdir -p backend/logs
```

### Step 4: Start All Services
```bash
# Build and start all services
docker-compose up --build -d
```

### Step 5: Wait for Services to Start
```bash
# Wait about 30-60 seconds for all services to be ready
# Check service status
docker-compose ps
```

### Step 6: Verify Services are Running
You should see all services with "Up" status:
- postgres
- zookeeper
- kafka
- kafka-producer
- kafka-consumer
- ai-service
- backend
- frontend

## 🌐 Access Your Application

### Frontend Dashboard
- **URL**: http://localhost:3000
- **Features**: Real-time data visualization, anomaly monitoring, pipeline health

### Backend API
- **URL**: http://localhost:8000
- **Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/health

### AI Service
- **URL**: http://localhost:5000
- **Health Check**: http://localhost:5000/health

## 🔧 Troubleshooting

### Check Service Logs
```bash
# View logs for specific service
docker-compose logs -f backend
docker-compose logs -f kafka
docker-compose logs -f postgres

# View all logs
docker-compose logs -f
```

### Restart Services
```bash
# Restart specific service
docker-compose restart backend

# Restart all services
docker-compose restart

# Rebuild and restart
docker-compose up --build -d
```

### Stop Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes (clears database)
docker-compose down -v
```

## 📊 What You'll See

### 1. Dashboard Features
- **Real-time data stream** from simulated sensors
- **Anomaly detection** with AI/ML processing
- **Pipeline health** monitoring
- **Interactive charts** and metrics

### 2. Data Flow
1. **Producer** generates sensor data (temperature, humidity, pressure, etc.)
2. **Kafka** streams the data in real-time
3. **Consumer** processes and validates data
4. **AI Service** detects anomalies using machine learning
5. **Backend** stores data and serves API requests
6. **Frontend** displays real-time dashboard

## 🎯 Quick Commands Reference

```bash
# Start everything
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop everything
docker-compose down

# Restart everything
docker-compose restart

# Check status
docker-compose ps

# Rebuild specific service
docker-compose up --build -d backend
```

## 🚨 Common Issues & Solutions

### Issue: Port Already in Use
**Solution**: Stop other services using ports 3000, 8000, 5000, 5432, 9092
```bash
# Find what's using the port
netstat -ano | findstr :3000

# Kill the process (Windows)
taskkill /PID <process_id> /F
```

### Issue: Docker Not Running
**Solution**: Start Docker Desktop application

### Issue: Services Not Starting
**Solution**: Check logs and ensure Docker has enough resources
```bash
docker-compose logs -f
```

### Issue: Database Connection Failed
**Solution**: Wait longer for PostgreSQL to initialize (up to 2 minutes)

## 🎉 Success Indicators

You'll know everything is working when:
- ✅ All services show "Up" status in `docker-compose ps`
- ✅ Frontend loads at http://localhost:3000
- ✅ Dashboard shows real-time data updates
- ✅ API documentation loads at http://localhost:8000/docs
- ✅ No error messages in the logs

## 📱 Next Steps

1. **Explore the Dashboard**: Navigate through different pages
2. **Monitor Data Flow**: Watch real-time sensor data
3. **Check Anomalies**: Look for AI-detected anomalies
4. **View Metrics**: Monitor pipeline performance
5. **Configure Settings**: Adjust anomaly thresholds and notifications

Happy streaming! 🎊


