import React, { useState } from 'react';
import Alert from 'components/Alert';
import { useSession } from 'context/SessionContext';

const inputClass = 'appearance-none block w-full border border-gray-300 rounded-lg h-10 px-3 text-sm';

const Settings = () => {
  const { session, refresh } = useSession();
  const org = session.organization || {};
  const [form, setForm] = useState({
    organizationName: org.organizationName || '',
    address: org.address || '',
    phone: org.phone || '',
    receiptFooter: org.receiptFooter || '',
    currencySymbol: org.currencySymbol || '₦',
  });
  const [message, setMessage] = useState(null);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const submit = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/organization', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const content = await res.json();
    setMessage({ color: content.error ? 'red' : 'green', text: content.message });
    if (!content.error) refresh();
  };

  return (
    <div className="bg-teal-50 py-4 px-4 md:px-10">
      <h1 className="text-2xl font-semibold text-gray-800 mb-4">Organization settings</h1>
      <form onSubmit={submit} className="bg-white rounded-xl shadow p-6 max-w-2xl space-y-3">
        {message && <Alert errorMsg={message.text} color={message.color} />}
        <label className="block text-xs font-semibold text-gray-600">Organization name *
          <input className={inputClass} value={form.organizationName} onChange={(e) => set('organizationName', e.target.value)} />
        </label>
        <div className="grid md:grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-gray-600">Head office address
            <input className={inputClass} value={form.address} onChange={(e) => set('address', e.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-gray-600">Phone
            <input className={inputClass} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </label>
        </div>
        <p className="text-xs text-gray-500">Receipts show the department's own address and phone; these are used when a department has none.</p>
        <div className="grid md:grid-cols-3 gap-3">
          <label className="block text-xs font-semibold text-gray-600 md:col-span-2">Receipt footer
            <input className={inputClass} value={form.receiptFooter} onChange={(e) => set('receiptFooter', e.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-gray-600">Currency symbol
            <input className={inputClass} value={form.currencySymbol} maxLength={5} onChange={(e) => set('currencySymbol', e.target.value)} />
          </label>
        </div>
        <div className="text-right">
          <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-semibold">Save settings</button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
