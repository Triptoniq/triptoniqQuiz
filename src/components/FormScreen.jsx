import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo.jsx';
import { CATEGORIES, FORM_URL, isFormOrigin, isValidMobile } from '../store.js';

// The Traveller's form (Google Apps Script) opens in a frame. When the player submits it,
// the form posts their details back (see google/Quiz.gs) and the voucher is issued from those.
export default function FormScreen({ preference, onBack, onSubmit }) {
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function onMessage(e) {
      const d = e.data;
      if (busy || !isFormOrigin(e.origin) || d?.type !== 'triptoniq-form') return;
      const details = {
        name: String(d.fullName ?? ''),
        mobile: String(d.whatsappNumber ?? ''),
        email: String(d.email ?? ''),
        timeline: '', // the Traveller's form does not ask for it
        consent: d.consentGiven === true,
      };
      if (details.name.trim().length < 2 || !isValidMobile(details.mobile)) {
        return setError('We could not read your details from the form. Please ask our team for help.');
      }
      setBusy(true);
      setError('');
      try {
        await onSubmit(details);
      } catch (err) {
        setError(err.message);
        setBusy(false);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onSubmit, busy]);

  const src = `${FORM_URL}?quiz=${encodeURIComponent(location.origin)}&preference=${preference}`;

  return (
    <main className="screen flow">
      <Logo />
      <h1>ALMOST THERE!</h1>
      <p className="subtitle">Your choice: <b>{CATEGORIES[preference]}</b> — fill in the form to get your voucher.</p>

      {error && <p className="form-error" role="alert">{error}</p>}
      {!loaded && <p className="subtitle">Loading the form…</p>}
      {busy && <p className="subtitle">Preparing your voucher…</p>}
      <iframe className="form-frame" src={src} title="Traveller's form" onLoad={() => setLoaded(true)} />

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack} disabled={busy}><ArrowLeft /> Back</button>
      </div>
    </main>
  );
}
