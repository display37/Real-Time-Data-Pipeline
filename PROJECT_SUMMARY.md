# Real-Time Data Pipeline - Project Summary

## 🎯 Project Overview

This is a **fully modernized, production-ready real-time data pipeline** built with Kafka, AI/ML anomaly detection, and a beautiful React dashboard. The project represents a complete transformation from a basic Kafka setup to a comprehensive, recruiter-attractive portfolio piece.

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────┐    ┌─────────────────┐
│   Data Producer │───▶│     Kafka    │───▶│  Data Consumer  │
│   (Simulated)   │    │   + Zookeeper│    │   + Processing  │
└─────────────────┘    └──────────────┘    └─────────────────┘
                                                      │
                                                      ▼
┌─────────────────┐    ┌──────────────┐    ┌─────────────────┐
│  React Dashboard│◀───│   Backend    │◀───│   AI/ML Service │
│   (Port 3000)   │    │   (Port 8000)│    │  (Anomaly Det.) │
└─────────────────┘    └──────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   PostgreSQL    │
                       │   (Port 5432)   │
                       └─────────────────┘
```

## 🚀 Key Features

### ✅ Real-Time Data Pipeline
- **Kafka Stream Processing**: High-throughput message streaming with Zookeeper
- **Modular Architecture**: Separate services for ingestion, processing, and storage
- **Error Handling**: Comprehensive logging and error recovery mechanisms
- **Environment Configuration**: Flexible deployment across environments

### ✅ AI/ML Integration
- **Real-Time Anomaly Detection**: Using Isolation Forest algorithm
- **Stream Processing**: ML models process data as it flows through Kafka
- **Containerized ML Service**: Isolated, scalable AI processing with FastAPI
- **Groq API Integration**: Leveraging cutting-edge AI models for enhanced processing

### ✅ Modern Dashboard
- **React + Tailwind CSS**: Beautiful, responsive UI with modern design
- **Real-Time Updates**: Live data visualization with WebSocket connections
- **Pipeline Monitoring**: Health status and performance metrics
- **Anomaly Visualization**: Interactive charts and real-time alerts

### ✅ Production-Ready Infrastructure
- **Full Dockerization**: All services containerized with optimized Dockerfiles
- **Database Integration**: PostgreSQL for persistent storage with proper indexing
- **RESTful APIs**: Well-documented endpoints with Swagger/OpenAPI
- **Comprehensive Testing**: Unit and integration tests for critical components

## 📁 Project Structure

```
├── docker-compose.yml          # Main orchestration file
├── docker-compose.prod.yml     # Production configuration
├── docker-compose.test.yml     # Testing configuration
├── setup.sh                    # One-command setup script
├── .env.example               # Environment variables template
├── README.md                  # Comprehensive documentation
├── backend/                   # Node.js/Express API service
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── routes/            # API endpoints
│   │   ├── index.js          # Main application
│   │   └── tests/            # Backend tests
├── frontend/                  # React dashboard
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── pages/            # Dashboard pages
│   │   ├── hooks/            # Custom React hooks
│   │   └── services/         # API services
├── ai-service/                # Python ML service
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── src/
│   │   ├── main.py           # FastAPI application
│   │   └── tests/            # ML service tests
├── kafka-producer/            # Data producer service
│   ├── Dockerfile
│   ├── package.json
│   └── src/
├── kafka-consumer/            # Data consumer service
│   ├── Dockerfile
│   ├── package.json
│   └── src/
├── database/                  # Database initialization
│   └── init.sql
└── tests/                     # Integration tests
```

## 🛠️ Technologies Used

### Backend & Infrastructure
- **Kafka**: Apache Kafka with Zookeeper for message streaming
- **PostgreSQL**: Relational database for data persistence
- **Node.js**: Backend API service with Express.js
- **Python**: AI/ML service with FastAPI
- **Docker**: Full containerization with Docker Compose

### Frontend
- **React**: Modern frontend framework
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Data visualization library
- **WebSocket**: Real-time communication
- **React Hot Toast**: User notifications

### AI/ML
- **Scikit-learn**: Machine learning library for anomaly detection
- **Isolation Forest**: Unsupervised anomaly detection algorithm
- **Groq API**: AI model integration for enhanced processing
- **NumPy/Pandas**: Data processing and manipulation

### DevOps & Testing
- **Docker Compose**: Multi-container orchestration
- **Jest**: JavaScript testing framework
- **Pytest**: Python testing framework
- **Winston**: Structured logging
- **Swagger/OpenAPI**: API documentation

## 🎨 Dashboard Features

### 📊 Real-Time Dashboard
- Live data stream visualization
- Pipeline health monitoring
- Service status indicators
- Real-time anomaly alerts

### 📈 Data Visualization
- Interactive charts and graphs
- Historical data analysis
- Anomaly trend visualization
- Performance metrics

### ⚙️ Configuration
- Adjustable anomaly thresholds
- Notification settings
- Data retention policies
- Service health monitoring

### 🔍 Data Exploration
- Filterable data streams
- Device and sensor management
- Export capabilities
- Advanced search and filtering

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Git

### One-Command Setup
```bash
git clone <your-repo>
cd Real-Time-Data-Pipeline
./setup.sh
```

### Manual Setup
```bash
# Copy environment file
cp env.example .env

