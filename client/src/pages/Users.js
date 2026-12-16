import React, { useEffect, useState } from 'react';
import Alert from 'components/Alert';
import { useSession } from 'context/SessionContext';
import { FEATURES } from 'lib/features';

const inputClass = 'appearance-none block w-full border border-gray-300 rounded-lg h-10 px-3 text-sm';

const newUserForm = (departmentId = '') => ({
  username: '', email: '', password: '', role: 'staff', departmentId, permissions: ['pos'],
});

/** Checkbox list of dashboard features. */
const FeaturePicker = ({ value, onChange, disabled }) => (
  <div className="grid sm:grid-cols-2 gap-2">
    {FEATURES.map((f) => (
      <label key={f.key} className={`flex items-start gap-2 p-2 rounded-lg border ${value.includes(f.key) ? 'border-teal-400 bg-teal-50' : 'border-gray-200'} ${disabled ? 'opacity-60' : 'cursor-pointer'}`}>
        <input
          type="checkbox"
          className="mt-1"
          disabled={disabled}
          checked={disabled || value.includes(f.key)}
          onChange={(e) => onChange(e.target.checked ? [...value, f.key] : value.filter((k) => k !== f.key))}
        />
        <span>
          <span className="block text-sm font-semibold">{f.label}</span>
          <span className="block text-xs text-gray-500">{f.description}</span>
        </span>
      </label>
    ))}
  </div>
);

/** Create / edit form, used in a modal. */
const UserForm = ({ initial, departments, isEdit, isSelf, isOwner, onCancel, onSave }) => {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const set = (k, v) => setForm({ ...form, [k]: v });
  const lockedRole = isSelf || isOwner;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim()) return setError('Name is required');
    if (!isEdit && !form.email.trim()) return setError('Email is required');
    if (!isEdit && form.password.length < 6) return setError('Password must be at least 6 characters');
    if (isEdit && form.password && form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.role === 'staff' && !form.departmentId) return setError('Choose the department this user works in');
    const body = { ...form };
    if (isEdit) {
      delete body.email;
      if (!body.password) delete body.password;
    }
    const err = await onSave(body);
    if (err) setError(err);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert errorMsg={error} color="red" />}
      <div className="grid md:grid-cols-2 gap-3">
        <label className="text-xs font-semibold text-gray-600">Full name *
          <input className={inputClass} value={form.username} onChange={(e) => set('username', e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-gray-600">Email (used to log in) *
          <input className={inputClass} type="email" value={form.email} disabled={isEdit} onChange={(e) => set('email', e.target.value)} />
        </label>
        <label className="text-xs font-semibold text-gray-600">{isEdit ? 'New password (leave empty to keep)' : 'Password *'}
          <input className={inputClass} type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 6 characters" />
        </label>
        <label className="text-xs font-semibold text-gray-600">Department {form.role === 'staff' ? '*' : '(optional for admins)'}
          <select className={inputClass} value={form.departmentId || ''} onChange={(e) => set('departmentId', e.target.value)}>
            <option value="">— Choose —</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}{d.active ? '' : ' (disabled)'}</option>)}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="text-xs font-semibold text-gray-600 mb-1">Role</legend>
        <div className="flex flex-col sm:flex-row gap-2">
          {[
            ['staff', 'Staff', 'Sees only the features you tick below, for their department only'],
            ['admin', 'Admin', 'Sees everything in every department and can manage users'],
          ].map(([value, label, hint]) => (
            <label key={value} className={`flex-1 flex gap-2 p-2 rounded-lg border ${form.role === value ? 'border-teal-400 bg-teal-50' : 'border-gray-200'} ${lockedRole ? 'opacity-60' : 'cursor-pointer'}`}>
              <input type="radio" name="role" value={value} disabled={lockedRole} checked={form.role === value} onChange={() => set('role', value)} />
              <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-gray-500">{hint}</span></span>
            </label>
          ))}
        </div>
        {lockedRole && <p className="text-xs text-gray-500 mt-1">{isSelf ? 'You cannot change your own role.' : 'The organization owner is always an admin.'}</p>}
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold text-gray-600 mb-1">What this user can see on the dashboard</legend>
        <FeaturePicker value={form.permissions} onChange={(v) => set('permissions', v)} disabled={form.role === 'admin'} />
        {form.role === 'admin' && <p className="text-xs text-gray-500 mt-1">Admins always have every feature.</p>}
      </fieldset>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="border rounded-lg px-4 py-2 text-sm">Cancel</button>
        <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold">{isEdit ? 'Save' : 'Create user'}</button>
      </div>
    </form>
  );
};

