// n8n Code node for workflow "03 — Weekly fix reminder".
// Paste this whole file into the Code node (mode: Run Once for All Items, language: JavaScript).
// Input: the response of GET /api/v1/automations/failed-clients ({ items: [...] }).

// The app's address, used for the "edit client" links.
// Live site address (production, since 12.12.2026). For local testing use http://localhost:3000.
const APP_URL = 'https://ordan-future-clients.vercel.app';

// Client details come from a PDF (untrusted input), so escape them before they go into HTML
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const clients = $input.first().json.items;
if (!Array.isArray(clients)) {
  throw new Error('התשובה מהאפליקציה לא תקינה: חסרה רשימת הלקוחות');
}

const rows = clients
  .map((client) => {
    const name = client.companyName ? escapeHtml(client.companyName) : 'NOT Available';
    const reason = client.missingFields?.length
      ? 'חסר: ' + client.missingFields.map(escapeHtml).join(', ')
      : escapeHtml(client.errorDetails || 'לא ידוע');
    const date = DateTime.fromISO(client.dateAdded)
      .setZone('Asia/Jerusalem')
      .toFormat('dd/MM/yyyy');
    const link = APP_URL + '/clients/' + encodeURIComponent(client.id) + '?edit=true';
    return (
      '<tr>' +
      '<td style="padding:8px;border-bottom:1px solid #e1e8ef;font-weight:bold;" dir="auto">' +
      name +
      '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e1e8ef;color:#5a6773;" dir="auto">' +
      reason +
      '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e1e8ef;color:#5a6773;">' +
      date +
      '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #e1e8ef;"><a href="' +
      link +
      '" style="color:#123d68;">עריכת לקוח</a></td>' +
      '</tr>'
    );
  })
  .join('');

const body = clients.length
  ? '<table style="border-collapse:collapse;width:100%;">' +
    '<tr style="background:#f6f9fc;text-align:right;">' +
    '<th style="padding:8px;">חברה</th><th style="padding:8px;">מה חסר</th>' +
    '<th style="padding:8px;">נוסף ב-</th><th style="padding:8px;"></th></tr>' +
    rows +
    '</table>'
  : '<p>כל הלקוחות מלאים. אין מה לתקן השבוע. ✅</p>';

const html =
  '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.7;">' +
  '<h2 style="color:#0b2a4a;">לקוחות שממתינים להשלמה</h2>' +
  body +
  '<p style="color:#9aa6b2;font-size:12px;">נשלח אוטומטית ממערכת הלידים של Ordan Cargo</p>' +
  '</div>';

const subject = clients.length
  ? clients.length + ' לקוחות ממתינים להשלמה'
  : 'אין לקוחות שממתינים להשלמה';

return [{ json: { subject, html, count: clients.length } }];
