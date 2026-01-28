import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

type SettingsData = {
  timezone: string;
  time_format: '24h' | '12h';
  date_format: 'DD-MM-YYYY' | 'MM-DD-YYYY';
  notifications_disabled: boolean;
  notify_sms_credit_low: boolean;
  notify_invoices_by_email: boolean;
  support_access_allowed: boolean;
  language: string;
};

type SettingsSection = { key: string; label: string; group?: string };

const sections: SettingsSection[] = [
  { key: 'profile', label: 'Profile', group: 'Personal settings' },
  { key: 'general', label: 'General', group: 'Personal settings' },
  { key: 'language', label: 'Language', group: 'Personal settings' },
  { key: 'users', label: 'Users', group: 'Organization settings' },
  { key: 'senders', label: 'Senders, domains, IPs', group: 'Organization settings' },
  { key: 'smtp-api', label: 'SMTP & API', group: 'Organization settings' },
  { key: 'aura', label: 'Aura AI control center', group: 'Organization settings' },
  { key: 'security', label: 'Security', group: 'Organization settings' },
  { key: 'deliverability', label: 'Deliverability Center', group: 'Organization settings' },
  { key: 'custom-objects', label: 'Custom objects', group: 'Data Management' },
  { key: 'data-feeds', label: 'Data feeds', group: 'Data Management' },
  { key: 'crm-contacts', label: 'Contacts', group: 'CRM' },
  { key: 'crm-companies', label: 'Companies', group: 'CRM' },
  { key: 'crm-deals', label: 'Deals', group: 'CRM' },
  { key: 'marketing-campaigns', label: 'Campaigns', group: 'Marketing' },
  { key: 'conversations-inbox', label: 'Inbox', group: 'Conversations' },
  { key: 'conversations-meetings', label: 'Meetings', group: 'Conversations' },
];

const timezones = [
  { value: 'Europe/Prague', label: '(GMT+01:00) Prague' },
  { value: 'UTC', label: '(GMT+00:00) UTC' },
  { value: 'Europe/London', label: '(GMT+00:00) London' },
  { value: 'Europe/Paris', label: '(GMT+01:00) Paris' },
  { value: 'America/New_York', label: '(GMT-05:00) New York' },
  { value: 'America/Los_Angeles', label: '(GMT-08:00) Los Angeles' },
  { value: 'Africa/Abidjan', label: '(GMT+00:00) Abidjan' },
];

const defaultSettings: SettingsData = {
  timezone: 'UTC',
  time_format: '24h',
  date_format: 'DD-MM-YYYY',
  notifications_disabled: false,
  notify_sms_credit_low: false,
  notify_invoices_by_email: false,
  support_access_allowed: true,
  language: 'en',
};

