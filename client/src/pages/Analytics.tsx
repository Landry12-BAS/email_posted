import { useState, useEffect } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import { BarChart3, Mail, Eye, MousePointerClick, TrendingUp } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: string;
  sent_at: string;
}

interface Analytics {
  campaign_id: string;
  total: number;
  sent: number;
  failed: number;
  opened: number;
  clicked: number;
  open_rate: number;
  click_rate: number;
}

export default function Analytics() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      fetchAnalytics(selectedCampaign);
    }
  }, [selectedCampaign]);

  const fetchCampaigns = async () => {
    try {
      const response = await api.get('/campaigns');
      const sentCampaigns = (response.data.campaigns || []).filter(
        (c: Campaign) => c.status === 'sent'
      );
      setCampaigns(sentCampaigns);
      if (sentCampaigns.length > 0 && !selectedCampaign) {
        setSelectedCampaign(sentCampaigns[0].id);
      }
    } catch (error) {
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async (campaignId: string) => {
    try {
      const response = await api.get(`/analytics/campaigns/${campaignId}`);
      setAnalytics(response.data);
    } catch (error) {
      toast.error('Failed to load analytics');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-1">Track your email campaign performance</p>
        </div>
        <div className="card text-center py-12">
          <BarChart3 className="mx-auto text-gray-400 mb-4" size={48} />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No analytics available</h3>
          <p className="text-gray-600">Send a campaign to see analytics data</p>
        </div>
      </div>
    );
  }

  const chartData = analytics
    ? [
        {
          name: 'Sent',
          value: analytics.sent,
          color: '#3b82f6',
        },
        {
          name: 'Opened',
          value: analytics.opened,
          color: '#10b981',
        },
        {
          name: 'Clicked',
          value: analytics.clicked,
          color: '#8b5cf6',
        },
        {
          name: 'Failed',
          value: analytics.failed,
          color: '#ef4444',
        },
      ]
    : [];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
        <p className="text-gray-600 mt-1">Track your email campaign performance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Sent</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.sent || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Mail className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Opened</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.opened || 0}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Eye className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Clicked</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.clicked || 0}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <MousePointerClick className="text-purple-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Open Rate</p>
              <p className="text-3xl font-bold text-gray-900">
                {analytics?.open_rate?.toFixed(1) || 0}%
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <TrendingUp className="text-orange-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Campaign Performance</h2>
          {analytics && (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#0ea5e9" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Select Campaign</h2>
          <div className="space-y-2">
            {campaigns.map((campaign) => (
              <button
                key={campaign.id}
                onClick={() => setSelectedCampaign(campaign.id)}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  selectedCampaign === campaign.id
                    ? 'bg-primary-50 text-primary-700 font-medium border-2 border-primary-200'
                    : 'hover:bg-gray-100 text-gray-700 border-2 border-transparent'
                }`}
              >
                <div className="font-medium">{campaign.name}</div>
                <div className="text-sm text-gray-500 mt-1">{campaign.subject}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {analytics && (
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Detailed Metrics</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Recipients</p>
              <p className="text-2xl font-bold text-gray-900">{analytics.total}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Successfully Sent</p>
              <p className="text-2xl font-bold text-green-600">{analytics.sent}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Failed</p>
              <p className="text-2xl font-bold text-red-600">{analytics.failed}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Click Rate</p>
              <p className="text-2xl font-bold text-purple-600">
                {analytics.click_rate?.toFixed(1) || 0}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




