import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from 'components/Alert';
import { useSession } from 'context/SessionContext';

const emptyForm = { name: '', address: '', phone: '' };
const inputClass = 'appearance-none block w-full border border-gray-300 rounded-lg h-10 px-3 text-sm';

const Departments = () => {
  const { money, refresh: refreshSession, changeDepartment } = useSession();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null);

  const load = async () => {
    setLoading(true);
    const res = await fetch('/api/departments');
    const content = await res.json();
    setLoading(false);
    if (content.error) setMessage({ color: 'red', text: content.message });
    else setDepartments(content.data);
  };

  useEffect(() => { load(); }, []);

  const send = async (url, method, body) => {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const content = await res.json();
    setMessage({ color: content.error ? 'red' : 'green', text: content.message });
    if (!content.error) {
      await load();
      await refreshSession(); // keep the header's department list in sync
    }
    return !content.error;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setMessage({ color: 'red', text: 'Department name is required' });
      return;
    }
    const ok = editingId
      ? await send(`/api/departments/${editingId}`, 'PATCH', form)
      : await send('/api/departments', 'POST', form);
    if (ok) {
      setForm(emptyForm);
      setEditingId(null);
    }
  };

  const startEdit = (d) => {
    setEditingId(d._id);
    setForm({ name: d.name, address: d.address || '', phone: d.phone || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleActive = (d) => {
    if (d.active && !window.confirm(`Disable "${d.name}"? Its staff will not be able to log in to it until you enable it again.`)) return;
    send(`/api/departments/${d._id}`, 'PATCH', { active: !d.active });
  };

  const remove = (d) => {
    if (!window.confirm(`Delete "${d.name}"? This cannot be undone.`)) return;
    send(`/api/departments/${d._id}`, 'DELETE');
  };

  return (
    <div className="bg-teal-50 py-4 px-4 md:px-10">
      <h1 className="text-2xl font-semibold text-gray-800 mb-1">Departments</h1>
      <p className="text-sm text-gray-600 mb-4">Each department is a store or branch with its own stock, sales and staff. Brands, categories, suppliers and customers are shared.</p>

      {message && <Alert errorMsg={message.text} color={message.color} />}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-4 mb-6 grid gap-3 md:grid-cols-4 items-end">
        <label className="text-xs font-semibold text-gray-600">Name *
          <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ogui Road Branch" />
        </label>
        <label className="text-xs font-semibold text-gray-600">Address (printed on receipts)
          <input className={inputClass} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street, city" />
        </label>
        <label className="text-xs font-semibold text-gray-600">Phone
          <input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" />
        </label>
        <div className="flex gap-2">
          <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 h-10 text-sm font-semibold">
            {editingId ? 'Save changes' : 'Add department'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="border rounded-lg px-4 h-10 text-sm">Cancel</button>
          )}
        </div>
      </form>

      {loading ? <p className="text-gray-500">Loading…</p> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((d) => (
            <div key={d._id} className={`bg-white rounded-xl shadow p-4 ${d.active ? '' : 'opacity-60'}`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h2 className="font-semibold text-lg">{d.name}</h2>
                  <p className="text-xs text-gray-500">{[d.address, d.phone].filter(Boolean).join(' · ') || 'No address yet'}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${d.active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                  {d.active ? 'Active' : 'Disabled'}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm my-3">
                <div><dt className="text-gray-500 text-xs">Sales this month</dt><dd className="font-semibold">{money(d.stats.saleThisMonth)}</dd></div>
                <div><dt className="text-gray-500 text-xs">Orders this month</dt><dd className="font-semibold">{d.stats.ordersThisMonth}</dd></div>
                <div><dt className="text-gray-500 text-xs">Products</dt><dd className="font-semibold">{d.stats.totalProduct}</dd></div>
                <div><dt className="text-gray-500 text-xs">Stock value (cost)</dt><dd className="font-semibold">{money(d.stats.stockValue)}</dd></div>
                <div><dt className="text-gray-500 text-xs">Low / out of stock</dt><dd className="font-semibold"><span className="text-yellow-700">{d.stats.lowStockProduct}</span> / <span className="text-red-700">{d.stats.outOfStockProduct}</span></dd></div>
                <div><dt className="text-gray-500 text-xs">Users</dt><dd className="font-semibold">{d.stats.userCount}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-2 text-sm">
                <button type="button" onClick={() => { changeDepartment(d._id); navigate('/dashboard/overview'); }} className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-3 py-1">Open</button>
                <button type="button" onClick={() => startEdit(d)} className="border rounded-lg px-3 py-1 hover:bg-gray-50">Edit</button>
                <button type="button" onClick={() => toggleActive(d)} className="border rounded-lg px-3 py-1 hover:bg-gray-50">{d.active ? 'Disable' : 'Enable'}</button>
                <button type="button" onClick={() => remove(d)} className="border border-red-200 text-red-700 rounded-lg px-3 py-1 hover:bg-red-50">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Departments;
