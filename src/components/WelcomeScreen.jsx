import { Globe2, MapPin, Mountain, Palmtree, Compass } from 'lucide-react';
import Logo from './Logo.jsx';

export default function WelcomeScreen({ onStart }) {
  return (
    <main className="screen welcome">
      <div className="floaters" aria-hidden="true">
        <Globe2 className="f f1" /><MapPin className="f f2" /><Mountain className="f f3" />
        <Palmtree className="f f4" /><Compass className="f f5" />
      </div>
      <Logo />
      <h1>HOW WELL DO YOU KNOW THE WORLD?</h1>
      <p className="subtitle">Test your travel knowledge!</p>
      <p className="rules">5 questions · Easy → Medium → Hard · up to 100 points</p>
      <button className="btn btn-primary btn-huge" onClick={onStart}>START PLAYING</button>
    </main>
  );
}
