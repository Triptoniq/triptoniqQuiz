// Run with: npm test   (plain Node, no test framework)
import assert from 'node:assert/strict';

// Minimal LocalStorage stand-in for Node.
const store = {};
globalThis.localStorage = {
  getItem: (k) => store[k] ?? null,
  setItem: (k, v) => { store[k] = String(v); },
};

const { default: QUESTIONS } = await import('./data/questions.js');
const { newGame, drawQuestion, isOld, summarize, isVoucherEligible, SEQUENCE, MAX_SCORE, resultMessage } = await import('./gameLogic.js');

// Question bank sanity
assert.equal(QUESTIONS.length, 1100);
assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 1100, 'ids unique');
for (const q of QUESTIONS) {
  assert.equal(q.options.length, 4, `q${q.id} has 4 options`);
  assert.ok(q.options.includes(q.correctAnswer), `q${q.id} answer in options`);
  assert.equal(new Set(q.options).size, 4, `q${q.id} options unique`);
  assert.ok(['easy', 'medium', 'hard'].includes(q.difficulty));
}

// Many games in a row: always 5, fixed sequence, no repeats in a game
for (let g = 0; g < 500; g++) {
  const game = newGame();
  assert.equal(game.length, 5);
  assert.deepEqual(game.map((q) => q.difficulty), SEQUENCE);
  assert.equal(new Set(game.map((q) => q.id)).size, 5, 'no repeats within a game');
  assert.equal(new Set(game.map((q) => q.correctAnswer)).size, 5, 'no repeated answer within a game');
  assert.ok([1, 2].includes(game.filter(isOld).length), '1 or 2 old questions in every game');
}
// Consecutive players never repeat a question until its pool is used up
for (const old of [true, false]) {
  delete store.triptoniq_question_pools_v2;
  const size = QUESTIONS.filter((q) => q.difficulty === 'easy' && isOld(q) === old).length;
  const drawn = Array.from({ length: size }, () => drawQuestion('easy', [], old));
  assert.ok(drawn.every((q) => isOld(q) === old), 'drawn from the requested pool');
  assert.equal(new Set(drawn.map((q) => q.id)).size, size, 'pool cycles fully before repeating');
}

// Skip: replacement has same difficulty and is not already shown — even across exhaustion
const game = newGame();
const shown = game.map((q) => q.id);
for (let i = 0; i < 60; i++) {
  const r = drawQuestion('medium', shown);
  assert.equal(r.difficulty, 'medium');
  if (shown.length < 45) assert.ok(!shown.includes(r.id), 'replacement is unseen');
  shown.push(r.id);
}

// Scoring
assert.equal(MAX_SCORE, 100); // 10 + 20*3 + 30
const all = SEQUENCE.map((d) => ({ difficulty: d, correct: true }));
assert.deepEqual(summarize(all, 0), { score: 100, correct: 5, incorrect: 0, skipped: 0, accuracy: 100 });
const mixed = [
  { difficulty: 'easy', correct: true },
  { difficulty: 'medium', correct: false },
  { difficulty: 'medium', correct: true },
  { difficulty: 'medium', correct: false },
  { difficulty: 'hard', correct: true },
];
assert.deepEqual(summarize(mixed, 2), { score: 60, correct: 3, incorrect: 2, skipped: 2, accuracy: 60 });
assert.ok(isVoucherEligible(summarize(all, 2)), 'all 5 correct (even after skips) -> voucher');
assert.ok(!isVoucherEligible(summarize(mixed, 0)), '3/5 correct -> no voucher');
assert.ok(isVoucherEligible(summarize([...all.slice(0, 4), { difficulty: 'hard', correct: false }], 0)), '4/5 correct -> voucher');
assert.equal(resultMessage(100), "You're a Travel Expert!");
assert.equal(resultMessage(60), "You've Got Wanderlust!");
assert.equal(resultMessage(30), 'Keep Exploring!');
assert.equal(resultMessage(0), 'Your Next Adventure Starts Here!');

// ---- Customer details (voucher rules are in supabase/setup.sql) ----
const { toCSV, isValidMobile, isFormOrigin, newClaimId } = await import('./store.js');
assert.ok(isValidMobile('+91 98765-00007') && !isValidMobile('12345'));
assert.ok(isFormOrigin('https://n-abc123-0lu-script.googleusercontent.com'));
assert.ok(!isFormOrigin('https://googleusercontent.com.evil.example') && !isFormOrigin('http://x.googleusercontent.com'));
assert.match(newClaimId(), /^[0-9a-f]{32}$/);
const csv = toCSV([{ name: '=HYPERLINK("x")', playedAt: 0, expiresAt: 0 }]);
assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`), 'CSV escapes quotes and formula injection');

console.log('All game logic checks passed ✔');
