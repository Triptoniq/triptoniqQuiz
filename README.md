# TripToniq – Destination Quiz

A 5-question travel quiz for event stalls (touchscreen / laptop). React + Vite.

## Run locally
```bash
npm install
npm run dev        # open the URL it prints (http://localhost:5173)
npm test           # game-logic self-check (plain Node)
npm run build      # production build in dist/ (serve with `npm run preview`)
```
For the stall: open the app in Chrome, tap the ⛶ button (top-right) for fullscreen.

## How it works
- Every game is Easy → Medium → Medium → Medium → Hard (10 / 20 / 20 / 20 / 30 pts, max 100).
- Every game includes 1 or 2 of the original questions (ids 1–100); the rest come from the newer ones.
- Each difficulty has its own old and new pools, each with a shuffled queue of unused questions saved in LocalStorage,
  so consecutive players get different questions until a pool runs out, then it reshuffles.
- **Skip** swaps the current question for an unseen one of the same difficulty;
  the question number stays the same and the skip is counted (0 pts).
- Leaving the tab or app while answering restarts the game with new questions.
- Answer options are shuffled each time, so the correct answer isn't always "A".

## Editing questions
All questions live in `src/data/questions.js`. Add/edit/remove entries — keep `id` unique
and make `correctAnswer` exactly match one of the 4 `options`. No other code changes needed.
Run `npm test` afterwards to validate the bank.

To reset question history on a device: DevTools → Application → Local Storage → delete `triptoniq_question_pools_v2`.

## Vouchers & admin
- After the results, players tap **Claim my voucher** and the Traveller's form (Google Apps Script, URL in `src/store.js`) opens inside the quiz. Once it is submitted, the quiz shows a thank-you screen with the player's Member ID.
- **Admin dashboard:** open the quiz link with `/#admin` at the end and log in with your Supabase admin email and password. It lists customers from every device, with filters, **Export CSV** and **Voucher settings**.
- **Data lives in Supabase.** First-time setup: add your admin user under Authentication → Users, then run `supabase/setup.sql` in the SQL Editor.
- The form needs an internet connection.
- **Traveller's form:** add the `postMessage` line from the header comment of `google/Quiz.gs` to the form's HTML and deploy a new version, otherwise the quiz cannot tell when the form was submitted. The form must be deployed with access for **Anyone** so it can open inside the quiz.

## Files
- `src/gameLogic.js` – question selection, skip replacement, scoring (no UI)
- `src/store.js` – Supabase calls (customers, vouchers, settings, admin login), CSV
- `src/App.jsx` – game state, confetti, sound, fullscreen
- `src/components/` – WelcomeScreen, QuizScreen, ResultScreen, AnswerCard, Logo, FormScreen, ThanksScreen, AdminDashboard
- `src/styles.css` – all styling
