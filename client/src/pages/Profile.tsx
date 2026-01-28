import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Camera, KeyRound, Save } from 'lucide-react';

const validatePasswordStrength = (password: string, email?: string) => {
  if (password.length < 10) return 'Password must be at least 10 characters';
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if (!hasLower || !hasUpper || !hasNumber || !hasSymbol) {
    return 'Password must include uppercase, lowercase, a number, and a symbol';
  }
  const local = ((email || '').split('@')[0] || '').toLowerCase();
  if (local.length >= 3 && password.toLowerCase().includes(local)) {
    return 'Password should not contain your email';
  }
  return null;
};

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user?.name, user?.phone]);

  const avatarPreviewUrl = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile);
    return null;
  }, [avatarFile]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  const displayedAvatar = avatarPreviewUrl || user?.avatar_path || null;

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await api.patch('/users/me', { name, phone });
      await refreshUser();
      toast.success('Profile updated');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return;
    setSavingAvatar(true);
    try {
      const form = new FormData();
      form.append('avatar', avatarFile);
      await api.post('/users/me/avatar', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAvatarFile(null);
      await refreshUser();
      toast.success('Profile photo updated');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to upload photo');
    } finally {
      setSavingAvatar(false);
    }
  };

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    const pwError = validatePasswordStrength(newPassword, user?.email);
    if (pwError) {
      toast.error(pwError);
      return;
    }

    setSavingPassword(true);
    try {
      await api.post('/users/me/password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
        <p className="text-gray-600 mt-1">Manage your account details</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-1">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Profile Photo</h2>

          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center">
              {displayedAvatar ? (
                <img src={displayedAvatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gray-500 font-semibold text-lg">
                  {(user?.name || user?.email || 'U').slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1">
              <label className="inline-flex items-center gap-2 btn btn-secondary cursor-pointer">
                <Camera size={18} />
                Choose photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                />
              </label>

              <div className="mt-3">
                <button
                  className="btn btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={uploadAvatar}
                  disabled={!avatarFile || savingAvatar}
                >
                  {savingAvatar ? 'Uploading...' : 'Upload'}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">JPG/PNG/GIF/WEBP up to 5MB.</p>
            </div>
          </div>
        </div>

        <div className="card lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Account Info</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input className="input bg-gray-50" value={user?.email || ''} disabled />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Add phone number"
              />
              <p className="text-xs text-gray-500 mt-1">Leave empty to remove.</p>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              className="btn btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={saveProfile}
              disabled={savingProfile}
            >
              <Save size={18} />
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </div>

        <div className="card lg:col-span-3">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Reset / Change Password</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current password</label>
              <input
                type="password"
                className="input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New password</label>
              <input
                type="password"
                className="input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
              <p className="text-xs text-gray-500 mt-2">
                Use 10+ characters with uppercase, lowercase, a number, and a symbol.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm new password</label>
              <input
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              className="btn btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={changePassword}
              disabled={savingPassword}
            >
              <KeyRound size={18} />
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

