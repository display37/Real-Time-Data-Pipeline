import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const Settings = () => {
  const [settings, setSettings] = useState({
    anomaly_threshold: 0.7,
    data_retention_days: 30,
    refresh_interval: 30,
    notifications_enabled: true,
    email_alerts: false,
    webhook_url: ''
  });
  const [healthStatus, setHealthStatus] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchHealthStatus();
    const interval = setInterval(fetchHealthStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchHealthStatus = async () => {
    try {
      const [healthResponse, aiStatusResponse] = await Promise.all([
        api.get('/api/health'),
        api.get('/api/model-status').catch(() => ({ data: { is_fitted: false, training_samples: 0 } }))
      ]);
      
      setHealthStatus({
        api: healthResponse.data,
        ai: aiStatusResponse.data
      });
    } catch (error) {
      console.error('Error fetching health status:', error);
    }
  };

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      // In a real application, you would save these settings to the backend
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const getServiceStatus = (service) => {
    if (!healthStatus[service]) return 'unknown';
    return healthStatus[service].status === 'healthy' ? 'healthy' : 'error';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <SettingsIcon className="h-8 w-8 mr-3" />
            Settings
          </h1>
          <p className="text-gray-600">Configure pipeline settings and monitor system health</p>
        </div>
        <button
          onClick={fetchHealthStatus}
          className="btn-secondary flex items-center"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Status
        </button>
      </div>

      {/* System Health */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">System Health</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Services</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Backend API</span>
                {getStatusIcon(getServiceStatus('api'))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">AI/ML Service</span>
                {getStatusIcon(getServiceStatus('ai'))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Database</span>
                {getStatusIcon(healthStatus.api?.dependencies?.database === 'connected' ? 'healthy' : 'error')}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Kafka</span>
                {getStatusIcon(healthStatus.api?.dependencies?.kafka === 'connected' ? 'healthy' : 'error')}
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">AI Model Status</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Model Trained</span>
                <span className={`badge ${healthStatus.ai?.is_fitted ? 'badge-success' : 'badge-warning'}`}>
                  {healthStatus.ai?.is_fitted ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Training Samples</span>
                <span className="text-sm text-gray-900">{healthStatus.ai?.training_samples || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline Settings */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Pipeline Settings</h3>
        </div>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Anomaly Detection Threshold
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={settings.anomaly_threshold}
                onChange={(e) => handleSettingChange('anomaly_threshold', parseFloat(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm text-gray-900 w-12">
                {settings.anomaly_threshold.toFixed(1)}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Lower values detect more anomalies, higher values detect fewer but more severe anomalies
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Data Retention (days)
            </label>
            <input
              type="number"
              className="input max-w-xs"
              min="1"
              max="365"
              value={settings.data_retention_days}
              onChange={(e) => handleSettingChange('data_retention_days', parseInt(e.target.value))}
            />
            <p className="text-xs text-gray-500 mt-1">
              How long to keep historical data before automatic cleanup
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dashboard Refresh Interval (seconds)
            </label>
            <input
              type="number"
              className="input max-w-xs"
              min="5"
              max="300"
              value={settings.refresh_interval}
              onChange={(e) => handleSettingChange('refresh_interval', parseInt(e.target.value))}
            />
            <p className="text-xs text-gray-500 mt-1">
              How often the dashboard refreshes data automatically
            </p>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Notification Settings</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Enable Notifications
              </label>
              <p className="text-xs text-gray-500">
                Show toast notifications for anomalies and system events
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifications_enabled}
              onChange={(e) => handleSettingChange('notifications_enabled', e.target.checked)}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Email Alerts
              </label>
              <p className="text-xs text-gray-500">
                Send email notifications for critical anomalies
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.email_alerts}
              onChange={(e) => handleSettingChange('email_alerts', e.target.checked)}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Webhook URL
            </label>
            <input
              type="url"
              className="input"
              placeholder="https://hooks.slack.com/services/..."
              value={settings.webhook_url}
              onChange={(e) => handleSettingChange('webhook_url', e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">
              Send anomaly alerts to external services via webhook
            </p>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="btn-primary flex items-center"
        >
          {isSaving ? (
            <>
              <div className="spinner mr-2"></div>
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </>
          )}
        </button>
      </div>

      {/* System Information */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">System Information</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Application</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Version</span>
                <span className="text-sm text-gray-900">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Environment</span>
                <span className="text-sm text-gray-900">{healthStatus.api?.environment || 'development'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Uptime</span>
                <span className="text-sm text-gray-900">
                  {healthStatus.api?.uptime ? `${Math.floor(healthStatus.api.uptime / 3600)}h ${Math.floor((healthStatus.api.uptime % 3600) / 60)}m` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Performance</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Active Services</span>
                <span className="text-sm text-gray-900">5</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Memory Usage</span>
                <span className="text-sm text-gray-900">Low</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">CPU Usage</span>
                <span className="text-sm text-gray-900">Normal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;


