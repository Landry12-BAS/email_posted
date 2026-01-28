import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Mail, Users, FileText, TrendingUp, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

interface Stats {
  campaigns: number;
  contacts: number;
  templates: number;
  sent: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    campaigns: 0,
    contacts: 0,
    templates: 0,
    sent: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [campaignsRes, contactsRes, templatesRes] = await Promise.all([
        api.get('/campaigns'),
        api.get('/contacts/lists'),
        api.get('/templates'),
      ]);

      const campaigns = campaignsRes.data.campaigns || [];
      const sent = campaigns.filter((c: any) => c.status === 'sent').length;

      let totalContacts = 0;
      for (const list of contactsRes.data.lists || []) {
        const contacts = await api.get(`/contacts/lists/${list.id}/contacts`);
        totalContacts += contacts.data.contacts?.length || 0;
      }

      setStats({
        campaigns: campaigns.length,
        contacts: totalContacts,
        templates: templatesRes.data.templates?.length || 0,
        sent,
      });
    } catch (error) {
      toast.error('Failed to load dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back! Here's your overview.</p>
        </div>
        <Link to="/campaigns/new" className="btn btn-primary flex items-center gap-2">
          <Plus size={20} />
          New Campaign
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Campaigns</p>
              <p className="text-3xl font-bold text-gray-900">{stats.campaigns}</p>
            </div>
            <div className="p-3 bg-primary-100 rounded-lg">
              <Mail className="text-primary-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Contacts</p>
              <p className="text-3xl font-bold text-gray-900">{stats.contacts}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Users className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Templates</p>
              <p className="text-3xl font-bold text-gray-900">{stats.templates}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <FileText className="text-purple-600" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Emails Sent</p>
              <p className="text-3xl font-bold text-gray-900">{stats.sent}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <TrendingUp className="text-blue-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link
              to="/campaigns/new"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
            >
              <Mail size={20} className="text-primary-600" />
              <div>
                <p className="font-medium text-gray-900">Create New Campaign</p>
                <p className="text-sm text-gray-600">Send bulk emails to your contacts</p>
              </div>
            </Link>
            <Link
              to="/contacts"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
            >
              <Users size={20} className="text-primary-600" />
              <div>
                <p className="font-medium text-gray-900">Manage Contacts</p>
                <p className="text-sm text-gray-600">Add or organize your email lists</p>
              </div>
            </Link>
            <Link
              to="/templates"
              className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors"
            >
              <FileText size={20} className="text-primary-600" />
              <div>
                <p className="font-medium text-gray-900">Create Template</p>
                <p className="text-sm text-gray-600">Design reusable email templates</p>
              </div>
            </Link>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Getting Started</h2>
          <div className="space-y-4 text-sm text-gray-600">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-medium">
                1
              </div>
              <div>
                <p className="font-medium text-gray-900 mb-1">Add Email Account</p>
                <p>Configure your SMTP settings to start sending emails</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-medium">
                2
              </div>
              <div>
                <p className="font-medium text-gray-900 mb-1">Import Contacts</p>
                <p>Create contact lists and add your recipients</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-medium">
                3
              </div>
              <div>
                <p className="font-medium text-gray-900 mb-1">Create Campaign</p>
                <p>Design your email and send it to your contacts</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}




