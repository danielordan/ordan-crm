// n8n Code node "Prepare lead" for workflow "05 — Hot lead check".
// Paste this whole file into the Code node (mode: Run Once for All Items, language: JavaScript).
// Builds the facts the AI Agent gets. Privacy: the full email address and the phone
// are NOT sent to the AI — only the email domain, and only for business domains.
// Only the importer (our client) is checked: the shipper (exporter) is NOT sent,
// so the AI cannot mark a lead as hot because of the exporter.

const FREE_MAIL_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'walla.co.il',
  'walla.com',
  'gmx.com',
  'gmx.net',
  'mail.com',
  'proton.me',
  'protonmail.com',
  'yandex.com',
  'qq.com',
  '163.com',
  '126.com',
];

return $input.all().map((item) => {
  const client = item.json.client || {};
  if (!client.clientId || !client.companyName) {
    throw new Error('חסרים פרטי לקוח (מזהה או שם חברה) בבדיקת הליד החם');
  }

  const domain = String(client.email || '')
    .split('@')[1]
    ?.trim()
    .toLowerCase();
  const businessDomain = domain && !FREE_MAIL_DOMAINS.includes(domain) ? domain : null;

  const facts = {
    role: 'importer',
    companyName: client.companyName,
    originCountry: client.originCountry || null,
    originPort: client.originPort || null,
    destinationPort: client.destinationPort || null,
    emailDomain: businessDomain,
  };

  return { json: { client, facts: JSON.stringify(facts, null, 2) } };
});
