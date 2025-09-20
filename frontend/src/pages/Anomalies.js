import React, { useState, useEffect } from 'react';
import { AlertTriangle, Filter, Download, RefreshCw, TrendingUp } from 'lucide-react';
import { useWebSocket } from '../hooks/useWebSocket';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const Anomalies = () => {
  const [anomalies, setAnomalies] = useState([]);
  const [stats, setStats] = useState({});
  const [filters, setFilters] = useState({
    device_id: '',
    sensor_type: '',
    anomaly_type: '',
    hours: 24,
    min_score: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  const { lastMessage, readyState } = useWebSocket();

  useEffect(() => {
    fetchAnomalies();
    fetchStats();
  }, [filters]);

  useEffect(() => {
    if (lastMessage) {
      try {
        const message = JSON.parse(lastMessage.data);
        if (message.type === 'anomaly') {
          setAnomalies(prev => [message.data, ...prev].slice(0, 100));
          toast.error(`New anomaly: ${message.data.description}`, {
            duration: 5000,
          });
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  const fetchAnomalies = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await api.get(`/api/anomalies?${params}`);
      setAnomalies(response.data.data);
    } catch (error) {
      console.error('Error fetching anomalies:', error);
      toast.error('Failed to load anomalies');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/api/anomalies/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching anomaly stats:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const getAnomalyTypeColor = (type) => {
    const colors = {
      temperature_high: 'bg-red-100 text-red-800',
      temperature_low: 'bg-blue-100 text-blue-800',
      humidity_high: 'bg-green-100 text-green-800',
      humidity_low: 'bg-yellow-100 text-yellow-800',
      pressure_high: 'bg-purple-100 text-purple-800',
      pressure_low: 'bg-indigo-100 text-indigo-800',
      vibration_high: 'bg-orange-100 text-orange-800',
      noise_high: 'bg-pink-100 text-pink-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getSeverityColor = (score) => {
    if (score >= 0.8) return 'text-red-600';
    if (score >= 0.6) return 'text-orange-600';
    return 'text-yellow-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <AlertTriangle className="h-8 w-8 mr-3" />
            Anomalies
          </h1>
          <p className="text-gray-600">AI-detected anomalies in sensor data</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${readyState === 1 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="text-sm text-gray-600">
              {readyState === 1 ? 'Live' : 'Offline'}
            </span>
          </div>
          <button
            onClick={fetchAnomalies}
            className="btn-primary flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats.overall && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Total Anomalies</p>
              <p className="text-2xl font-bold text-red-600">{stats.overall.total_anomalies}</p>
            </div>
          </div>
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Average Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overall.avg_score ? stats.overall.avg_score.toFixed(2) : 'N/A'}
              </p>
            </div>
          </div>
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Affected Devices</p>
              <p className="text-2xl font-bold text-gray-900">{stats.overall.affected_devices}</p>
            </div>
          </div>
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Max Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.overall.max_score ? stats.overall.max_score.toFixed(2) : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filters
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Device ID
            </label>
            <input
              type="text"
              className="input"
              placeholder="All devices"
              value={filters.device_id}
              onChange={(e) => handleFilterChange('device_id', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sensor Type
            </label>
            <select
              className="select"
              value={filters.sensor_type}
              onChange={(e) => handleFilterChange('sensor_type', e.target.value)}
            >
              <option value="">All sensors</option>
              <option value="temperature">Temperature</option>
              <option value="humidity">Humidity</option>
              <option value="pressure">Pressure</option>
              <option value="vibration">Vibration</option>
              <option value="noise">Noise</option>
              <option value="light">Light</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Anomaly Type
            </label>
            <select
              className="select"
              value={filters.anomaly_type}
              onChange={(e) => handleFilterChange('anomaly_type', e.target.value)}
            >
              <option value="">All types</option>
              <option value="temperature_high">Temperature High</option>
              <option value="temperature_low">Temperature Low</option>
              <option value="humidity_high">Humidity High</option>
              <option value="humidity_low">Humidity Low</option>
              <option value="pressure_high">Pressure High</option>
              <option value="pressure_low">Pressure Low</option>
              <option value="vibration_high">Vibration High</option>
              <option value="noise_high">Noise High</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Time Range (hours)
            </label>
            <select
              className="select"
              value={filters.hours}
              onChange={(e) => handleFilterChange('hours', parseInt(e.target.value))}
            >
              <option value={1}>1 hour</option>
              <option value={6}>6 hours</option>
              <option value={24}>24 hours</option>
              <option value={72}>72 hours</option>
              <option value={168}>1 week</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Min Score
            </label>
            <input
              type="number"
              className="input"
              placeholder="0.0"
              min="0"
              max="1"
              step="0.1"
              value={filters.min_score}
              onChange={(e) => handleFilterChange('min_score', parseFloat(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Anomalies Table */}
      <div className="card">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="spinner"></div>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Device
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sensor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {anomalies.map((anomaly, index) => (
                  <tr key={anomaly.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(anomaly.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {anomaly.device_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {anomaly.sensor_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {typeof anomaly.value === 'number' ? anomaly.value.toFixed(2) : anomaly.value}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getAnomalyTypeColor(anomaly.anomaly_type)}`}>
                        {anomaly.anomaly_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm font-medium ${getSeverityColor(anomaly.anomaly_score)}`}>
                        {anomaly.anomaly_score.toFixed(3)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                      <div className="truncate" title={anomaly.description}>
                        {anomaly.description}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          
          {anomalies.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <AlertTriangle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No anomalies found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {stats.overall?.total_anomalies === 0 
                  ? "Great! No anomalies detected in the selected time range."
                  : "Try adjusting your filters or check if the AI service is running."
                }
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Anomalies;


