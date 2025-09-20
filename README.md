# Real-Time Data Pipeline with Kafka & AI/ML

A modern, fully Dockerized real-time data pipeline featuring Kafka, AI-powered anomaly detection, and a beautiful React dashboard.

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

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Git

### One-Command Setup
```bash
git clone <your-repo>
cd Real-Time-Data-Pipeline
docker-compose up --build
```

### Access Points
- **Frontend Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 🎯 Features

### Real-Time Data Pipeline
- **Kafka Stream Processing**: High-throughput message streaming
- **Modular Architecture**: Separate services for ingestion, processing, and storage
- **Error Handling**: Comprehensive logging and error recovery
- **Environment Configuration**: Flexible deployment across environments

### AI/ML Integration
- **Anomaly Detection**: Real-time identification of unusual patterns
- **Stream Processing**: ML models process data as it flows through Kafka
- **Containerized ML Service**: Isolated, scalable AI processing

### Modern Dashboard
- **React + Tailwind CSS**: Beautiful, responsive UI
- **Real-Time Updates**: Live data visualization with WebSocket connections
- **Pipeline Monitoring**: Health status and performance metrics
- **Anomaly Visualization**: Interactive charts and alerts

### Production-Ready Infrastructure
- **Full Dockerization**: All services containerized
- **Database Integration**: PostgreSQL for persistent storage
- **RESTful APIs**: Well-documented endpoints
- **Comprehensive Testing**: Unit and integration tests

## 📁 Project Structure

```
├── docker-compose.yml          # Main orchestration file
├── .env.example               # Environment variables template
├── README.md                  # This file
├── backend/                   # Node.js/Express API service
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── middleware/
│   │   └── index.js
├── frontend/                  # React dashboard
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.js
├── ai-service/                # Python ML service
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── src/
│   │   ├── models/
│   │   ├── processors/
│   │   └── main.py
├── kafka-producer/            # Data producer service
│   ├── Dockerfile
│   ├── package.json
│   └── src/
├── kafka-consumer/            # Data consumer service
│   ├── Dockerfile
│   ├── package.json
│   └── src/
└── tests/                     # Test suites
    ├── backend/
    └── ai-service/
```

## 🔧 Development

### Environment Setup
1. Copy `.env.example` to `.env`
2. Modify environment variables as needed
3. Run `docker-compose up --build`

### Adding New Features
1. Modify the appropriate service
2. Update Docker configurations if needed
3. Test with `docker-compose up --build`
4. Update documentation

## 📊 API Endpoints

### Backend API (Port 8000)

- `GET /api/health` - Pipeline health status
- `GET /api/data/stream` - Real-time data stream
- `GET /api/data/anomalies` - Detected anomalies
- `GET /api/metrics` - Performance metrics
- `GET /docs` - API documentation

## 🧪 Testing

```bash
# Run all tests
docker-compose -f docker-compose.test.yml up --build

# Run specific service tests
docker-compose exec backend npm test
docker-compose exec ai-service python -m pytest
```

## 🚀 Deployment

The entire application runs locally using Docker. For production deployment:

1. Configure environment variables
2. Set up external database if needed
3. Use `docker-compose -f docker-compose.prod.yml up -d`

## 📈 Monitoring

- **Application Logs**: `docker-compose logs -f [service-name]`
- **Resource Usage**: `docker stats`
- **Database Access**: Connect to PostgreSQL on port 5432

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.


