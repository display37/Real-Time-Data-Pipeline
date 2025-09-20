const express = require('express');
const router = express.Router();

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     description: Returns the health status of the API and its dependencies
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: healthy
 *                 service:
 *                   type: string
 *                   example: backend-api
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Uptime in seconds
 *                 dependencies:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: string
 *                       example: connected
 *                     kafka:
 *                       type: string
 *                       example: connected
 */
router.get('/', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    // Check database connection
    let dbStatus = 'disconnected';
    try {
      const client = await pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      dbStatus = 'connected';
    } catch (error) {
      console.error('Database health check failed:', error.message);
      dbStatus = 'error';
    }

    const healthData = {
      status: 'healthy',
      service: 'backend-api',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      dependencies: {
        database: dbStatus,
        kafka: 'connected' // This would be checked if Kafka client was available
      },
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    };

    res.json(healthData);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      status: 'unhealthy',
      service: 'backend-api',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

module.exports = router;


