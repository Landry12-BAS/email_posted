import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { Plus, Trash2, ShieldCheck, ShieldOff, RefreshCw } from 'lucide-react';

type AdminUser = {
  id: string;
  email: string;
  name?: string | null;
  is_admin: boolean;
  created_at: string;
};

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: '',
    password: '',
    name: '',
    is_admin: false,
  });

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }, [users]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users');
      const raw = (res.data.users || []) as Array<any>;
      setUsers(
        raw.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          is_admin: !!u.is_admin,
          created_at: u.created_at,
        }))
      );
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleAdmin = async (user: AdminUser) => {
    setBusyUserId(user.id);
    try {
      const res = await api.patch(`/admin/users/${user.id}`, { is_admin: !user.is_admin });
      const updated = res.data.user as any;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                name: updated.name,
                is_admin: !!updated.is_admin,
              }
            : u
        )
      );
      toast.success(!user.is_admin ? 'Granted admin access' : 'Removed admin access');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update user');
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (user: AdminUser) => {
    if (!confirm(`Delete user ${user.email}? This cannot be undone.`)) return;
    setBusyUserId(user.id);
    try {
      await api.delete(`/admin/users/${user.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      toast.success('User deleted');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete user');
    } finally {
      setBusyUserId(null);
    }
  };

  const createUser = async () => {
    if (!createForm.email || !createForm.password) {
      toast.error('Email and password are required');
      return;
    }
    try {
      await api.post('/admin/users', {
        email: createForm.email,
        password: createForm.password,
        name: createForm.name || undefined,
        is_admin: createForm.is_admin,
      });
      toast.success('User created');
      setShowCreate(false);
      setCreateForm({ email: '', password: '', name: '', is_admin: false });
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create user');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin</h1>
          <p className="text-gray-600 mt-1">Manage users and admin access</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchUsers}
            className="btn btn-secondary flex items-center gap-2"
            disabled={loading}
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <button onClick={() => setShowCreate(true)} className="btn btn-primary flex items-center gap-2">
            <Plus size={20} />
            New User
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left">
                <th className="px-6 py-3 font-semibold text-gray-700">Email</th>
                <th className="px-6 py-3 font-semibold text-gray-700">Name</th>
                <th className="px-6 py-3 font-semibold text-gray-700">Admin</th>
                <th className="px-6 py-3 font-semibold text-gray-700">Created</th>
                <th className="px-6 py-3 font-semibold text-gray-700 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {sortedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-gray-900">{u.email}</td>
                  <td className="px-6 py-4 text-gray-700">{u.name || '-'}</td>
                  <td className="px-6 py-4">
                    {u.is_admin ? (
                      <span className="inline-flex items-center gap-2 px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">
                        <ShieldCheck size={14} /> Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded">
                        <ShieldOff size={14} /> User
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {u.created_at ? new Date(u.created_at).toLocaleString() : '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        className="btn btn-secondary"
                        onClick={() => toggleAdmin(u)}
                        disabled={busyUserId === u.id}
                        title={u.is_admin ? 'Remove admin' : 'Make admin'}
                      >
                        {u.is_admin ? 'Remove admin' : 'Make admin'}
                      </button>
                      <button
                        className="btn btn-danger flex items-center justify-center gap-2"
                        onClick={() => deleteUser(u)}
                        disabled={busyUserId === u.id}
                        title="Delete user"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sortedUsers.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-gray-600" colSpan={5}>
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Create User</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  className="input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                  type="password"
                  className="input"
                  value={createForm.password}
                  onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name (optional)</label>
                <input
                  type="text"
                  className="input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={createForm.is_admin}
                  onChange={(e) => setCreateForm((p) => ({ ...p, is_admin: e.target.checked }))}
                />
                Make this user an admin
              </label>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={createUser}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

