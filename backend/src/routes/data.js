const express = require('express');
const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     DataPoint:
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
 *         metadata:
 *           type: object
 *         created_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/data/stream:
 *   get:
 *     summary: Get real-time data stream
 *     description: Returns recent data points from the pipeline
 *     tags: [Data]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of data points to return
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
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *         description: Hours of data to retrieve
 *     responses:
 *       200:
 *         description: List of data points
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DataPoint'
 *                 total:
 *                   type: integer
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/stream', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const limit = parseInt(req.query.limit) || 100;
    const deviceId = req.query.device_id;
    const sensorType = req.query.sensor_type;
    const hours = parseInt(req.query.hours) || 24;

    let query = `
      SELECT id, timestamp, device_id, sensor_type, value, metadata, created_at
      FROM raw_data
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
    `;
    let params = [];
    let paramCount = 0;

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

    query += ` ORDER BY timestamp DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);
    
    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM raw_data
      WHERE timestamp >= NOW() - INTERVAL '${hours} hours'
    `;
    let countParams = [];
    let countParamCount = 0;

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

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      data: result.rows,
      total,
      timestamp: new Date().toISOString(),
      filters: {
        device_id: deviceId,
        sensor_type: sensorType,
        hours,
        limit
      }
    });

  } catch (error) {
    console.error('Data stream error:', error);
    res.status(500).json({
      error: 'Failed to fetch data stream',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/data/processed:
 *   get:
 *     summary: Get processed data
 *     description: Returns processed data points from the pipeline
 *     tags: [Data]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         description: Number of data points to return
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
 *     responses:
 *       200:
 *         description: List of processed data points
 */
router.get('/processed', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    const limit = parseInt(req.query.limit) || 100;
    const deviceId = req.query.device_id;
    const sensorType = req.query.sensor_type;

    let query = `
      SELECT pd.id, pd.timestamp, pd.device_id, pd.sensor_type, 
             pd.original_value, pd.processed_value, pd.processing_method,
             pd.confidence_score, pd.metadata, pd.created_at
      FROM processed_data pd
      WHERE pd.timestamp >= NOW() - INTERVAL '24 hours'
    `;
    let params = [];
    let paramCount = 0;

    if (deviceId) {
      paramCount++;
      query += ` AND pd.device_id = $${paramCount}`;
      params.push(deviceId);
    }

    if (sensorType) {
      paramCount++;
      query += ` AND pd.sensor_type = $${paramCount}`;
      params.push(sensorType);
    }

    query += ` ORDER BY pd.timestamp DESC LIMIT $${paramCount + 1}`;
    params.push(limit);

    const result = await pool.query(query, params);

    res.json({
      data: result.rows,
      timestamp: new Date().toISOString(),
      filters: {
        device_id: deviceId,
        sensor_type: sensorType,
        limit
      }
    });

  } catch (error) {
    console.error('Processed data error:', error);
    res.status(500).json({
      error: 'Failed to fetch processed data',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/data/devices:
 *   get:
 *     summary: Get list of devices
 *     description: Returns unique device IDs from the data
 *     tags: [Data]
 *     responses:
 *       200:
 *         description: List of device IDs
 */
router.get('/devices', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    const query = `
      SELECT DISTINCT device_id, 
             COUNT(*) as data_points,
             MAX(timestamp) as last_seen
      FROM raw_data
      WHERE timestamp >= NOW() - INTERVAL '7 days'
      GROUP BY device_id
      ORDER BY last_seen DESC
    `;

    const result = await pool.query(query);

    res.json({
      devices: result.rows,
      timestamp: new Date().toISOString(),
      total_devices: result.rows.length
    });

  } catch (error) {
    console.error('Devices error:', error);
    res.status(500).json({
      error: 'Failed to fetch devices',
      message: error.message
    });
  }
});

/**
 * @swagger
 * /api/data/sensor-types:
 *   get:
 *     summary: Get list of sensor types
 *     description: Returns unique sensor types from the data
 *     tags: [Data]
 *     responses:
 *       200:
 *         description: List of sensor types
 */
router.get('/sensor-types', async (req, res) => {
  try {
    const pool = req.app.locals.pool;
    
    const query = `
      SELECT DISTINCT sensor_type,
             COUNT(*) as data_points,
             AVG(value) as avg_value,
             MIN(value) as min_value,
             MAX(value) as max_value
      FROM raw_data
      WHERE timestamp >= NOW() - INTERVAL '7 days'
      GROUP BY sensor_type
      ORDER BY data_points DESC
    `;

    const result = await pool.query(query);

    res.json({
      sensor_types: result.rows,
      timestamp: new Date().toISOString(),
      total_types: result.rows.length
    });

  } catch (error) {
    console.error('Sensor types error:', error);
    res.status(500).json({
      error: 'Failed to fetch sensor types',
      message: error.message
    });
  }
});

module.exports = router;


