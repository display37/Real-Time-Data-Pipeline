const { Kafka } = require('kafkajs');
const { Pool } = require('pg');
const winston = require('winston');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/producer.log' })
  ]
});

// Database connection
const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'postgres',
  port: process.env.POSTGRES_PORT || 5432,
  database: process.env.POSTGRES_DB || 'realtime_pipeline',
  user: process.env.POSTGRES_USER || 'admin',
  password: process.env.POSTGRES_PASSWORD || 'admin123',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Kafka configuration
const kafka = Kafka({
  clientId: 'data-producer',
  brokers: [process.env.KAFKA_BROKER || 'kafka:29092'],
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const producer = kafka.producer();

// Sensor data generators
const sensorTypes = ['temperature', 'humidity', 'pressure', 'vibration', 'noise', 'light'];
const devices = ['device_001', 'device_002', 'device_003', 'device_004', 'device_005', 'device_006'];

const generateSensorData = () => {
  const sensorType = sensorTypes[Math.floor(Math.random() * sensorTypes.length)];
  const deviceId = devices[Math.floor(Math.random() * devices.length)];
  
  let value, metadata;
  
  switch (sensorType) {
    case 'temperature':
      value = (Math.random() * 30 + 10).toFixed(2); // 10-40°C
      metadata = {
        location: `warehouse_${String.fromCharCode(65 + Math.floor(Math.random() * 3))}`,
        floor: Math.floor(Math.random() * 3) + 1,
        unit: 'celsius'
      };
      break;
    case 'humidity':
      value = (Math.random() * 40 + 30).toFixed(2); // 30-70%
      metadata = {
        location: `warehouse_${String.fromCharCode(65 + Math.floor(Math.random() * 3))}`,
        floor: Math.floor(Math.random() * 3) + 1,
        unit: 'percentage'
      };
      break;
    case 'pressure':
      value = (Math.random() * 20 + 1000).toFixed(2); // 1000-1020 hPa
      metadata = {
        location: `warehouse_${String.fromCharCode(65 + Math.floor(Math.random() * 3))}`,
        floor: Math.floor(Math.random() * 3) + 1,
        unit: 'hPa'
      };
      break;
    case 'vibration':
      value = (Math.random() * 0.5).toFixed(3); // 0-0.5 g
      metadata = {
        location: 'machine_room',
        equipment: ['conveyor_belt', 'pump', 'motor'][Math.floor(Math.random() * 3)],
        unit: 'g'
      };
      break;
    case 'noise':
      value = (Math.random() * 30 + 20).toFixed(1); // 20-50 dB
      metadata = {
        location: 'office_area',
        floor: Math.floor(Math.random() * 3) + 1,
        unit: 'dB'
      };
      break;
    case 'light':
      value = (Math.random() * 500 + 100).toFixed(1); // 100-600 lux
      metadata = {
        location: 'office_area',
        floor: Math.floor(Math.random() * 3) + 1,
        unit: 'lux'
      };
      break;
    default:
      value = Math.random().toFixed(4);
      metadata = { unit: 'raw' };
  }

  return {
    id: uuidv4(),
    timestamp: new Date().toISOString(),
    device_id: deviceId,
    sensor_type: sensorType,
    value: parseFloat(value),
    metadata
  };
};

// Store data in database
const storeData = async (data) => {
  try {
    const query = `
      INSERT INTO raw_data (timestamp, device_id, sensor_type, value, metadata)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `;
    const values = [
      data.timestamp,
      data.device_id,
      data.sensor_type,
      data.value,
      JSON.stringify(data.metadata)
    ];
    
    const result = await pool.query(query, values);
    return result.rows[0].id;
  } catch (error) {
    logger.error('Database storage error:', error);
    throw error;
  }
};

// Send data to Kafka
const sendToKafka = async (data) => {
  try {
    const message = {
      key: data.device_id,
      value: JSON.stringify(data),
      headers: {
        'content-type': 'application/json',
        'timestamp': data.timestamp
      }
    };

    await producer.send({
      topic: process.env.KAFKA_TOPIC_RAW || 'raw-data',
      messages: [message]
    });

    logger.info(`Message sent to Kafka: ${data.device_id} - ${data.sensor_type}`);
  } catch (error) {
    logger.error('Kafka send error:', error);
    throw error;
  }
};

// Update pipeline metrics
const updateMetrics = async () => {
  try {
    const query = `
      INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT DO NOTHING
    `;
    const values = [
      'kafka-producer',
      'messages_sent',
      1,
      'count',
      JSON.stringify({ topic: process.env.KAFKA_TOPIC_RAW || 'raw-data' })
    ];
    
    await pool.query(query, values);
  } catch (error) {
    logger.error('Metrics update error:', error);
  }
};

// Main producer function
const produceData = async () => {
  try {
    const data = generateSensorData();
    
    // Store in database
    const dbId = await storeData(data);
    data.db_id = dbId;
    
    // Send to Kafka
    await sendToKafka(data);
    
    // Update metrics
    await updateMetrics();
    
    logger.info(`Produced data: ${JSON.stringify(data)}`);
  } catch (error) {
    logger.error('Data production error:', error);
  }
};

// Health check endpoint
const startHealthCheck = () => {
  const express = require('express');
  const app = express();
  const port = 3001;

  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      service: 'kafka-producer',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  app.listen(port, '0.0.0.0', () => {
    logger.info(`Health check server running on port ${port}`);
  });
};

// Main function
const main = async () => {
  try {
    logger.info('Starting Kafka Producer...');
    
    // Connect to Kafka
    await producer.connect();
    logger.info('Connected to Kafka');
    
    // Test database connection
    await pool.query('SELECT NOW()');
    logger.info('Connected to PostgreSQL');
    
    // Start health check server
    startHealthCheck();
    
    // Start producing data
    const interval = setInterval(produceData, 2000); // Produce every 2 seconds
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Shutting down gracefully...');
      clearInterval(interval);
      await producer.disconnect();
      await pool.end();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      logger.info('Shutting down gracefully...');
      clearInterval(interval);
      await producer.disconnect();
      await pool.end();
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('Failed to start producer:', error);
    process.exit(1);
  }
};

main();


