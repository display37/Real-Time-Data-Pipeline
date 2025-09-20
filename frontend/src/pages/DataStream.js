import React, { useState, useEffect } from 'react';
import { Database, Filter, Download, RefreshCw } from 'lucide-react';
import { useWebSocket } from '../hooks/useWebSocket';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const DataStream = () => {
  const [data, setData] = useState([]);
  const [filters, setFilters] = useState({
    device_id: '',
    sensor_type: '',
    hours: 24,
    limit: 100
  });
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const { lastMessage, readyState } = useWebSocket();

  useEffect(() => {
    fetchData();
  }, [filters]);

  useEffect(() => {
    if (lastMessage) {
      try {
        const message = JSON.parse(lastMessage.data);
        if (message.type === 'processed_data') {
          setData(prev => {
            const newData = {
              id: Date.now(),
              timestamp: message.data.timestamp,
              device_id: message.data.device_id,
              sensor_type: message.data.sensor_type,
              value: message.data.value,
              metadata: message.data.metadata || {}
            };
            return [newData, ...prev].slice(0, filters.limit);
          });
          setTotalCount(prev => prev + 1);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, filters.limit]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await api.get(`/api/data/stream?${params}`);
      setData(response.data.data);
      setTotalCount(response.data.total);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data stream');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const exportData = () => {
    const csvContent = [
      ['Timestamp', 'Device ID', 'Sensor Type', 'Value', 'Metadata'],
      ...data.map(item => [
        item.timestamp,
        item.device_id,
        item.sensor_type,
        item.value,
        JSON.stringify(item.metadata)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data-stream-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    toast.success('Data exported successfully');
  };

  const getSensorTypeColor = (sensorType) => {
    const colors = {
      temperature: 'bg-red-100 text-red-800',
      humidity: 'bg-blue-100 text-blue-800',
      pressure: 'bg-purple-100 text-purple-800',
      vibration: 'bg-yellow-100 text-yellow-800',
      noise: 'bg-green-100 text-green-800',
      light: 'bg-orange-100 text-orange-800'
    };
    return colors[sensorType] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Database className="h-8 w-8 mr-3" />
            Data Stream
          </h1>
          <p className="text-gray-600">Real-time sensor data from the pipeline</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${readyState === 1 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="text-sm text-gray-600">
              {readyState === 1 ? 'Live' : 'Offline'}
            </span>
          </div>
          <button
            onClick={exportData}
            className="btn-secondary flex items-center"
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
          <button
            onClick={fetchData}
            className="btn-primary flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filters
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              Limit
            </label>
            <select
              className="select"
              value={filters.limit}
              onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
            >
              <option value={50}>50 records</option>
              <option value={100}>100 records</option>
              <option value={200}>200 records</option>
              <option value={500}>500 records</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Total Records</p>
            <p className="text-2xl font-bold text-gray-900">{totalCount.toLocaleString()}</p>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Showing</p>
            <p className="text-2xl font-bold text-gray-900">{data.length}</p>
          </div>
        </div>
        <div className="card">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Unique Devices</p>
            <p className="text-2xl font-bold text-gray-900">
              {new Set(data.map(d => d.device_id)).size}
            </p>
          </div>
        </div>
      </div>

      {/* Data Table */}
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
                    Device ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sensor Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Metadata
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.map((item, index) => (
                  <tr key={item.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {item.device_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${getSensorTypeColor(item.sensor_type)}`}>
                        {item.sensor_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {typeof item.value === 'number' ? item.value.toFixed(2) : item.value}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                      {Object.keys(item.metadata).length > 0 
                        ? JSON.stringify(item.metadata) 
                        : 'No metadata'
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          
          {data.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <Database className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No data found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your filters or check if the pipeline is running.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataStream;


