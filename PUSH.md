# Turn notifications: one-time setup

The game itself is static, so a tiny Cloud Function in **your existing Firebase project** does the sending.
Players' phones save their push address in the game's database; the function pings whoever's turn it is.

## Deploy the function (once, from a computer)

1. Install the Firebase CLI and sign in: `npm i -g firebase-tools && firebase login`
2. In this folder: `firebase use --add` and pick the project that holds your Realtime Database.
3. Cloud Functions needs the **Blaze (pay as you go)** plan. A two-player game stays inside the free allowance, so it should cost nothing, but Firebase requires a card on file. You can set a budget alert in the Google Cloud console.
4. Save the private key as a secret (the value was given to you in chat, not stored in this repo):
   `firebase functions:secrets:set VAPID_PRIVATE_KEY`
5. `cd functions && npm install && cd .. && firebase deploy --only functions`

If the database isn't in the default region, the function may need `region`/`instance` set in `functions/index.js`.

## Turn it on in the game

1. Host the new files (`index.html`, `sw.js`, `manifest.webmanifest`, the PNG icons) together on the same web address as before.
2. Each player opens the game, goes to Settings, and taps **Turn notifications on**.
   - Android: works in Chrome as is.
   - iPhone: tap Share, then **Add to Home Screen**, open the game from that icon, then turn notifications on (iOS 16.4 or newer).
