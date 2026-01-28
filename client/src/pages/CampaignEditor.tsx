import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import toast from 'react-hot-toast';
import EmailEditor from '../components/EmailEditor';
import { Save, Send, Eye, Smartphone, Monitor } from 'lucide-react';

export default function CampaignEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [emailAccountId, setEmailAccountId] = useState('');
  const [listIds, setListIds] = useState<string[]>([]);
  const [emailAccounts, setEmailAccounts] = useState<any[]>([]);
  const [contactLists, setContactLists] = useState<any[]>([]);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [accountsRes, listsRes] = await Promise.all([
        api.get('/email-accounts'),
        api.get('/contacts/lists'),
      ]);

      setEmailAccounts(accountsRes.data.accounts || []);
      setContactLists(listsRes.data.lists || []);

      if (accountsRes.data.accounts?.length > 0) {
        const defaultAccount = accountsRes.data.accounts.find((a: any) => a.is_default) || accountsRes.data.accounts[0];
        setEmailAccountId(defaultAccount.id);
      }

      if (id) {
        const campaignRes = await api.get(`/campaigns/${id}`);
        const campaign = campaignRes.data.campaign;
        setName(campaign.name);
        setSubject(campaign.subject);
        setHtmlContent(campaign.html_content);
        setEmailAccountId(campaign.email_account_id);
        // Note: listIds would need to be fetched from campaign recipients
      }
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleSave = async () => {
    if (!name || !subject || !htmlContent || !emailAccountId) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        await api.post('/campaigns', {
          name,
          subject,
          html_content: htmlContent,
          email_account_id: emailAccountId,
          list_ids: listIds,
        });
        toast.success('Campaign created successfully');
      } else {
        await api.put(`/campaigns/${id}`, {
          name,
          subject,
          html_content: htmlContent,
          email_account_id: emailAccountId,
        });
        toast.success('Campaign updated successfully');
      }
      navigate('/campaigns');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async () => {
    if (!name || !subject || !htmlContent || !emailAccountId) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (listIds.length === 0) {
      toast.error('Please select at least one contact list');
      return;
    }

    if (!confirm('Are you sure you want to send this campaign? This action cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      let campaignId = id;
      if (isNew) {
        const createRes = await api.post('/campaigns', {
          name,
          subject,
          html_content: htmlContent,
          email_account_id: emailAccountId,
          list_ids: listIds,
        });
        campaignId = createRes.data.campaign.id;
      }

      await api.post(`/campaigns/${campaignId}/send`);
      toast.success('Campaign sent successfully!');
      navigate('/campaigns');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send campaign');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {isNew ? 'Create Campaign' : 'Edit Campaign'}
        </h1>
        <p className="text-gray-600 mt-1">
          {isNew ? 'Design and send your email campaign' : 'Update your campaign details'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Campaign Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="My Email Campaign"
            />
          </div>

          <div className="card">
            <EmailEditor
              content={htmlContent}
              onChange={setHtmlContent}
              subject={subject}
              onSubjectChange={setSubject}
            />
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Preview</h3>
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setPreviewMode('desktop')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  previewMode === 'desktop'
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Monitor size={18} />
                Desktop
              </button>
              <button
                onClick={() => setPreviewMode('mobile')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  previewMode === 'mobile'
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Smartphone size={18} />
                Mobile
              </button>
            </div>
            <div
              className={`border border-gray-300 rounded-lg overflow-auto bg-white ${
                previewMode === 'mobile' ? 'max-w-sm mx-auto' : 'w-full'
              }`}
              style={{ minHeight: '400px' }}
            >
              <div
                className="p-6"
                style={{
                  maxWidth: previewMode === 'mobile' ? '375px' : '100%',
                  margin: '0 auto',
                }}
                dangerouslySetInnerHTML={{ __html: htmlContent || '<p class="text-gray-400">Your email preview will appear here</p>' }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Account *
                </label>
                <select
                  value={emailAccountId}
                  onChange={(e) => setEmailAccountId(e.target.value)}
                  className="input"
                  required
                >
                  <option value="">Select account</option>
                  {emailAccounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name} ({account.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Lists *
                </label>
                <div className="space-y-2 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3">
                  {contactLists.length === 0 ? (
                    <p className="text-sm text-gray-500">No contact lists available</p>
                  ) : (
                    contactLists.map((list) => (
                      <label key={list.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={listIds.includes(list.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setListIds([...listIds, list.id]);
                            } else {
                              setListIds(listIds.filter((id) => id !== list.id));
                            }
                          }}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm text-gray-700">{list.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex flex-col gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn btn-secondary w-full flex items-center justify-center gap-2"
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                onClick={handleSend}
                disabled={loading || saving}
                className="btn btn-primary w-full flex items-center justify-center gap-2"
              >
                <Send size={18} />
                {loading ? 'Sending...' : 'Send Campaign'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}




