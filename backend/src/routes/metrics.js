const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Metric:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         timestamp:
 *           type: string
 *           format: date-time
 *         service_name:
 *           type: string
 *         metric_name:
 *           type: string
 *         metric_value:
 *           type: number
 *         unit:
 *           type: string
 *         tags:
 *           type: object
 *         created_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/metrics:
 *   get:
 *     summary: Get pipeline metrics
 *     description: Returns pipeline performance metrics
 *     tags: [Metrics]
 *     parameters:
 *       - in: query
 *         name: service
 *         schema:
 *           type: string
 *         description: Filter by service name
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *         description: Filter by metric name
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of metrics to retrieve
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of metrics to return
 *     responses:
 *       200:
 *         description: List of metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Metric'
 *                 total:
 *                   type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const service = req.query.service;
    const metric = req.query.metric;
    const hours = parseInt(req.query.hours) || 24;
    const limit = parseInt(req.query.limit) || 100;

    let query = `
      SELECT id, timestamp, service_name, metric_name, metric_value, unit, tags, created_at
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
    `;
    let params = [];
    let paramCount = 0;

    if (service) {
      paramCount++;
      query += ` AND service_name = $${paramCount}`;
      params.push(service);
    }

    if (metric) {
      paramCount++;
      query += ` AND metric_name = $${paramCount}`;
      params.push(metric);
    }

    query += ` ORDER BY timestamp DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);

    res.json({
      data: result.rows,
      timestamp: new Date().toISOString(),
      filters: {
        service,
        metric,
        hours,
        limit
      }
    });

  } catch (error) {
    console.error('Metrics error:', error);
    res.status(500).json({
      error: 'Failed to fetch metrics',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/metrics/summary:
 *   get:
 *     summary: Get metrics summary
 *     description: Returns summary of pipeline metrics
 *     tags: [Metrics]
 *     parameters:
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of data to summarize
 *     responses:
 *       200:
 *         description: Metrics summary
 */
router.get('/summary', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const hours = parseInt(req.query.hours) || 24;

    // Get service health summary
    const serviceHealth = await pool.query(`
      SELECT 
        service_name,
        COUNT(*) as metric_count,
        MAX(timestamp) as last_update,
        EXTRACT(EPOCH FROM (NOW() - MAX(timestamp)))/60 as minutes_since_update
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      GROUP BY service_name
      ORDER BY service_name
    `);

    // Get throughput metrics
    const throughput = await pool.query(`
      SELECT 
        service_name,
        metric_name,
        SUM(metric_value) as total_value,
        AVG(metric_value) as avg_value,
        MAX(metric_value) as max_value
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND metric_name IN ('messages_sent', 'messages_processed', 'anomalies_detected')
      GROUP BY service_name, metric_name
      ORDER BY service_name, metric_name
    `);

    // Get recent activity
    const recentActivity = await pool.query(`
      SELECT 
        timestamp,
        service_name,
        metric_name,
        metric_value,
        unit
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '1 hour'
      ORDER BY timestamp DESC
      LIMIT 50
    `);

    // Calculate pipeline health score
    const healthScore = await pool.query(`
      SELECT 
        COUNT(DISTINCT service_name) as active_services,
        COUNT(*) as total_metrics,
        AVG(EXTRACT(EPOCH FROM (NOW() - timestamp))/60) as avg_latency_minutes
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
    `);

    res.json({
      service_health: serviceHealth.rows,
      throughput: throughput.rows,
      recent_activity: recentActivity.rows,
      health_score: healthScore.rows[0],
      timestamp: new Date().toISOString(),
      period_hours: hours
    });

  } catch (error) {
    console.error('Metrics summary error:', error);
    res.status(500).json({
      error: 'Failed to fetch metrics summary',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/metrics/services:
 *   get:
 *     summary: Get service metrics
 *     description: Returns metrics grouped by service
 *     tags: [Metrics]
 *     responses:
 *       200:
 *         description: Service metrics
 */
router.get('/services', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    const query = `
      SELECT 
        service_name,
        COUNT(DISTINCT metric_name) as metric_types,
        COUNT(*) as total_metrics,
        MAX(timestamp) as last_update,
        MIN(timestamp) as first_update
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '7 days'
      GROUP BY service_name
      ORDER BY service_name
    `;

    const result = await pool.query(query);

    res.json({
      services: result.rows,
      timestamp: new Date().toISOString(),
      total_services: result.rows.length
    });

  } catch (error) {
    console.error('Service metrics error:', error);
    res.status(500).json({
      error: 'Failed to fetch service metrics',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/metrics/throughput:
 *   get:
 *     summary: Get throughput metrics
 *     description: Returns message throughput metrics
 *     tags: [Metrics]
 *     parameters:
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of data to analyze
 *     responses:
 *       200:
 *         description: Throughput metrics
 */
router.get('/throughput', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const hours = parseInt(req.query.hours) || 24;

    // Get hourly throughput
    const hourlyThroughput = await pool.query(`
      SELECT 
        DATE_TRUNC('hour', timestamp) as hour,
        service_name,
        metric_name,
        SUM(metric_value) as total_value
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND metric_name IN ('messages_sent', 'messages_processed', 'anomalies_detected')
      GROUP BY DATE_TRUNC('hour', timestamp), service_name, metric_name
      ORDER BY hour DESC, service_name, metric_name
    `);

    // Get total throughput
    const totalThroughput = await pool.query(`
      SELECT 
        service_name,
        metric_name,
        SUM(metric_value) as total_value,
        AVG(metric_value) as avg_value_per_metric
      FROM pipeline_metrics
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND metric_name IN ('messages_sent', 'messages_processed', 'anomalies_detected')
      GROUP BY service_name, metric_name
      ORDER BY service_name, metric_name
    `);

    res.json({
      hourly_throughput: hourlyThroughput.rows,
      total_throughput: totalThroughput.rows,
      timestamp: new Date().toISOString(),
      period_hours: hours
    });

  } catch (error) {
    console.error('Throughput metrics error:', error);
    res.status(500).json({
      error: 'Failed to fetch throughput metrics',
      message: error.message
    });
  }
});

module.exports = router;


