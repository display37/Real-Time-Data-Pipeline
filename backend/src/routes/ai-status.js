const express = require('express');
const router = express.Router();

// Simple AI service status endpoint
router.get('/', async (req, res) => {
  try {
    // Try to connect to AI service
    const fetch = require('node-fetch');
    
    let aiStatus = 'disconnected';
    let aiData = {};
    
    try {
      const response = await fetch('http://ai-service:5000/health', { timeout: 5000 });
      if (response.ok) {
        aiStatus = 'connected';
        aiData = await response.json();
      }
    } catch (error) {
      console.log('AI service not reachable:', error.message);
    }

    // Get model status
    let modelStatus = {};
    try {
      const modelResponse = await fetch('http://ai-service:5000/model-status', { timeout: 5000 });
      if (modelResponse.ok) {
        modelStatus = await modelResponse.json();
      }
    } catch (error) {
      console.log('AI model status not available');
    }

    res.json({
      status: aiStatus,
      service_info: aiData,
      model_status: modelStatus,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(500).json({
      status: 'error',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;