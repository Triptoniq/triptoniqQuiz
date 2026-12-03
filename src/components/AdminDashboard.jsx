import { useState, useEffect } from 'react';
import { Lock, Download, LogOut, Save, RefreshCw, Upload } from 'lucide-react';
import {
  CATEGORIES, loadCustomers, loadConfig, saveConfig, toCSV, formatDate,
  login, logout, localCustomers, uploadLocalCustomers,
} from '../store.js';

function LoginGate({ onUnlock }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await login(email.trim(), password);
      onUnlock();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="screen flow admin-gate">
      <Lock size={48} />
      <h1>Admin Login</h1>
      <form className="details-form narrow" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit">Log in</button>
        <a className="admin-back" href="#">← Back to quiz</a>
      </form>
    </main>
  );
}

function Customers() {
  const [filter, setFilter] = useState('all');
  const [all, setAll] = useState(null); // null = loading
  const [error, setError] = useState('');
  const onDevice = localCustomers().length;

  async function refresh(before) {
    setError('');
    try {
      await before?.();
      setAll(await loadCustomers());
    } catch (err) {
      setError(err.message);
    }
  }
  useEffect(() => { refresh(); }, []);

  if (!all) return <p className={error ? 'form-error' : 'empty'} role="status">{error || 'Loading customers…'}</p>;
  const rows = filter === 'all' ? all : all.filter((c) => c.voucherCategory === filter);

  function exportCSV() {
    const url = URL.createObjectURL(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: `triptoniq-customers-${filter}-${new Date().toISOString().slice(0, 10)}.csv`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <div className="admin-toolbar">
        <div className="chips">
          {[['all', `All customers (${all.length})`],
            ['domestic', `Domestic (${all.filter((c) => c.voucherCategory === 'domestic').length})`],
            ['international', `International (${all.filter((c) => c.voucherCategory === 'international').length})`],
          ].map(([id, label]) => (
            <button key={id} className={`chip ${filter === id ? 'on' : ''}`} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
        <button className="btn btn-ghost btn-small" onClick={() => refresh()}><RefreshCw /> Refresh</button>
        {onDevice > 0 && (
          <button className="btn btn-ghost btn-small" onClick={() => refresh(uploadLocalCustomers)}><Upload /> Upload {onDevice} saved on this device</button>
        )}
        <button className="btn btn-primary btn-small" onClick={exportCSV} disabled={!rows.length}><Download /> Export CSV</button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {rows.length === 0 ? (
        <p className="empty">No customers yet.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date &amp; time</th><th>Name</th><th>Mobile</th><th>Email</th><th>Score</th>
                <th>✓</th><th>✗</th><th>Skip</th><th>Voucher</th><th>Code</th><th>Timeline</th><th>Consent</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{formatDate(c.playedAt, true)}</td><td>{c.name}</td><td>{c.mobile}</td><td>{c.email || '—'}</td>
                  <td>{c.score}</td><td>{c.correct}</td><td>{c.incorrect}</td><td>{c.skipped}</td>
                  <td>{CATEGORIES[c.voucherCategory]}</td><td className="mono">{c.voucherCode}</td>
                  <td>{c.timeline}</td><td>{c.marketingConsent ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Settings() {
  const [config, setConfig] = useState(null); // null = loading
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { loadConfig().then(setConfig, (err) => setError(err.message)); }, []);
  const update = (cat, field) => (e) => {
    setSaved(false);
    setConfig((c) => ({ ...c, [cat]: { ...c[cat], [field]: e.target.value } }));
  };

  async function save(e) {
    e.preventDefault();
    for (const cat of Object.keys(CATEGORIES)) {
      const days = Number(config[cat].validityDays);
      if (!Number.isInteger(days) || days < 1) return setError(`${CATEGORIES[cat]}: validity must be a whole number of days.`);
      if (!/^[A-Z0-9]{2,6}$/.test(config[cat].prefix)) return setError(`${CATEGORIES[cat]}: code prefix must be 2–6 capital letters/digits.`);
    }
    setError('');
    try {
      await saveConfig({ ...config, domestic: { ...config.domestic, validityDays: Number(config.domestic.validityDays) },
        international: { ...config.international, validityDays: Number(config.international.validityDays) } });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!config) return <p className={error ? 'form-error' : 'empty'} role="status">{error || 'Loading settings…'}</p>;

  return (
    <form className="settings" onSubmit={save}>
      {Object.entries(CATEGORIES).map(([cat, label]) => (
        <fieldset key={cat} className="settings-card">
          <legend>{label} voucher</legend>
          <label>Voucher value — all 5 correct<input value={config[cat].value} onChange={update(cat, 'value')} required /></label>
          <label>Voucher value — 4 of 5 correct<input value={config[cat].value4} onChange={update(cat, 'value4')} required /></label>
          <label>Valid for (days)<input type="number" min="1" value={config[cat].validityDays} onChange={update(cat, 'validityDays')} required /></label>
          <label>Code prefix<input value={config[cat].prefix} onChange={(e) => update(cat, 'prefix')({ target: { value: e.target.value.toUpperCase() } })} required /></label>
          <label>Terms &amp; conditions — all 5 correct<textarea rows={4} value={config[cat].terms} onChange={update(cat, 'terms')} required /></label>
          <label>Terms &amp; conditions — 4 of 5 correct<textarea rows={4} value={config[cat].terms4} onChange={update(cat, 'terms4')} required /></label>
        </fieldset>
      ))}
      <fieldset className="settings-card">
        <legend>WhatsApp</legend>
        <label className="consent">
          <input type="checkbox" checked={config.whatsappEnabled}
            onChange={(e) => { setSaved(false); setConfig((c) => ({ ...c, whatsappEnabled: e.target.checked })); }} />
          Show "Send via WhatsApp" on the voucher screen (opens WhatsApp on this device with the voucher message pre-filled for the customer's number).
        </label>
        <label>Default country code
          <input value={config.whatsappCountryCode}
            onChange={(e) => { setSaved(false); setConfig((c) => ({ ...c, whatsappCountryCode: e.target.value.replace(/\D/g, '') })); }} />
        </label>
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        {saved && <span className="saved">Saved ✓ — applies to new vouchers</span>}
        <button className="btn btn-primary" type="submit"><Save /> Save settings</button>
      </div>
    </form>
  );
}

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState('customers');
  if (!unlocked) return <LoginGate onUnlock={() => setUnlocked(true)} />;

  return (
    <main className="admin">
      <header className="admin-header">
        <img className="logo" src="/logo.png" alt="TripToniq" />
        <h1>Admin Dashboard</h1>
        <nav className="chips">
          <button className={`chip ${tab === 'customers' ? 'on' : ''}`} onClick={() => setTab('customers')}>Customers</button>
          <button className={`chip ${tab === 'settings' ? 'on' : ''}`} onClick={() => setTab('settings')}>Voucher settings</button>
        </nav>
        <a className="btn btn-ghost btn-small" href="#" onClick={logout}><LogOut /> Log out</a>
      </header>
      {tab === 'customers' ? <Customers /> : <Settings />}
    </main>
  );
}
