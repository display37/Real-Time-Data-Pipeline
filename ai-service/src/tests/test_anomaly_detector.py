import unittest
import numpy as np
import sys
import os

# Add the src directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from main import AnomalyDetector

class TestAnomalyDetector(unittest.TestCase):
    
    def setUp(self):
        self.detector = AnomalyDetector()
        
    def test_initialization(self):
        """Test that the anomaly detector initializes correctly"""
        self.assertFalse(self.detector.is_fitted)
        self.assertEqual(len(self.detector.data_history), 0)
        
    def test_add_data_point(self):
        """Test adding data points to the detector"""
        test_data = {
            'value': 25.5,
            'sensor_type': 'temperature',
            'device_id': 'test_device'
        }
        
        self.detector.add_data_point(test_data)
        self.assertEqual(len(self.detector.data_history), 1)
        self.assertEqual(self.detector.data_history[0], test_data)
        
    def test_history_limit(self):
        """Test that data history is limited to 1000 points"""
        for i in range(1005):
            test_data = {
                'value': i,
                'sensor_type': 'temperature',
                'device_id': 'test_device'
            }
            self.detector.add_data_point(test_data)
            
        self.assertEqual(len(self.detector.data_history), 1000)
        
    def test_classify_anomaly_type(self):
        """Test anomaly type classification"""
        # Test temperature anomalies
        temp_data = {'sensor_type': 'temperature', 'value': 45}
        anomaly_type = self.detector._classify_anomaly_type(temp_data, 0.8)
        self.assertEqual(anomaly_type, 'temperature_high')
        
        temp_data = {'sensor_type': 'temperature', 'value': 2}
        anomaly_type = self.detector._classify_anomaly_type(temp_data, 0.8)
        self.assertEqual(anomaly_type, 'temperature_low')
        
        # Test humidity anomalies
        humidity_data = {'sensor_type': 'humidity', 'value': 85}
        anomaly_type = self.detector._classify_anomaly_type(humidity_data, 0.8)
        self.assertEqual(anomaly_type, 'humidity_high')
        
    def test_generate_anomaly_description(self):
        """Test anomaly description generation"""
        test_data = {
            'sensor_type': 'temperature',
            'value': 45.2,
            'device_id': 'device_001'
        }
        
        description = self.detector._generate_anomaly_description(
            test_data, 'temperature_high', 0.8
        )
        
        self.assertIn('High temperature detected', description)
        self.assertIn('device_001', description)
        self.assertIn('45.2', description)
        
    def test_detect_anomaly_insufficient_data(self):
        """Test anomaly detection with insufficient training data"""
        test_data = {
            'value': 25.5,
            'sensor_type': 'temperature',
            'device_id': 'test_device'
        }
        
        result = self.detector.detect_anomaly(test_data)
        
        self.assertFalse(result['is_anomaly'])
        self.assertEqual(result['anomaly_type'], 'insufficient_data')
        self.assertIn('not yet trained', result['description'])
        
    def test_model_training(self):
        """Test that the model trains with sufficient data"""
        # Add enough data points to trigger training
        for i in range(100):
            test_data = {
                'value': 20 + np.random.normal(0, 5),  # Normal temperature around 20°C
                'sensor_type': 'temperature',
                'device_id': 'test_device'
            }
            self.detector.add_data_point(test_data)
            
        # The model should be fitted now
        self.assertTrue(self.detector.is_fitted)
        
    def test_detect_anomaly_with_trained_model(self):
        """Test anomaly detection with a trained model"""
        # Train the model with normal data
        for i in range(100):
            test_data = {
                'value': 20 + np.random.normal(0, 2),  # Normal temperature
                'sensor_type': 'temperature',
                'device_id': 'test_device'
            }
            self.detector.add_data_point(test_data)
            
        # Test with normal data
        normal_data = {'value': 22, 'sensor_type': 'temperature', 'device_id': 'test_device'}
        result = self.detector.detect_anomaly(normal_data)
        
        self.assertIsInstance(result['is_anomaly'], bool)
        self.assertIsInstance(result['anomaly_score'], float)
        self.assertIsInstance(result['anomaly_type'], str)
        self.assertIsInstance(result['description'], str)

if __name__ == '__main__':
    unittest.main()


