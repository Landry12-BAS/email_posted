import { useState, useEffect } from 'react';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Mail, Trash2, Edit2, CheckCircle } from 'lucide-react';

interface EmailAccount {
  id: string;
  name: string;
  email: string;
  smtp_host: string;
  smtp_port: number;
  smtp_secure: boolean;
  is_default: boolean;
  created_at: string;
}

export default function EmailAccounts() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<EmailAccount | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_password: '',
    smtp_secure: true,
    is_default: false,
  });

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const response = await api.get('/email-accounts');
      setAccounts(response.data.accounts || []);
    } catch (error) {
      toast.error('Failed to load email accounts');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingAccount(null);
    setFormData({
      name: '',
      email: '',
      smtp_host: '',
      smtp_port: 587,
      smtp_user: '',
      smtp_password: '',
      smtp_secure: true,
      is_default: false,
    });
    setShowModal(true);
  };

  const handleEdit = (account: EmailAccount) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      email: account.email,
      smtp_host: account.smtp_host,
      smtp_port: account.smtp_port,
      smtp_user: account.email, // Usually same as email
      smtp_password: '', // Don't show existing password
      smtp_secure: account.smtp_secure,
      is_default: account.is_default,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.email || !formData.smtp_host || !formData.smtp_user) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!editingAccount && !formData.smtp_password) {
      toast.error('Password is required for new accounts');
      return;
    }

    try {
      if (editingAccount) {
        await api.put(`/email-accounts/${editingAccount.id}`, formData);
        toast.success('Email account updated');
      } else {
        await api.post('/email-accounts', formData);
        toast.success('Email account created');
      }
      setShowModal(false);
      fetchAccounts();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save email account');
    }
  };

  const handleDelete = async (accountId: string) => {
    if (!confirm('Are you sure you want to delete this email account?')) return;

    try {
      await api.delete(`/email-accounts/${accountId}`);
      toast.success('Email account deleted');
      fetchAccounts();
    } catch (error) {
      toast.error('Failed to delete email account');
    }
  };

  const getCommonSMTP = () => {
    const common = [
      { name: 'Gmail', host: 'smtp.gmail.com', port: 587, secure: false },
      { name: 'Outlook', host: 'smtp-mail.outlook.com', port: 587, secure: false },
      { name: 'Yahoo', host: 'smtp.mail.yahoo.com', port: 587, secure: false },
      { name: 'Custom', host: '', port: 587, secure: false },
    ];
    return common;
  };

  type CommonSMTPProvider = ReturnType<typeof getCommonSMTP>[number];

  const applyCommonSMTP = (provider: CommonSMTPProvider) => {
    setFormData({
      ...formData,
      smtp_host: provider.host,
      smtp_port: provider.port,
      smtp_secure: provider.secure,
    });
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
          <h1 className="text-3xl font-bold text-gray-900">Email Accounts</h1>
          <p className="text-gray-600 mt-1">Configure SMTP settings for sending emails</p>
        </div>
        <button onClick={handleCreate} className="btn btn-primary flex items-center gap-2">
          <Plus size={20} />
          Add Account
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="card text-center py-12">
          <Mail className="mx-auto text-gray-400 mb-4" size={48} />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No email accounts</h3>
          <p className="text-gray-600 mb-6">Add an email account to start sending campaigns</p>
          <button onClick={handleCreate} className="btn btn-primary inline-flex items-center gap-2">
            <Plus size={20} />
            Add Email Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts.map((account) => (
            <div key={account.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 bg-primary-100 rounded-lg">
                  <Mail className="text-primary-600" size={24} />
                </div>
                {account.is_default && (
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
                    Default
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">{account.name}</h3>
              <p className="text-sm text-gray-600 mb-4">{account.email}</p>
              <div className="text-xs text-gray-500 space-y-1 mb-4">
                <p>Host: {account.smtp_host}</p>
                <p>Port: {account.smtp_port}</p>
                <p>Secure: {account.smtp_secure ? 'Yes' : 'No'}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(account)}
                  className="btn btn-secondary flex-1 flex items-center justify-center gap-2"
                >
                  <Edit2 size={16} />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(account.id)}
                  className="btn btn-danger flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Account Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingAccount ? 'Edit Email Account' : 'Add Email Account'}
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  placeholder="My Gmail Account"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value, smtp_user: e.target.value })}
                  className="input"
                  placeholder="your@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  SMTP Provider (Quick Setup)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {getCommonSMTP().map((provider) => (
                    <button
                      key={provider.name}
                      type="button"
                      onClick={() => applyCommonSMTP(provider)}
                      className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-left"
                    >
                      {provider.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Host *</label>
                  <input
                    type="text"
                    value={formData.smtp_host}
                    onChange={(e) => setFormData({ ...formData, smtp_host: e.target.value })}
                    className="input"
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Port *</label>
                  <input
                    type="number"
                    value={formData.smtp_port}
                    onChange={(e) => setFormData({ ...formData, smtp_port: parseInt(e.target.value) })}
                    className="input"
                    placeholder="587"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">SMTP Username *</label>
                <input
                  type="text"
                  value={formData.smtp_user}
                  onChange={(e) => setFormData({ ...formData, smtp_user: e.target.value })}
                  className="input"
                  placeholder="your@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  SMTP Password {!editingAccount && '*'}
                </label>
                <input
                  type="password"
                  value={formData.smtp_password}
                  onChange={(e) => setFormData({ ...formData, smtp_password: e.target.value })}
                  className="input"
                  placeholder={editingAccount ? 'Leave blank to keep current' : 'Your email password'}
                />
                {editingAccount && (
                  <p className="text-xs text-gray-500 mt-1">Leave blank to keep current password</p>
                )}
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.smtp_secure}
                    onChange={(e) => setFormData({ ...formData, smtp_secure: e.target.checked })}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">Use secure connection (TLS/SSL)</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_default"
                  checked={formData.is_default}
                  onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="is_default" className="text-sm text-gray-700 cursor-pointer">
                  Set as default account
                </label>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Note:</strong> For Gmail, you may need to use an "App Password" instead of your regular password. Enable 2-Step Verification and generate an App Password in your Google Account settings.
                </p>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button onClick={handleSave} className="btn btn-primary flex-1">
                {editingAccount ? 'Update' : 'Create'} Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




