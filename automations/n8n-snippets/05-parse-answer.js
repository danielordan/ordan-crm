// n8n Code node "Check answer" for workflow "05 — Hot lead check".
// Paste this whole file into the Code node (mode: Run Once for All Items, language: JavaScript).
// 1. Reads the AI Agent's answer and checks it is valid JSON in the agreed shape.
//    If not, the node fails on purpose, so workflow 00 sends an error email.
// 2. Prepares the email for a hot lead (subject + HTML), with every value escaped.

// The app's address, used for the link to the client.
// Live site address (production, since 12.12.2026). For local testing use http://localhost:3000.
const APP_URL = 'https://ordan-future-clients.vercel.app';

// Client details come from a PDF and the reason comes from the AI (both untrusted),
// so escape them before they go into HTML
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// The full client details, kept by the "Prepare lead" node
const client = $('Prepare lead').first().json.client;

return $input.all().map((item) => {
  // The AI sometimes wraps JSON in ```json ... ``` — remove that wrapper if present
  const raw = String(item.json.output ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  let answer;
  try {
    answer = JSON.parse(raw);
  } catch {
    throw new Error('תשובת ה-AI בבדיקת הליד החם אינה JSON תקין: ' + raw.slice(0, 200));
  }

  // Check the shape we asked for
  if (typeof answer.isHot !== 'boolean' || typeof answer.reason !== 'string') {
    throw new Error('תשובת ה-AI בבדיקת הליד החם חסרה isHot או reason');
  }

  // Keep only real web links, at most 3
  const sources = (Array.isArray(answer.sources) ? answer.sources : [])
    .filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url))
    .slice(0, 3);

  const name = escapeHtml(client.companyName);
  const phone = client.phone ? escapeHtml(client.phone) : 'לא ידוע';
  const country = client.originCountry ? escapeHtml(client.originCountry) : 'לא ידוע';
  const link = APP_URL + '/clients/' + encodeURIComponent(client.clientId);
  const sourcesHtml = sources.length
    ? sources
        .map((url) => '<li><a href="' + escapeHtml(url) + '">' + escapeHtml(url) + '</a></li>')
        .join('')
    : '<li>לא צוינו מקורות</li>';

  const html =
    '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1f2a36;">' +
    '<p><strong>נוסף ליד חם למערכת.</strong> יש להרים טלפון ללקוח ולבדוק אם יש לו עוד פעילות.</p>' +
    '<p>חברה: <span dir="auto">' +
    name +
    '</span><br>' +
    'טלפון: <span dir="ltr">' +
    phone +
    '</span><br>' +
    'מדינה: <span dir="auto">' +
    country +
    '</span></p>' +
    '<p><strong>למה זה ליד חם:</strong> ' +
    escapeHtml(answer.reason) +
    '</p>' +
    '<p><strong>מקורות:</strong></p><ul>' +
    sourcesHtml +
    '</ul>' +
    '<p><a href="' +
    escapeHtml(link) +
    '">פתיחת הלקוח במערכת</a></p>' +
    '</div>';

  return {
    json: {
      isHot: answer.isHot,
      reason: answer.reason,
      sources,
      clientId: client.clientId,
      subject: '🔥 נוסף ליד חם: ' + client.companyName,
      html,
    },
  };
});
