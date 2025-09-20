const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const WebSocket = require('ws');
const winston = require('winston');
const { Pool } = require('pg');
require('dotenv').config();

// Import routes
const healthRoutes = require('./routes/health');
const dataRoutes = require('./routes/data');
const metricsRoutes = require('./routes/metrics');
const anomaliesRoutes = require('./routes/anomalies');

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
    new winston.transports.File({ filename: 'logs/backend.log' })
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

// Express app
const app = express();
const PORT = process.env.PORT || 8000;

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Real-Time Data Pipeline API',
      version: '1.0.0',
      description: 'API for real-time data pipeline with Kafka and AI/ML processing',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server',
      },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Swagger documentation
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Real-Time Data Pipeline API',
    version: '1.0.0',
    docs: '/docs',
    health: '/api/health'
  });
});

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/data', dataRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/anomalies', anomaliesRoutes);
app.use('/api/ai-status', require('./routes/ai-status'));
app.use('/api/generate-metrics', require('./routes/generate-metrics'));

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// WebSocket server for real-time updates
const server = require('http').createServer(app);
const wss = new WebSocket.Server({ server });

// WebSocket connections
const wsConnections = new Set();

wss.on('connection', (ws, req) => {
  logger.info('New WebSocket connection');
  wsConnections.add(ws);

  // Send welcome message
  ws.send(JSON.stringify({
    type: 'connection',
    message: 'Connected to Real-Time Data Pipeline',
    timestamp: new Date().toISOString()
  }));

  ws.on('close', () => {
    logger.info('WebSocket connection closed');
    wsConnections.delete(ws);
  });

  ws.on('error', (error) => {
    logger.error('WebSocket error:', error);
    wsConnections.delete(ws);
  });
});

// Broadcast function for WebSocket
const broadcast = (data) => {
  const message = JSON.stringify(data);
  wsConnections.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
};

// Make broadcast function available to routes
app.locals.broadcast = broadcast;

// Database health check
const checkDatabaseConnection = async () => {
  try {
    await pool.query('SELECT NOW()');
    logger.info('Database connection healthy');
    return true;
  } catch (error) {
    logger.error('Database connection error:', error);
    return false;
  }
};

// Start server
const startServer = async () => {
  try {
    // Check database connection
    const dbHealthy = await checkDatabaseConnection();
    if (!dbHealthy) {
      logger.warn('Database connection failed, but continuing...');
    }

    server.listen(PORT, '0.0.0.0', () => {
      logger.info(`Backend API server running on port ${PORT}`);
      logger.info(`API Documentation available at http://localhost:${PORT}/docs`);
      logger.info(`WebSocket server running on port ${PORT}`);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  
  // Close WebSocket connections
  wsConnections.forEach(ws => ws.close());
  
  // Close database pool
  await pool.end();
  
  // Close server
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', async () => {
  logger.info('Shutting down gracefully...');
  
  // Close WebSocket connections
  wsConnections.forEach(ws => ws.close());
  
  // Close database pool
  await pool.end();
  
  // Close server
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Make pool available to routes
app.locals.pool = pool;

// Start the server
startServer();


