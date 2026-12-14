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
- After the results, players tap **Claim my voucher** and pick Domestic or International. The Traveller's form (Google Apps Script, URL in `src/store.js`) then opens inside the quiz; once submitted, the form sends the player's name, WhatsApp number and email back to the quiz, which issues a voucher with a unique code. The category always matches their choice, and each mobile number can claim only once.
- **Admin dashboard:** open the quiz link with `/#admin` at the end and log in with your Supabase admin email and password. It lists customers from every device, with filters, **Export CSV** and **Voucher settings**.
- Optional photos: put `public/domestic.jpg` and `public/international.jpg` in place to replace the gradient artwork.
- **Data lives in Supabase.** First-time setup: add your admin user under Authentication → Users, then run `supabase/setup.sql` in the SQL Editor.
- Claiming a voucher needs an internet connection.
- **Traveller's form:** players fill in the form itself, and each new voucher is emailed to them. Setup: paste `google/Quiz.gs` into the form's script, add the `postMessage` lines from its header comment to the form's HTML, run `connectQuiz`, deploy a new version, then run the logged line in Supabase. The form must be deployed with access for **Anyone** so it can open inside the quiz.

## Files
- `src/gameLogic.js` – question selection, skip replacement, scoring (no UI)
- `src/store.js` – Supabase calls (customers, vouchers, settings, admin login), CSV
- `src/App.jsx` – game state, confetti, sound, fullscreen
- `src/components/` – WelcomeScreen, QuizScreen, ResultScreen, AnswerCard, Logo, PreferenceScreen, FormScreen, VoucherScreen, AdminDashboard
- `src/styles.css` – all styling
