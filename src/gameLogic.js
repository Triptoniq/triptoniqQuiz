// All quiz rules live here — UI components never pick questions or compute scores.
import QUESTIONS from './data/questions.js';

// Fixed difficulty order for every game. Never shuffled.
export const SEQUENCE = ['easy', 'medium', 'medium', 'medium', 'hard'];
export const POINTS = { easy: 10, medium: 20, hard: 30 };
export const MAX_SKIPS = 2; // per player
export const MAX_SCORE = SEQUENCE.reduce((sum, d) => sum + POINTS[d], 0); // 10 + 20×3 + 30 = 100

const STORAGE_KEY = 'triptoniq_question_pools_v2';

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadPools() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

/**
 * Draw one question of the given difficulty.
 *
 * Each difficulty has its own shuffled queue of *unused* question ids, saved in
 * LocalStorage. Every draw takes the first id from the queue, so consecutive
 * players walk through the whole pool before anything repeats. When a queue
 * runs dry it is reshuffled from the full bank.
 *
 * excludeIds = ids already shown in the current game, so a game never repeats
 * a question or an answer (many questions share the same destination).
 */
export function drawQuestion(difficulty, excludeIds = []) {
  const bank = QUESTIONS.filter((q) => q.difficulty === difficulty);
  const bankIds = new Set(bank.map((q) => q.id));
  const shownAnswers = new Set(QUESTIONS.filter((q) => excludeIds.includes(q.id)).map((q) => q.correctAnswer));
  const fresh = new Set(bank.filter((q) => !shownAnswers.has(q.correctAnswer)).map((q) => q.id));
  const pools = loadPools();

  // Drop ids of questions that were removed from the bank since last save.
  let queue = (pools[difficulty] || []).filter((id) => bankIds.has(id));
  let idx = queue.findIndex((id) => fresh.has(id));

  if (idx === -1) {
    // Pool exhausted (or only holds questions already in this game): reshuffle.
    queue = shuffle([...bankIds]);
    idx = queue.findIndex((id) => fresh.has(id));
    // Only possible if the bank has fewer questions than this game needs.
    if (idx === -1) idx = 0;
  }

  const [id] = queue.splice(idx, 1);
  pools[difficulty] = queue;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pools));

  const q = bank.find((item) => item.id === id);
  return { ...q, options: shuffle(q.options) }; // shuffle A–D so the answer moves around
}

/** Build a fresh 5-question game following SEQUENCE. */
export function newGame() {
  const used = [];
  return SEQUENCE.map((difficulty) => {
    const q = drawQuestion(difficulty, used);
    used.push(q.id);
    return q;
  });
}

/**
 * answers: array of { difficulty, correct: boolean } for each answered question.
 * skips:   number of times the player pressed Skip.
 */
export function summarize(answers, skips) {
  const correct = answers.filter((a) => a.correct).length;
  const incorrect = answers.length - correct;
  const score = answers.reduce((s, a) => s + (a.correct ? POINTS[a.difficulty] : 0), 0);
  const accuracy = answers.length ? Math.round((correct / answers.length) * 100) : 0;
  return { score, correct, incorrect, skipped: skips, accuracy };
}

/** Voucher tiers: 5/5 correct = full value, 4/5 = reduced value, fewer = no voucher. */
export function isVoucherEligible(stats) {
  return stats.correct >= SEQUENCE.length - 1;
}
export const isPerfect = (stats) => stats.correct === SEQUENCE.length;

export function resultMessage(score) {
  if (score >= 90) return "You're a Travel Expert!";
  if (score >= 60) return "You've Got Wanderlust!";
  if (score >= 30) return 'Keep Exploring!';
  return 'Your Next Adventure Starts Here!';
}
