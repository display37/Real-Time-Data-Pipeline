#!/bin/bash

# Real-Time Data Pipeline Setup Script
# This script helps set up the entire pipeline with one command

set -e

echo "🚀 Setting up Real-Time Data Pipeline with Kafka & AI/ML"
echo "========================================================"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating environment file from template..."
    cp env.example .env
    echo "✅ Environment file created. Please edit .env with your configuration."
    echo "   Don't forget to add your Groq API key!"
fi

# Create logs directories
echo "📁 Creating log directories..."
mkdir -p kafka-producer/logs
mkdir -p kafka-consumer/logs
mkdir -p ai-service/logs
mkdir -p backend/logs

# Build and start all services
echo "🔨 Building and starting all services..."
docker-compose up --build -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 30

# Check service health
echo "🏥 Checking service health..."
services=("postgres" "kafka" "backend" "frontend" "ai-service")

for service in "${services[@]}"; do
    if docker-compose ps | grep -q "$service.*Up"; then
        echo "✅ $service is running"
    else
        echo "❌ $service is not running"
    fi
done

echo ""
echo "🎉 Setup complete! Your Real-Time Data Pipeline is now running."
echo ""
echo "📊 Access Points:"
echo "   • Frontend Dashboard: http://localhost:3000"
echo "   • Backend API: http://localhost:8000"
echo "   • API Documentation: http://localhost:8000/docs"
echo "   • AI Service: http://localhost:5000"
echo ""
echo "🔧 Management Commands:"
echo "   • View logs: docker-compose logs -f [service-name]"
echo "   • Stop services: docker-compose down"
echo "   • Restart services: docker-compose restart"
echo "   • Update services: docker-compose up --build -d"
echo ""
echo "📚 Next Steps:"
echo "   1. Open http://localhost:3000 to see the dashboard"
echo "   2. Check the API documentation at http://localhost:8000/docs"
echo "   3. Monitor the pipeline health in the dashboard"
echo "   4. Configure your Groq API key in the .env file for AI features"
echo ""
echo "Happy streaming! 🎊"
