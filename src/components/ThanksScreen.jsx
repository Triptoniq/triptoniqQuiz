import { Users } from 'lucide-react';
import Logo from './Logo.jsx';

export default function ThanksScreen({ memberId, onNextPlayer }) {
  return (
    <main className="screen flow">
      <Logo />
      <h1>THANK YOU!</h1>
      <p className="subtitle">Your enquiry has been registered with TripToniq.</p>
      {memberId && (
        <p className="member-id">Your Member ID <b>{memberId}</b></p>
      )}
      <p className="voucher-hint">Our travel specialist will reach out to you shortly.</p>
      <button className="btn btn-primary btn-huge" onClick={onNextPlayer}><Users /> NEXT PLAYER</button>
    </main>
  );
}
