import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo.jsx';
import { FORM_URL, isFormOrigin } from '../store.js';

// The Traveller's form (Google Apps Script) opens in a frame. When the player submits it,
// the form posts a message back (see google/Quiz.gs) and the quiz moves on to the thank-you screen.
export default function FormScreen({ onBack, onDone }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onMessage = (e) => {
      if (isFormOrigin(e.origin) && e.data?.type === 'triptoniq-form') onDone(String(e.data.memberId ?? ''));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onDone]);

  return (
    <main className="screen flow">
      <Logo />
      <h1>ALMOST THERE!</h1>
      <p className="subtitle">Fill in the form to register your enquiry.</p>
      {!loaded && <p className="subtitle">Loading the form…</p>}
      <iframe className="form-frame" src={FORM_URL} title="Traveller's form" onLoad={() => setLoaded(true)} />
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}><ArrowLeft /> Back</button>
      </div>
    </main>
  );
}
