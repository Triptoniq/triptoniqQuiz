import { CheckCircle2, XCircle, SkipForward, Target, Gift, Users } from 'lucide-react';
import Logo from './Logo.jsx';
import { MAX_SCORE, resultMessage, isVoucherEligible, isPerfect } from '../gameLogic.js';

export default function ResultScreen({ stats, onClaim, onNextPlayer }) {
  return (
    <main className="screen result">
      <Logo />
      <h1>QUIZ COMPLETED!</h1>
      <div className="score-ring">
        <span className="score">{stats.score}</span>
        <span className="out-of">/ {MAX_SCORE}</span>
      </div>
      <p className="result-message">{resultMessage(stats.score)}</p>

      <div className="stats">
        <div className="stat ok"><CheckCircle2 /><b>{stats.correct}</b><span>Correct</span></div>
        <div className="stat bad"><XCircle /><b>{stats.incorrect}</b><span>Incorrect</span></div>
        <div className="stat"><SkipForward /><b>{stats.skipped}</b><span>Skipped</span></div>
        <div className="stat"><Target /><b>{stats.accuracy}%</b><span>Accuracy</span></div>
      </div>

      {isVoucherEligible(stats) ? (
        <>
          <p className="voucher-hint">
            {isPerfect(stats) ? 'Perfect score! You unlocked our top voucher 🎉' : '4 out of 5 — you unlocked a TripToniq voucher!'}
          </p>
          <button className="btn btn-primary btn-huge" onClick={onClaim}>
            <Gift /> CLAIM MY VOUCHER
          </button>
          <button className="link-btn" onClick={onNextPlayer}>No thanks — next player</button>
        </>
      ) : (
        <>
          <p className="voucher-hint">Get at least 4 out of 5 correct to unlock an exclusive TripToniq voucher!</p>
          <button className="btn btn-primary btn-huge" onClick={onNextPlayer}>
            <Users /> NEXT PLAYER
          </button>
        </>
      )}
    </main>
  );
}
