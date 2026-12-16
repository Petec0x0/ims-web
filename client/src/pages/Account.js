import React, { useState } from 'react';
import Alert from 'components/Alert';
import { useSession } from 'context/SessionContext';
import { FEATURES } from 'lib/features';

const inputClass = 'appearance-none block w-full border border-gray-300 rounded-lg h-10 px-3 text-sm';

/** Every user: see their access and change their own password. */
const Account = () => {
  const { session, isAdmin, activeDepartment, permissions } = useSession();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [message, setMessage] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      setMessage({ color: 'red', text: 'The new passwords do not match' });
      return;
    }
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
    });
    const content = await res.json();
    setMessage({ color: content.error ? 'red' : 'green', text: content.message });
    if (!content.error) setForm({ currentPassword: '', newPassword: '', confirm: '' });
  };

  return (
    <div className="bg-teal-50 py-4 px-4 md:px-10">
      <h1 className="text-2xl font-semibold text-gray-800 mb-4">My account</h1>
      <div className="grid gap-6 lg:grid-cols-2 max-w-5xl">
        <div className="bg-white rounded-xl shadow p-6 text-sm space-y-2">
          <p><span className="text-gray-500">Name:</span> {session.user.username}</p>
          <p><span className="text-gray-500">Email:</span> {session.user.email}</p>
          <p><span className="text-gray-500">Role:</span> {isAdmin ? 'Admin' : 'Staff'}</p>
          {!isAdmin && <p><span className="text-gray-500">Department:</span> {activeDepartment ? activeDepartment.name : '—'}</p>}
          <p><span className="text-gray-500">Access:</span> {isAdmin ? 'Everything' : (FEATURES.filter((f) => permissions.includes(f.key)).map((f) => f.label).join(', ') || 'Nothing yet — ask your administrator')}</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="font-semibold">Change password</h2>
          {message && <Alert errorMsg={message.text} color={message.color} />}
          <label className="block text-xs font-semibold text-gray-600">Current password
            <input type="password" autoComplete="current-password" className={inputClass} value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold text-gray-600">New password
            <input type="password" autoComplete="new-password" className={inputClass} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} placeholder="At least 6 characters" />
          </label>
          <label className="block text-xs font-semibold text-gray-600">Confirm new password
            <input type="password" autoComplete="new-password" className={inputClass} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </label>
          <div className="text-right">
            <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold">Change password</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Account;
