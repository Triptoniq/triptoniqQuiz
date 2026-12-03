import { MapPin, Plane } from 'lucide-react';
import Logo from './Logo.jsx';

// Drop public/domestic.jpg and public/international.jpg to replace the gradient artwork.
const OPTIONS = [
  { id: 'domestic', title: 'DOMESTIC HOLIDAY', tagline: 'Explore incredible India', button: 'CHOOSE DOMESTIC', Icon: MapPin },
  { id: 'international', title: 'INTERNATIONAL HOLIDAY', tagline: 'Explore the world', button: 'CHOOSE INTERNATIONAL', Icon: Plane },
];

export default function PreferenceScreen({ onChoose }) {
  return (
    <main className="screen flow">
      <Logo />
      <h1>WHERE WOULD YOU LOVE TO GO?</h1>
      <p className="subtitle">Choose your dream holiday and unlock your exclusive TripToniq voucher!</p>
      <div className="pref-grid">
        {OPTIONS.map(({ id, title, tagline, button, Icon }) => (
          <button key={id} className={`pref-card pref-${id}`} onClick={() => onChoose(id)}>
            <span className="pref-art"><Icon size={56} /></span>
            <span className="pref-body">
              <strong>{title}</strong>
              <span>{tagline}</span>
              <span className="btn btn-primary">{button}</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
