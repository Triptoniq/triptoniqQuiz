import { Check, X } from 'lucide-react';

// state: idle | correct | wrong | faded
export default function AnswerCard({ letter, text, state, locked, onClick }) {
  return (
    <button className={`answer-card ${state}`} disabled={locked} onClick={onClick}>
      <span className="letter">{letter}</span>
      <span className="answer-text">{text}</span>
      {state === 'correct' && <Check className="result-icon" strokeWidth={3} />}
      {state === 'wrong' && <X className="result-icon" strokeWidth={3} />}
    </button>
  );
}
