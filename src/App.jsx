import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';
import WelcomeScreen from './components/WelcomeScreen.jsx';
import QuizScreen from './components/QuizScreen.jsx';
import ResultScreen from './components/ResultScreen.jsx';
import PreferenceScreen from './components/PreferenceScreen.jsx';
import DetailsScreen from './components/DetailsScreen.jsx';
import VoucherScreen from './components/VoucherScreen.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import { issueVoucher, newClaimId } from './store.js';
import { newGame, drawQuestion, isOld, summarize, isVoucherEligible, MAX_SCORE, MAX_SKIPS } from './gameLogic.js';

// Short synthesized chime — no audio files to ship.
let audioCtx;
function playChime() {
  audioCtx ||= new AudioContext();
  const t = audioCtx.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t + i * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.18, t + i * 0.09 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.35);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t + i * 0.09);
    osc.stop(t + i * 0.09 + 0.4);
  });
}

export default function App() {
  const [screen, setScreen] = useState('welcome'); // welcome | quiz | result | preference | details | voucher
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null); // chosen option, null = not answered yet
  const [answers, setAnswers] = useState([]); // { difficulty, correct }
  const [skips, setSkips] = useState(0);
  const [shownIds, setShownIds] = useState([]); // every id displayed this game (incl. skipped)
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('triptoniq_sound') !== 'off');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [preference, setPreference] = useState(null); // 'domestic' | 'international'
  const [voucher, setVoucher] = useState(null);
  const [restarted, setRestarted] = useState(false); // game was reset because the player left the tab
  const [isAdmin, setIsAdmin] = useState(location.hash === '#admin');

  const current = questions[index];
  // Id of the question already answered/skipped. A ref (not state) so two taps
  // landing before React re-renders can't both get through.
  const actedOn = useRef(null);
  const claimId = useRef(null); // one per game

  // Admin dashboard lives at #admin — not linked anywhere on the public screens.
  useEffect(() => {
    const onHash = () => setIsAdmin(location.hash === '#admin');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Keep the fullscreen icon in sync when the user exits with Esc.
  useEffect(() => {
    const sync = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  // Leaving the tab mid-quiz restarts the game. Off once the last question is answered,
  // and on every later screen, so nobody loses a voucher they have already won.
  const answering = screen === 'quiz' && !(index === questions.length - 1 && selected !== null);
  useEffect(() => {
    if (!answering) return;
    const onHide = () => {
      if (!document.hidden) return;
      start();
      setRestarted(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [answering]);

  function start() {
    // Fresh state for every player — nothing carries over.
    const qs = newGame();
    setQuestions(qs);
    setShownIds(qs.map((q) => q.id));
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setSkips(0);
    setPreference(null);
    setVoucher(null);
    setRestarted(false);
    actedOn.current = null;
    claimId.current = newClaimId();
    setScreen('quiz');
  }

  function answer(option) {
    if (actedOn.current === current.id) return; // lock: one answer per question
    actedOn.current = current.id;
    const correct = option === current.correctAnswer;
    setSelected(option);
    setAnswers((a) => [...a, { difficulty: current.difficulty, correct }]);
    if (correct) {
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } });
      if (soundOn) playChime();
    }
  }

  function skip() {
    if (actedOn.current === current.id || skips >= MAX_SKIPS) return;
    actedOn.current = current.id;
    // Replace in place with an unseen question of the SAME difficulty and pool (old/new); counter stays put.
    const replacement = drawQuestion(current.difficulty, shownIds, isOld(current));
    setQuestions((qs) => qs.map((q, i) => (i === index ? replacement : q)));
    setShownIds((ids) => [...ids, replacement.id]);
    setSkips((s) => s + 1);
  }

  function next() {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      setScreen('result');
      if (summarize(answers, skips).score === MAX_SCORE) {
        const end = Date.now() + 2000;
        (function burst() {
          confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0 } });
          confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1 } });
          if (Date.now() < end) requestAnimationFrame(burst);
        })();
      }
    }
  }

  async function claimVoucher(details) {
    // One voucher per game: the category comes only from the chosen preference,
    // and the database never issues a second code for the same claimId.
    const stats = summarize(answers, skips);
    if (voucher || !isVoucherEligible(stats)) return;
    setVoucher(await issueVoucher({ id: claimId.current, preference, details, stats }));
    setScreen('voucher');
  }

  // Clears this player's details from screen/memory; saved records stay in the database.
  function nextPlayer() {
    setPreference(null);
    setVoucher(null);
    setScreen('welcome');
  }

  function toggleSound() {
    localStorage.setItem('triptoniq_sound', soundOn ? 'off' : 'on');
    setSoundOn(!soundOn);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* fullscreen blocked by browser — ignore */
    }
  }

  if (isAdmin) return <AdminDashboard />;

  return (
    <div className={`app app-${screen}`}>
      <div className="controls">
        <button className="icon-btn" onClick={toggleSound} aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}>
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
        <button className="icon-btn" onClick={toggleFullscreen} aria-label="Toggle fullscreen">
          {isFullscreen ? <Minimize /> : <Maximize />}
        </button>
      </div>

      {screen === 'welcome' && <WelcomeScreen onStart={start} />}
      {screen === 'quiz' && current && (
        <QuizScreen
          question={current}
          index={index}
          total={questions.length}
          selected={selected}
          onAnswer={answer}
          onSkip={skip}
          skipsLeft={MAX_SKIPS - skips}
          onNext={next}
          restarted={restarted && answers.length === 0}
        />
      )}
      {screen === 'result' && (
        <ResultScreen stats={summarize(answers, skips)} onClaim={() => setScreen('preference')} onNextPlayer={nextPlayer} />
      )}
      {screen === 'preference' && (
        <PreferenceScreen onChoose={(p) => { setPreference(p); setScreen('details'); }} />
      )}
      {screen === 'details' && (
        <DetailsScreen preference={preference} onBack={() => setScreen('preference')} onSubmit={claimVoucher} />
      )}
      {screen === 'voucher' && voucher && <VoucherScreen voucher={voucher} onNextPlayer={nextPlayer} />}
    </div>
  );
}