const Users = () => {
  const { session, departmentId: selectedDept } = useSession();
  const departments = session.departments;
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState(selectedDept !== 'all' ? selectedDept : '');
  const [modal, setModal] = useState(null); // { mode: 'new' } | { mode: 'edit', user }
  const [message, setMessage] = useState(null);

  const load = async () => {
    setLoading(true);
    const res = await fetch(`/api/users${filterDept ? `?departmentId=${filterDept}` : ''}`);
    const content = await res.json();
    setLoading(false);
    if (content.error) setMessage({ color: 'red', text: content.message });
    else setUsers(content.data);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [filterDept]);

  const send = async (url, method, body) => {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  };

  const save = async (body) => {
    const content = modal.mode === 'edit'
      ? await send(`/api/users/${modal.user._id}`, 'PATCH', body)
      : await send('/api/users', 'POST', body);
    if (content.error) return content.message;
    setModal(null);
    setMessage({ color: 'green', text: content.message });
    load();
    return null;
  };

  const toggleActive = async (u) => {
    if (u.active !== false && !window.confirm(`Disable ${u.username}? They will be logged out and cannot log in until enabled again.`)) return;
    const content = await send(`/api/users/${u._id}`, 'PATCH', { active: u.active === false });
    setMessage({ color: content.error ? 'red' : 'green', text: content.message });
    load();
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.username}? This cannot be undone.`)) return;
    const content = await send(`/api/users/${u._id}`, 'DELETE');
    setMessage({ color: content.error ? 'red' : 'green', text: content.message });
    load();
  };

  const featureLabel = (key) => (FEATURES.find((f) => f.key === key) || { label: key }).label;
  const ownerEmail = session.organization && session.organization.creatorEmail;

  return (
    <div className="bg-teal-50 py-4 px-4 md:px-10">
      <div className="flex flex-wrap justify-between items-end gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 mb-1">Users & access</h1>
          <p className="text-sm text-gray-600">Add staff to a department and choose which features they can see.</p>
        </div>
        <div className="flex gap-2 items-center">
          <select className="border border-gray-300 rounded-lg h-10 px-2 text-sm bg-white" value={filterDept} onChange={(e) => setFilterDept(e.target.value)} aria-label="Filter by department">
            <option value="">All departments</option>
            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <button type="button" onClick={() => setModal({ mode: 'new' })} className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 h-10 text-sm font-semibold">Add user</button>
        </div>
      </div>

      {message && <Alert errorMsg={message.text} color={message.color} />}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs font-semibold tracking-wide text-left text-gray-500 uppercase border-b bg-gray-50">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Can see</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan="6" className="px-4 py-6 text-center text-gray-500">Loading…</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan="6" className="px-4 py-6 text-center text-gray-500">No users yet.</td></tr>
            ) : users.map((u) => (
              <tr key={u._id} className={u.active === false ? 'opacity-60' : ''}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{u.username}{u._id === session.user._id && <span className="text-xs text-gray-500"> (you)</span>}</div>
                  <div className="text-xs text-gray-500">{u.email}</div>
                </td>
                <td className="px-4 py-3">{u.departmentId ? u.departmentId.name : <span className="text-gray-400">—</span>}</td>
                <td className="px-4 py-3">{u.role === 'admin' ? <span className="px-2 py-1 rounded-full bg-purple-100 text-purple-700 text-xs">Admin</span> : 'Staff'}</td>
                <td className="px-4 py-3 text-xs">
                  {u.role === 'admin' ? 'Everything' : (u.permissions.length ? u.permissions.map(featureLabel).join(', ') : <span className="text-red-600">Nothing yet</span>)}
                </td>
                <td className="px-4 py-3">
                  {u.active === false
                    ? <span className="px-2 py-1 rounded-full bg-gray-200 text-gray-600 text-xs">Disabled</span>
                    : <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs">Active</span>}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-right">
                  <button type="button" onClick={() => setModal({ mode: 'edit', user: u })} className="border rounded-lg px-3 py-1 mr-1 hover:bg-gray-50">Edit</button>
                  {u._id !== session.user._id && u.email !== ownerEmail && (
                    <>
                      <button type="button" onClick={() => toggleActive(u)} className="border rounded-lg px-3 py-1 mr-1 hover:bg-gray-50">{u.active === false ? 'Enable' : 'Disable'}</button>
                      <button type="button" onClick={() => remove(u)} className="border border-red-200 text-red-700 rounded-lg px-3 py-1 hover:bg-red-50">Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-gray-900 bg-opacity-50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 my-8">
            <h2 className="text-lg font-semibold mb-4">{modal.mode === 'edit' ? `Edit ${modal.user.username}` : 'Add user'}</h2>
            <UserForm
              isEdit={modal.mode === 'edit'}
              isSelf={modal.mode === 'edit' && modal.user._id === session.user._id}
              isOwner={modal.mode === 'edit' && modal.user.email === ownerEmail}
              departments={departments}
              initial={modal.mode === 'edit' ? {
                username: modal.user.username || '',
                email: modal.user.email,
                password: '',
                role: modal.user.role,
                departmentId: modal.user.departmentId ? modal.user.departmentId._id : '',
                permissions: modal.user.permissions || [],
              } : newUserForm(filterDept)}
              onCancel={() => setModal(null)}
              onSave={save}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
