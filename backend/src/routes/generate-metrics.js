const express = require('express');
const router = express.Router();

// Generate sample metrics endpoint
router.post('/', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    // Generate random metrics for the last hour
    const services = ['kafka-producer', 'kafka-consumer', 'ai-service', 'backend', 'database'];
    const metrics = {
      'kafka-producer': ['messages_sent', 'throughput'],
      'kafka-consumer': ['messages_processed', 'processing_time'],
      'ai-service': ['anomalies_detected', 'model_accuracy'],
      'backend': ['api_requests', 'response_time'],
      'database': ['connections_active', 'query_time']
    };

    const insertPromises = [];
    
    for (const service of services) {
      for (const metric of metrics[service]) {
        // Generate 10 data points over the last hour
        for (let i = 0; i < 10; i++) {
          const timestamp = new Date(Date.now() - (i * 6 * 60 * 1000)); // Every 6 minutes
          const value = Math.floor(Math.random() * 100) + 50; // Random value between 50-150
          
          const query = `
            INSERT INTO pipeline_metrics (service_name, metric_name, metric_value, unit, tags, timestamp)
            VALUES ($1, $2, $3, $4, $5, $6)
          `;
          
          insertPromises.push(
            pool.query(query, [
              service,
              metric,
              value,
              metric.includes('time') ? 'ms' : 'count',
              JSON.stringify({ generated: true }),
              timestamp
            ])
          );
        }
      }
    }

    await Promise.all(insertPromises);

    res.json({
      success: true,
      message: 'Sample metrics generated successfully',
      metrics_generated: insertPromises.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Generate metrics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate metrics',
      message: error.message
    });
  }
});

module.exports = router;