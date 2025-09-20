import React, { useState, useEffect } from 'react';
import { Activity, TrendingUp, Server, Clock, Zap } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const Metrics = () => {
  const [metrics, setMetrics] = useState([]);
  const [summary, setSummary] = useState({});
  const [throughput, setThroughput] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    service: '',
    hours: 24,
    limit: 100
  });

  useEffect(() => {
    fetchMetrics();
    fetchSummary();
    fetchThroughput();
    const interval = setInterval(() => {
      fetchMetrics();
      fetchSummary();
      fetchThroughput();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [filters]);

  const fetchMetrics = async () => {
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      const response = await api.get(`/api/metrics?${params}`);
      setMetrics(response.data.data);
    } catch (error) {
      console.error('Error fetching metrics:', error);
      toast.error('Failed to load metrics');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await api.get('/api/metrics/summary');
      setSummary(response.data);
    } catch (error) {
      console.error('Error fetching metrics summary:', error);
    }
  };

  const fetchThroughput = async () => {
    try {
      const response = await api.get('/api/metrics/throughput');
      setThroughput(response.data.hourly_throughput);
    } catch (error) {
      console.error('Error fetching throughput:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const getServiceStatus = (service) => {
    const serviceHealth = summary.service_health?.find(s => s.service_name === service);
    if (!serviceHealth) return 'unknown';
    
    const minutesSinceUpdate = serviceHealth.minutes_since_update;
    if (minutesSinceUpdate < 5) return 'healthy';
    if (minutesSinceUpdate < 15) return 'warning';
    return 'error';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const processThroughputData = () => {
    const serviceData = {};
    throughput.forEach(item => {
      if (!serviceData[item.service_name]) {
        serviceData[item.service_name] = {};
      }
      serviceData[item.service_name][item.hour] = item.total_value;
    });

    const hours = Array.from(new Set(throughput.map(t => t.hour))).sort();
    const services = Object.keys(serviceData);

    return hours.map(hour => {
      const dataPoint = { hour: new Date(hour).toLocaleTimeString() };
      services.forEach(service => {
        dataPoint[service] = serviceData[service][hour] || 0;
      });
      return dataPoint;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Activity className="h-8 w-8 mr-3" />
            Metrics
          </h1>
          <p className="text-gray-600">Pipeline performance and health metrics</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-sm text-gray-600">Live</span>
        </div>
      </div>

      {/* Service Health */}
      {summary.service_health && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <Server className="h-5 w-5 mr-2" />
              Service Health
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {summary.service_health.map((service) => {
              const status = getServiceStatus(service.service_name);
              return (
                <div key={service.service_name} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-gray-900">{service.service_name}</h4>
                    <span className={`badge ${getStatusColor(status)}`}>
                      {status}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-600">
                      Metrics: {service.metric_count}
                    </p>
                    <p className="text-sm text-gray-600">
                      Last update: {service.minutes_since_update?.toFixed(1)} min ago
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Service
            </label>
            <select
              className="select"
              value={filters.service}
              onChange={(e) => handleFilterChange('service', e.target.value)}
            >
              <option value="">All services</option>
              <option value="kafka-producer">Kafka Producer</option>
              <option value="kafka-consumer">Kafka Consumer</option>
              <option value="ai-service">AI Service</option>
              <option value="backend">Backend API</option>
              <option value="database">Database</option>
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

      {/* Throughput Chart */}
      {throughput.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Message Throughput
            </h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={processThroughputData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="kafka-producer" stroke="#3b82f6" strokeWidth={2} />
                <Line type="monotone" dataKey="kafka-consumer" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="ai-service" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Health Score */}
      {summary.health_score && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Active Services</p>
              <p className="text-2xl font-bold text-green-600">{summary.health_score.active_services}</p>
            </div>
          </div>
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Total Metrics</p>
              <p className="text-2xl font-bold text-gray-900">{summary.health_score.total_metrics}</p>
            </div>
          </div>
          <div className="card">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Avg Latency</p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.health_score.avg_latency_minutes?.toFixed(1)} min
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      {summary.recent_activity && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <Clock className="h-5 w-5 mr-2" />
              Recent Activity
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Service
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Metric
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Unit
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {summary.recent_activity.slice(0, 20).map((activity, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(activity.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {activity.service_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {activity.metric_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {activity.metric_value}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {activity.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Metrics Table */}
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
                    Service
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Metric
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Unit
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tags
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {metrics.map((metric, index) => (
                  <tr key={metric.id || index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(metric.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {metric.service_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {metric.metric_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {metric.metric_value}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {metric.unit}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs">
                      {metric.tags ? JSON.stringify(metric.tags) : 'No tags'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          
          {metrics.length === 0 && !isLoading && (
            <div className="text-center py-12">
              <Activity className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No metrics found</h3>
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

export default Metrics;


