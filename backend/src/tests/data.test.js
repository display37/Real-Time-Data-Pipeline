const request = require('supertest');
const app = require('../index');

describe('Data Endpoints', () => {
  test('GET /api/data/devices should return device list', async () => {
    const response = await request(app)
      .get('/api/data/devices')
      .expect(200);

    expect(response.body).toHaveProperty('devices');
    expect(response.body).toHaveProperty('total_devices');
    expect(response.body).toHaveProperty('timestamp');
    expect(Array.isArray(response.body.devices)).toBe(true);
  });

  test('GET /api/data/sensor-types should return sensor types', async () => {
    const response = await request(app)
      .get('/api/data/sensor-types')
      .expect(200);

    expect(response.body).toHaveProperty('sensor_types');
    expect(response.body).toHaveProperty('total_types');
    expect(response.body).toHaveProperty('timestamp');
    expect(Array.isArray(response.body.sensor_types)).toBe(true);
  });

  test('GET /api/data/stream should return data stream', async () => {
    const response = await request(app)
      .get('/api/data/stream?limit=10')
      .expect(200);

    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('total');
    expect(response.body).toHaveProperty('timestamp');
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  test('GET /api/data/stream should accept filters', async () => {
    const response = await request(app)
      .get('/api/data/stream?device_id=device_001&sensor_type=temperature&hours=1&limit=5')
      .expect(200);

    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('filters');
    expect(response.body.filters.device_id).toBe('device_001');
    expect(response.body.filters.sensor_type).toBe('temperature');
  });
});


