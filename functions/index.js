// Sends a push notification to whoever's turn it is whenever a Doodle Duel game changes.
const { onValueWritten } = require("firebase-functions/v2/database");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const webpush = require("web-push");

admin.initializeApp();

const VAPID_PUBLIC = "BCmOKS9R7LoGnaJficIJmjk188WYH4xoB5u9JczA-Iw-eFHTyGf4ze6961EWy04Bqjyy_m8zxQQgtevUYrtwtBc";
const VAPID_PRIVATE = defineSecret("VAPID_PRIVATE_KEY");

// The game stores each value as {j: "<json string>"}.
const unpack = v => { try { return JSON.parse(v.j); } catch { return null; } };
const actor = s => (s.phase === "guess" ? (s.drawer === 1 ? 0 : 1) : (s.drawer === 1 ? 1 : 0));

exports.notifyTurn = onValueWritten(
  { ref: "/rooms/{room}/state", secrets: [VAPID_PRIVATE] },
  async event => {
    const after = event.data.after.exists() ? unpack(event.data.after.val()) : null;
    if (!after || !Array.isArray(after.players)) return;
    const before = event.data.before.exists() ? unpack(event.data.before.val()) : null;

    const who = actor(after);
    // Only ping when the turn actually moved (not for renames or other edits).
    if (before && before.phase === after.phase && before.drawer === after.drawer && before.turns === after.turns) return;

    const subRef = admin.database().ref(`/rooms/${event.params.room}/push/p${who}`);
    const snap = await subRef.get();
    const sub = snap.exists() ? snap.val() : null;
    if (!sub || !sub.endpoint) return;

    const other = after.players[who === 1 ? 0 : 1];
    const payload = JSON.stringify(after.phase === "guess"
      ? { title: "New doodle!", body: `${other} drew something for you. Can you guess it?` }
      : { title: "Your turn to draw", body: `${other} is waiting on your next doodle.` });

    webpush.setVapidDetails("mailto:doodle-duel@example.com", VAPID_PUBLIC, VAPID_PRIVATE.value());
    try {
      await webpush.sendNotification(sub, payload, { TTL: 60 * 60 * 24 });
    } catch (err) {
      // The phone unsubscribed or the subscription expired: forget it.
      if (err.statusCode === 404 || err.statusCode === 410) await subRef.remove();
      else console.error("push failed", err.statusCode, err.body);
    }
  }
);
