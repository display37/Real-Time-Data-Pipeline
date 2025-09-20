const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Anomaly:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         timestamp:
 *           type: string
 *           format: date-time
 *         device_id:
 *           type: string
 *         sensor_type:
 *           type: string
 *         value:
 *           type: number
 *         anomaly_type:
 *           type: string
 *         anomaly_score:
 *           type: number
 *         is_anomaly:
 *           type: boolean
 *         description:
 *           type: string
 *         metadata:
 *           type: object
 *         created_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/anomalies:
 *   get:
 *     summary: Get detected anomalies
 *     description: Returns detected anomalies from the AI/ML service
 *     tags: [Anomalies]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of anomalies to return
 *       - in: query
 *         name: device_id
 *         schema:
 *           type: string
 *         description: Filter by device ID
 *       - in: query
 *         name: sensor_type
 *         schema:
 *           type: string
 *         description: Filter by sensor type
 *       - in: query
 *         name: anomaly_type
 *         schema:
 *           type: string
 *         description: Filter by anomaly type
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of anomalies to retrieve
 *       - in: query
 *         name: min_score
 *         schema:
 *           type: number
 *           default: 0
 *         description: Minimum anomaly score
 *     responses:
 *       200:
 *         description: List of anomalies
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Anomaly'
 *                 total:
 *                   type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const limit = parseInt(req.query.limit) || 50;
    const deviceId = req.query.device_id;
    const sensorType = req.query.sensor_type;
    const anomalyType = req.query.anomaly_type;
    const hours = parseInt(req.query.hours) || 24;
    const minScore = parseFloat(req.query.min_score) || 0;

    let query = `
      SELECT id, timestamp, device_id, sensor_type, value, anomaly_type,
             anomaly_score, is_anomaly, description, metadata, created_at
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND anomaly_score >= $1
    `;
    let params = [minScore];
    let paramCount = 1;

    if (deviceId) {
      paramCount++;
      query += ` AND device_id = $${paramCount}`;
      params.push(deviceId);
    }

    if (sensorType) {
      paramCount++;
      query += ` AND sensor_type = $${paramCount}`;
      params.push(sensorType);
    }

    if (anomalyType) {
      paramCount++;
      query += ` AND anomaly_type = $${paramCount}`;
      params.push(anomalyType);
    }

    query += ` ORDER BY timestamp DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);
    
    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND anomaly_score >= $1
    `;
    let countParams = [minScore];
    let countParamCount = 1;

    if (deviceId) {
      countParamCount++;
      countQuery += ` AND device_id = $${countParamCount}`;
      countParams.push(deviceId);
    }

    if (sensorType) {
      countParamCount++;
      countQuery += ` AND sensor_type = $${countParamCount}`;
      countParams.push(sensorType);
    }

    if (anomalyType) {
      countParamCount++;
      countQuery += ` AND anomaly_type = $${countParamCount}`;
      countParams.push(anomalyType);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      data: result.rows,
      total,
      timestamp: new Date().toISOString(),
      filters: {
        device_id: deviceId,
        sensor_type: sensorType,
        anomaly_type: anomalyType,
        hours,
        min_score: minScore,
        limit
      }
    });

  } catch (error) {
    console.error('Anomalies error:', error);
    res.status(500).json({
      error: 'Failed to fetch anomalies',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/anomalies/stats:
 *   get:
 *     summary: Get anomaly statistics
 *     description: Returns statistics about detected anomalies
 *     tags: [Anomalies]
 *     parameters:
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of data to analyze
 *     responses:
 *       200:
 *         description: Anomaly statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const hours = parseInt(req.query.hours) || 24;

    // Get overall stats
    const overallStats = await pool.query(`
      SELECT 
        COUNT(*) as total_anomalies,
        AVG(anomaly_score) as avg_score,
        MIN(anomaly_score) as min_score,
        MAX(anomaly_score) as max_score,
        COUNT(DISTINCT device_id) as affected_devices
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND is_anomaly = true
    `);

    // Get stats by anomaly type
    const typeStats = await pool.query(`
      SELECT 
        anomaly_type,
        COUNT(*) as count,
        AVG(anomaly_score) as avg_score
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND is_anomaly = true
      GROUP BY anomaly_type
      ORDER BY count DESC
    `);

    // Get stats by device
    const deviceStats = await pool.query(`
      SELECT 
        device_id,
        COUNT(*) as anomaly_count,
        AVG(anomaly_score) as avg_score,
        MAX(anomaly_score) as max_score
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND is_anomaly = true
      GROUP BY device_id
      ORDER BY anomaly_count DESC
    `);

    // Get hourly trend
    const hourlyTrend = await pool.query(`
      SELECT 
        DATE_TRUNC('hour', timestamp) as hour,
        COUNT(*) as anomaly_count
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
      AND is_anomaly = true
      GROUP BY DATE_TRUNC('hour', timestamp)
      ORDER BY hour DESC
    `);

    res.json({
      overall: overallStats.rows[0],
      by_type: typeStats.rows,
      by_device: deviceStats.rows,
      hourly_trend: hourlyTrend.rows,
      timestamp: new Date().toISOString(),
      period_hours: hours
    });

  } catch (error) {
    console.error('Anomaly stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch anomaly statistics',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/anomalies/types:
 *   get:
 *     summary: Get anomaly types
 *     description: Returns unique anomaly types
 *     tags: [Anomalies]
 *     responses:
 *       200:
 *         description: List of anomaly types
 */
router.get('/types', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    const query = `
      SELECT 
        anomaly_type,
        COUNT(*) as count,
        AVG(anomaly_score) as avg_score,
        MIN(timestamp) as first_occurrence,
        MAX(timestamp) as last_occurrence
      FROM anomalies
      WHERE timestamp >= NOW() - INTERVAL '7 days'
      AND is_anomaly = true
      GROUP BY anomaly_type
      ORDER BY count DESC
    `;

    const result = await pool.query(query);

    res.json({
      anomaly_types: result.rows,
      timestamp: new Date().toISOString(),
      total_types: result.rows.length
    });

  } catch (error) {
    console.error('Anomaly types error:', error);
    res.status(500).json({
      error: 'Failed to fetch anomaly types',
      message: error.message
    });
  }
});

module.exports = router;