export default function Settings() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const section = useMemo(() => {
    const match = location.pathname.match(/\/settings\/([^/]+)/);
    const key = match?.[1] || 'general';
    return sections.some((s) => s.key === key) ? key : 'general';
  }, [location.pathname]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);

  const grouped = useMemo(() => {
    const groups: Array<{ group: string; items: SettingsSection[] }> = [];
    for (const s of sections) {
      const g = s.group || 'Other';
      let target = groups.find((x) => x.group === g);
      if (!target) {
        target = { group: g, items: [] };
        groups.push(target);
      }
      target.items.push(s);
    }
    return groups;
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/me');
      setSettings({ ...defaultSettings, ...(res.data.settings || {}) });
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.put('/settings/me', settings);
      setSettings({ ...defaultSettings, ...(res.data.settings || {}) });
      toast.success('Settings saved');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
        </div>
      );
    }

    const title = sections.find((s) => s.key === section)?.label || 'Settings';

    const shortcutCard = (props: { title: string; description: string; to: string; cta: string }) => (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{props.title}</h3>
        <p className="text-gray-600 mb-4">{props.description}</p>
        <Link to={props.to} className="btn btn-primary inline-flex items-center">
          {props.cta}
        </Link>
      </div>
    );

    if (section === 'profile') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Profile</h2>
          <div className="mt-6 space-y-6">
            {shortcutCard({
              title: 'Profile settings',
              description: 'Update your profile photo, phone number, and password.',
              to: '/profile',
              cta: 'Open Profile',
            })}
          </div>
        </div>
      );
    }

    if (section === 'users') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Users</h2>
          <div className="mt-6 space-y-6">
            {user?.is_admin
              ? shortcutCard({
                  title: 'User management',
                  description: 'Create users, delete users, and manage admin access.',
                  to: '/admin/users',
                  cta: 'Open Admin Users',
                })
              : (
                <div className="card">
                  <p className="text-gray-700 font-medium">Admin access required</p>
                  <p className="text-gray-600 mt-1">Only admins can manage users.</p>
                </div>
              )}
          </div>
        </div>
      );
    }

    if (section === 'smtp-api') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">SMTP & API</h2>
          <div className="mt-6 space-y-6">
            {shortcutCard({
              title: 'SMTP accounts',
              description: 'Manage SMTP credentials used to send campaigns.',
              to: '/email-accounts',
              cta: 'Open Email Accounts',
            })}
          </div>
        </div>
      );
    }

    if (section === 'crm-contacts') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Contacts</h2>
          <div className="mt-6 space-y-6">
            {shortcutCard({
              title: 'Contact lists',
              description: 'Create lists, add contacts, and import CSV files.',
              to: '/contacts',
              cta: 'Open Contacts',
            })}
          </div>
        </div>
      );
    }

    if (section === 'marketing-campaigns') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Campaigns</h2>
          <div className="mt-6 space-y-6">
            {shortcutCard({
              title: 'Campaigns',
              description: 'Create, schedule, and send email campaigns.',
              to: '/campaigns',
              cta: 'Open Campaigns',
            })}
          </div>
        </div>
      );
    }

    if (section === 'security') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Security</h2>
          <div className="mt-6 space-y-6">
            {shortcutCard({
              title: 'Change password',
              description: 'Update your password from your profile page.',
              to: '/profile',
              cta: 'Go to Profile',
            })}
          </div>
        </div>
      );
    }

    if (section === 'language') {
      return (
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-3xl font-bold text-gray-900">Language</h2>
            <button
              className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={save}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
          <div className="mt-6 card">
            <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
            <select
              className="input max-w-md"
              value={settings.language}
              onChange={(e) => setSettings((p) => ({ ...p, language: e.target.value }))}
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
              <option value="pt">Português</option>
            </select>
            <p className="text-xs text-gray-500 mt-2">This updates your saved preference (UI translation can be added next).</p>
          </div>
        </div>
      );
    }

    if (section !== 'general') {
      return (
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
          <div className="mt-6 card">
            <p className="text-gray-700 font-medium">This section is available in the menu.</p>
            <p className="text-gray-600 mt-1">
              Tell me what settings you want here, and I’ll implement them next.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold text-gray-900">General</h2>
          <button
            className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>

        <div className="mt-8 space-y-8">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Date and Time</h3>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time zone</label>
                <select
                  className="input max-w-md"
                  value={settings.timezone}
                  onChange={(e) => setSettings((p) => ({ ...p, timezone: e.target.value }))}
                >
                  {timezones.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time format</label>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="time_format"
                      checked={settings.time_format === '24h'}
                      onChange={() => setSettings((p) => ({ ...p, time_format: '24h' }))}
                    />
                    24 hours
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="time_format"
                      checked={settings.time_format === '12h'}
                      onChange={() => setSettings((p) => ({ ...p, time_format: '12h' }))}
                    />
                    12 hours
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date format</label>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="date_format"
                      checked={settings.date_format === 'DD-MM-YYYY'}
                      onChange={() => setSettings((p) => ({ ...p, date_format: 'DD-MM-YYYY' }))}
                    />
                    DD-MM-YYYY
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="date_format"
                      checked={settings.date_format === 'MM-DD-YYYY'}
                      onChange={() => setSettings((p) => ({ ...p, date_format: 'MM-DD-YYYY' }))}
                    />
                    MM-DD-YYYY
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notifications</h3>
            <div className="space-y-4">
              <label className="flex items-center gap-3 text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={settings.notifications_disabled}
                  onChange={(e) => setSettings((p) => ({ ...p, notifications_disabled: e.target.checked }))}
                />
                Deactivate notifications about Brevo activity
              </label>

              <label className="flex items-center gap-3 text-sm text-gray-800">
                <input
                  type="checkbox"
                  checked={settings.notify_sms_credit_low}
                  onChange={(e) => setSettings((p) => ({ ...p, notify_sms_credit_low: e.target.checked }))}
                />
                Receive an email when your SMS credit falls below the threshold you set
              </label>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Invoices</h3>
            <label className="flex items-center gap-3 text-sm text-gray-800">
              <input
                type="checkbox"
                checked={settings.notify_invoices_by_email}
                onChange={(e) => setSettings((p) => ({ ...p, notify_invoices_by_email: e.target.checked }))}
              />
              Do you want to receive your invoices by email when you renew your plan?
            </label>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Account Access</h3>
            <label className="flex items-center gap-3 text-sm text-gray-800">
              <input
                type="checkbox"
                checked={settings.support_access_allowed}
                onChange={(e) => setSettings((p) => ({ ...p, support_access_allowed: e.target.checked }))}
              />
              Do you authorize Brevo to access your account to provide support?
            </label>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex gap-8">
      <div className="w-80 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.group}>
              <p className="text-xs uppercase tracking-wide text-gray-500 mb-2">{g.group}</p>
              <div className="space-y-1">
                {g.items.map((item) => {
                  const active = item.key === section;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => navigate(`/settings/${item.key}`)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        active ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0">{renderContent()}</div>
    </div>
  );
}

