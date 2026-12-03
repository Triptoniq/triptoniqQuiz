import { useState } from 'react';
import { ArrowLeft, Gift } from 'lucide-react';
import Logo from './Logo.jsx';
import { CATEGORIES, TIMELINES, isValidMobile, hasClaimed } from '../store.js';

export default function DetailsScreen({ preference, onBack, onSubmit }) {
  const [form, setForm] = useState({ name: '', mobile: '', email: '', timeline: '', consent: false });
  const [error, setError] = useState('');
  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  function submit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError('Please enter your full name.');
    if (!isValidMobile(form.mobile)) return setError('Please enter a valid mobile number (10–15 digits).');
    if (!form.timeline) return setError('Please choose when you plan to travel.');
    if (hasClaimed(form.mobile)) return setError('This mobile number has already claimed a voucher. Please ask our team for help.');
    setError('');
    onSubmit(form);
  }

  return (
    <main className="screen flow">
      <Logo />
      <h1>ALMOST THERE!</h1>
      <p className="subtitle">Your choice: <b>{CATEGORIES[preference]}</b></p>

      <form className="details-form" onSubmit={submit} noValidate>
        <label>
          Full Name *
          <input value={form.name} onChange={set('name')} autoComplete="off" required maxLength={80} />
        </label>
        <label>
          Mobile Number *
          <input type="tel" inputMode="tel" value={form.mobile} onChange={set('mobile')} autoComplete="off" required maxLength={18} />
        </label>
        <label>
          Email Address <span className="optional">(optional)</span>
          <input type="email" value={form.email} onChange={set('email')} autoComplete="off" maxLength={120} />
        </label>

        <fieldset>
          <legend>When are you planning to travel? *</legend>
          <div className="chips">
            {TIMELINES.map((t) => (
              <label key={t} className={`chip ${form.timeline === t ? 'on' : ''}`}>
                <input type="radio" name="timeline" value={t} checked={form.timeline === t} onChange={set('timeline')} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="consent">
          <input type="checkbox" checked={form.consent} onChange={set('consent')} />
          I'd like to receive travel offers and updates from TripToniq. (Optional — not needed for your voucher.)
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onBack}><ArrowLeft /> Back</button>
          <button type="submit" className="btn btn-primary"><Gift /> GET MY VOUCHER</button>
        </div>
      </form>
    </main>
  );
}
