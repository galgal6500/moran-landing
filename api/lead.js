// קבלת ליד מהטופס באתר: התראה לטלגרם של מורן ושמירה בטבלת גוגל
// משתני סביבה ב-Vercel: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, SHEET_WEBHOOK_URL
// (אופציונלי, כגיבוי: CALLMEBOT_PHONE, CALLMEBOT_APIKEY)
const clean = (v, n) => String(v || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ ok: false });
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  if (b.company) return res.status(200).json({ ok: true }); // מלכודת ספאם
  const lead = {
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    service: clean(b.service, 80),
    message: clean(b.message, 800),
    page: clean(b.page, 120),
    time: new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }),
  };
  if (!lead.name || !/[0-9]{7,}/.test(lead.phone.replace(/\D/g, ""))) return res.status(400).json({ ok: false, error: "missing" });

  const tasks = [];
  const { CALLMEBOT_PHONE, CALLMEBOT_APIKEY, SHEET_WEBHOOK_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  const text = `🌸 ליד חדש מהאתר\nשם: ${lead.name}\nטלפון: ${lead.phone}` +
    (lead.service ? `\nמתעניינת ב: ${lead.service}` : "") +
    (lead.message ? `\nהודעה: ${lead.message}` : "") +
    `\n\nלחזרה בוואטסאפ: https://wa.me/972${lead.phone.replace(/\D/g, "").replace(/^0/, "")}`;
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    tasks.push(fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
    }).then(r => { if (!r.ok) throw new Error("tg " + r.status); }));
  }
  if (CALLMEBOT_PHONE && CALLMEBOT_APIKEY) {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(CALLMEBOT_PHONE)}&apikey=${encodeURIComponent(CALLMEBOT_APIKEY)}&text=${encodeURIComponent(text)}`;
    tasks.push(fetch(url).then(r => { if (!r.ok) throw new Error("wa " + r.status); }));
  }
  if (SHEET_WEBHOOK_URL) {
    tasks.push(fetch(SHEET_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead), redirect: "follow" })
      .then(r => { if (!r.ok) throw new Error("sheet " + r.status); }));
  }
  if (!tasks.length) return res.status(503).json({ ok: false, error: "not-configured" });
  const results = await Promise.allSettled(tasks);
  const okCount = results.filter(r => r.status === "fulfilled").length;
  results.forEach(r => r.status === "rejected" && console.error(r.reason));
  return okCount ? res.status(200).json({ ok: true }) : res.status(502).json({ ok: false });
};
