const { Kafka } = require('kafkajs');
const { Pool } = require('pg');
const winston = require('winston');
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
    new winston.transports.File({ filename: 'logs/consumer.log' })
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
  clientId: 'data-consumer',
  brokers: [process.env.KAFKA_BROKER || 'kafka:29092'],
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const consumer = kafka.consumer({ 
  groupId: process.env.KAFKA_GROUP_ID || 'pipeline-consumer' 
});

// Data processing functions
const processData = (data) => {
  // Basic data processing and validation
  const processedData = {
    ...data,
    processed_at: new Date().toISOString(),
    processing_method: 'basic_validation',
    confidence_score: 0.95
  };

  // Apply basic data transformations
  switch (data.sensor_type) {
    case 'temperature':
      // Convert to Fahrenheit if needed
      processedData.fahrenheit = (data.value * 9/5) + 32;
      break;
    case 'humidity':
      // Normalize humidity values
      processedData.normalized_humidity = Math.min(Math.max(data.value, 0), 100);
      break;
    case 'pressure':
      // Convert to different pressure units
      processedData.psi = data.value * 0.0145038;
      break;
    case 'vibration':
      // Calculate RMS vibration
      processedData.rms_vibration = Math.sqrt(data.value * data.value);
      break;
    case 'noise':
      // Categorize noise levels
      if (data.value < 30) {
        processedData.noise_category = 'quiet';
      } else if (data.value < 50) {
        processedData.noise_category = 'moderate';
      } else {
        processedData.noise_category = 'loud';
      }
      break;
    case 'light':
      // Categorize light levels
      if (data.value < 200) {
        processedData.light_category = 'dim';
      } else if (data.value < 400) {
        processedData.light_category = 'normal';
      } else {
        processedData.light_category = 'bright';
      }
      break;
  }

  return processedData;
};

// Store processed data in database
const storeProcessedData = async (processedData, rawDataId) => {
  try {
    const query = `
      INSERT INTO processed_data (
        raw_data_id, timestamp, device_id, sensor_type, 
        original_value, processed_value, processing_method, 
        confidence_score, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    `;
    
    const values = [
      rawDataId,
      processedData.timestamp,
      processedData.device_id,
      processedData.sensor_type,
      processedData.value,
      processedData.value, // For now, same as original
      processedData.processing_method,
      processedData.confidence_score,
      JSON.stringify(processedData.metadata)
    ];
    
    const result = await pool.query(query, values);
    return result.rows[0].id;
  } catch (error) {
    logger.error('Processed data storage error:', error);
    throw error;
  }
};

// Send processed data to next topic
const sendToNextTopic = async (processedData) => {
  try {
    const producer = kafka.producer();
    await producer.connect();

    const message = {
      key: processedData.device_id,
      value: JSON.stringify(processedData),
      headers: {
        'content-type': 'application/json',
        'timestamp': processedData.timestamp,
        'processed': 'true'
      }
    };

    await producer.send({
      topic: process.env.KAFKA_TOPIC_PROCESSED || 'processed-data',
      messages: [message]
    });

    await producer.disconnect();
    logger.info(`Processed data sent to next topic: ${processedData.device_id}`);
  } catch (error) {
    logger.error('Error sending to next topic:', error);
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
      'kafka-consumer',
      'messages_processed',
      1,
      'count',
      JSON.stringify({ topic: process.env.KAFKA_TOPIC_RAW || 'raw-data' })
    ];
    
    await pool.query(query, values);
  } catch (error) {
    logger.error('Metrics update error:', error);
  }
};

// Health check endpoint
const startHealthCheck = () => {
  const express = require('express');
  const app = express();
  const port = 3002;

  app.get('/health', (req, res) => {
    res.json({
      status: 'healthy',
      service: 'kafka-consumer',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  app.listen(port, '0.0.0.0', () => {
    logger.info(`Health check server running on port ${port}`);
  });
};

// Main consumer function
const runConsumer = async () => {
  try {
    // Connect to Kafka
    await consumer.connect();
    logger.info('Connected to Kafka');

    // Subscribe to raw data topic
    await consumer.subscribe({ 
      topic: process.env.KAFKA_TOPIC_RAW || 'raw-data',
      fromBeginning: false 
    });

    // Start consuming messages
    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const data = JSON.parse(message.value.toString());
          logger.info(`Received message: ${data.device_id} - ${data.sensor_type}`);

          // Process the data
          const processedData = processData(data);

          // Store processed data in database
          const processedId = await storeProcessedData(processedData, data.db_id);

          // Send to next topic for AI processing
          await sendToNextTopic(processedData);

          // Update metrics
          await updateMetrics();

          logger.info(`Successfully processed: ${processedData.device_id} - ${processedData.sensor_type}`);
        } catch (error) {
          logger.error('Message processing error:', error);
        }
      },
    });

    logger.info('Consumer is running...');
  } catch (error) {
    logger.error('Consumer error:', error);
    throw error;
  }
};

// Main function
const main = async () => {
  try {
    logger.info('Starting Kafka Consumer...');
    
    // Test database connection
    await pool.query('SELECT NOW()');
    logger.info('Connected to PostgreSQL');
    
    // Start health check server
    startHealthCheck();
    
    // Start consuming
    await runConsumer();
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Shutting down gracefully...');
      await consumer.disconnect();
      await pool.end();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      logger.info('Shutting down gracefully...');
      await consumer.disconnect();
      await pool.end();
      process.exit(0);
    });
    
  } catch (error) {
    logger.error('Failed to start consumer:', error);
    process.exit(1);
  }
};

main();


