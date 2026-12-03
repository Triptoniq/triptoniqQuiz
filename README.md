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
- Answer options are shuffled each time, so the correct answer isn't always "A".

## Editing questions
All questions live in `src/data/questions.js`. Add/edit/remove entries — keep `id` unique
and make `correctAnswer` exactly match one of the 4 `options`. No other code changes needed.
Run `npm test` afterwards to validate the bank.

To reset question history on a device: DevTools → Application → Local Storage → delete `triptoniq_question_pools_v2`.

## Vouchers & admin
- After the results, players tap **Claim my voucher** and pick Domestic or International. They then enter their details and get a voucher with a unique code. The category always matches their choice, and each mobile number can claim only once.
- **Admin dashboard:** open `http://localhost:5173/#admin` (there's no link to it on the public screens). On the first visit you create a PIN. The dashboard lists customers with All/Domestic/International filters and **Export CSV**, and has **Voucher settings** for value, validity, code prefix, terms and the WhatsApp button.
- Optional photos: put `public/domestic.jpg` and `public/international.jpg` in place to replace the gradient artwork.
- Forgot the PIN: in DevTools → Local Storage, delete `triptoniq_admin_pin`, then create a new one.
- **Data lives only in this browser on this device** (LocalStorage). Export CSV regularly, and don't clear browser data.
  The PIN keeps players out of the dashboard, but anyone with DevTools access to the machine could read the data.
  For several devices or stronger protection, move `src/store.js` to a backend.

## Files
- `src/gameLogic.js` – question selection, skip replacement, scoring (no UI)
- `src/store.js` – customer records, voucher codes, voucher settings, admin PIN, CSV
- `src/App.jsx` – game state, confetti, sound, fullscreen
- `src/components/` – WelcomeScreen, QuizScreen, ResultScreen, AnswerCard, Logo, PreferenceScreen, DetailsScreen, VoucherScreen, AdminDashboard
- `src/styles.css` – all styling