# Edit environment variables (add Groq API key)
nano .env

# Start all services
docker-compose up --build
```

### Access Points
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **AI Service**: http://localhost:5000

## 🧪 Testing

```bash
# Run all tests
docker-compose -f docker-compose.test.yml up --build

# Run specific service tests
docker-compose exec backend npm test
docker-compose exec ai-service python -m pytest
```

## 📊 API Endpoints

### Backend API (Port 8000)
- `GET /api/health` - Pipeline health status
- `GET /api/data/stream` - Real-time data stream
- `GET /api/data/processed` - Processed data
- `GET /api/data/devices` - Device list
- `GET /api/data/sensor-types` - Sensor types
- `GET /api/anomalies` - Detected anomalies
- `GET /api/anomalies/stats` - Anomaly statistics
- `GET /api/metrics` - Performance metrics
- `GET /api/metrics/summary` - Metrics summary
- `GET /docs` - API documentation

### AI Service (Port 5000)
- `GET /health` - Service health
- `POST /detect-anomaly` - Anomaly detection
- `GET /model-status` - Model training status
- `WebSocket /ws` - Real-time updates

## 🔧 Configuration

### Environment Variables
```bash
# Database
POSTGRES_DB=realtime_pipeline
POSTGRES_USER=admin
POSTGRES_PASSWORD=admin123

# Kafka
KAFKA_BROKER=kafka:9092
KAFKA_TOPIC_RAW=raw-data
KAFKA_TOPIC_PROCESSED=processed-data
KAFKA_TOPIC_ANOMALIES=anomalies

# AI/ML
GROQ_API_KEY=your-groq-api-key
ANOMALY_THRESHOLD=0.7

# Backend
BACKEND_PORT=8000
NODE_ENV=development
```

## 🚀 Production Deployment

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# With load balancing
docker-compose -f docker-compose.prod.yml -f nginx/docker-compose.nginx.yml up -d
```

## 📈 Performance Features

- **Horizontal Scaling**: Multiple consumer replicas
- **Load Balancing**: Nginx configuration for production
- **Health Checks**: Comprehensive service monitoring
- **Graceful Shutdown**: Proper cleanup and resource management
- **Resource Optimization**: Efficient Docker images and resource usage

## 🎯 Recruiter Appeal

This project demonstrates:

1. **Full-Stack Development**: End-to-end application development
2. **Microservices Architecture**: Modular, scalable design
3. **Real-Time Processing**: Modern streaming data architecture
4. **AI/ML Integration**: Practical machine learning implementation
5. **DevOps Practices**: Containerization, orchestration, and monitoring
6. **Modern UI/UX**: Beautiful, responsive dashboard
7. **Production Readiness**: Comprehensive testing, logging, and documentation

## 🔮 Future Enhancements

- **Stream Processing**: Apache Flink or Kafka Streams integration
- **Advanced ML**: Deep learning models for more sophisticated anomaly detection
- **Data Lake**: Integration with Apache Iceberg or Delta Lake
- **Monitoring**: Prometheus and Grafana integration
- **Security**: Authentication, authorization, and encryption
- **CI/CD**: GitHub Actions or GitLab CI pipeline

## 📝 License

MIT License - Feel free to use this project for your portfolio and learning purposes.

---

**Built with ❤️ for the modern data engineering landscape**


