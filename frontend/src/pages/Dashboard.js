import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Database, 
  AlertTriangle, 
  Zap, 
  TrendingUp,
  Clock,
  Server
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useWebSocket } from '../hooks/useWebSocket';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalMessages: 0,
    totalAnomalies: 0,
    activeDevices: 0,
    pipelineHealth: 'healthy'
  });
  const [recentData, setRecentData] = useState([]);
  const [anomalyTrend, setAnomalyTrend] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // WebSocket connection for real-time updates
  const { lastMessage, readyState } = useWebSocket();

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === 'processed_data') {
          setRecentData(prev => {
            const newData = [...prev, {
              timestamp: new Date(data.data.timestamp).toLocaleTimeString(),
              value: data.data.value,
              device: data.data.device_id,
              sensor: data.data.sensor_type,
              isAnomaly: data.data.anomaly_result?.is_anomaly || false
            }];
            return newData.slice(-20); // Keep only last 20 data points
          });
        }
        
        if (data.type === 'anomaly') {
          toast.error(`Anomaly detected: ${data.data.description}`, {
            duration: 5000,
          });
          setStats(prev => ({ ...prev, totalAnomalies: prev.totalAnomalies + 1 }));
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  const fetchDashboardData = async () => {
    try {
      const [dataResponse, anomaliesResponse, metricsResponse] = await Promise.all([
        api.get('/api/data/stream?limit=10'),
        api.get('/api/anomalies?limit=5'),
        api.get('/api/metrics/summary')
      ]);

      setStats({
        totalMessages: dataResponse.data.total || 0,
        totalAnomalies: anomaliesResponse.data.total || 0,
        activeDevices: new Set(dataResponse.data.data.map(d => d.device_id)).size,
        pipelineHealth: metricsResponse.data.health_score?.active_services > 0 ? 'healthy' : 'warning'
      });

      setRecentData(dataResponse.data.data.map(item => ({
        timestamp: new Date(item.timestamp).toLocaleTimeString(),
        value: item.value,
        device: item.device_id,
        sensor: item.sensor_type,
        isAnomaly: false
      })));

      // Generate mock anomaly trend data
      const trendData = Array.from({ length: 24 }, (_, i) => ({
        hour: `${i}:00`,
        anomalies: Math.floor(Math.random() * 5)
      }));
      setAnomalyTrend(trendData);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, gradient, trend }) => (
    <div className="card group hover:scale-105 transition-transform duration-200">
      <div className="flex items-center">
        <div className={`flex-shrink-0 p-4 rounded-xl ${gradient} shadow-lg`}>
          <Icon className="h-7 w-7 text-white" />
        </div>
        <div className="ml-5">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {trend && (
            <p className="text-sm text-emerald-600 flex items-center mt-2">
              <TrendingUp className="h-4 w-4 mr-1" />
              {trend}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-lg text-gray-600">Real-time data pipeline monitoring</p>
        </div>
        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-full shadow-lg">
          <div className={`w-3 h-3 rounded-full ${readyState === 1 ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
          <span className="text-sm font-medium text-gray-700">
            {readyState === 1 ? 'Live Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Messages"
          value={stats.totalMessages.toLocaleString()}
          icon={Database}
          gradient="gradient-bg-primary"
          trend="+12% from last hour"
        />
        <StatCard
          title="Anomalies Detected"
          value={stats.totalAnomalies}
          icon={AlertTriangle}
          gradient="gradient-bg-danger"
        />
        <StatCard
          title="Active Devices"
          value={stats.activeDevices}
          icon={Activity}
          gradient="gradient-bg-success"
        />
        <StatCard
          title="Pipeline Health"
          value={stats.pipelineHealth}
          icon={Server}
          gradient={stats.pipelineHealth === 'healthy' ? 'gradient-bg-success' : 'gradient-bg-warning'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-time Data Stream */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <Activity className="h-5 w-5 mr-2" />
              Real-time Data Stream
            </h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={recentData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="timestamp" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Anomaly Trend */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Anomaly Trend (24h)
            </h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={anomalyTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="anomalies" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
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
                  Time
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
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentData.slice(-10).map((item, index) => (
                <tr key={index}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.timestamp}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.device}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.sensor}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.value}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.isAnomaly ? (
                      <span className="badge-danger">Anomaly</span>
                    ) : (
                      <span className="badge-success">Normal</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;


