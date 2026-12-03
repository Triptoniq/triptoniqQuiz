import { SkipForward, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import AnswerCard from './AnswerCard.jsx';
import Logo from './Logo.jsx';
import { POINTS } from '../gameLogic.js';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizScreen({ question, index, total, selected, onAnswer, onSkip, onNext, skipsLeft, restarted }) {
  const answered = selected !== null;
  const isCorrect = selected === question.correctAnswer;

  function cardState(option) {
    if (!answered) return 'idle';
    if (option === question.correctAnswer) return 'correct'; // always reveal the right answer
    if (option === selected) return 'wrong';
    return 'faded';
  }

  return (
    <main className="screen quiz">
      <header className="quiz-header">
        <Logo />
        <div className="meta">
          <span className="counter">QUESTION {index + 1} OF {total}</span>
          <span className={`badge badge-${question.difficulty}`}>
            {question.difficulty} · {POINTS[question.difficulty]} pts
          </span>
        </div>
      </header>

      <div className="progress" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }} />
      </div>

      {restarted && <p className="feedback bad" role="alert">You left the quiz, so the game has restarted.</p>}

      {/* key forces a fresh fade-in whenever the question changes (next or skip) */}
      <section className="question-block" key={question.id}>
        <h2 className="question">{question.question}</h2>
        <div className="answers">
          {question.options.map((opt, i) => (
            <AnswerCard
              key={opt}
              letter={LETTERS[i]}
              text={opt}
              state={cardState(opt)}
              locked={answered}
              onClick={() => onAnswer(opt)}
            />
          ))}
        </div>
      </section>

      <footer className="quiz-footer">
        {answered ? (
          <>
            <p className={`feedback ${isCorrect ? 'ok' : 'bad'}`} role="status">
              {isCorrect ? <CheckCircle2 /> : <XCircle />}
              {isCorrect ? 'Correct! Great job!' : "Oops! That's not correct!"}
            </p>
            <button className="btn btn-primary" onClick={onNext} autoFocus>
              {index + 1 < total ? 'Next Question' : 'See Results'} <ArrowRight />
            </button>
          </>
        ) : (
          <button className="btn btn-ghost" onClick={onSkip} disabled={skipsLeft <= 0}>
            <SkipForward /> {skipsLeft > 0 ? `Skip Question (${skipsLeft} left)` : 'No skips left'}
          </button>
        )}
      </footer>
    </main>
  );
}
