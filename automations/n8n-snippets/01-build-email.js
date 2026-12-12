// n8n Code node for workflow "01 — New client email".
// Paste this whole file into the Code node (mode: Run Once for All Items, language: JavaScript).
// The template below is a copy of automations/templates/client-intro-email.html.

const TEMPLATE = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>אורדן קרגו בע"מ</title>
  <style>
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; }
      .px { padding-left: 20px !important; padding-right: 20px !important; }
      .col { display: block !important; width: 100% !important; }
      .hero-title { font-size: 26px !important; }
    }
  </style>
</head>
<body style="margin:0; padding:0; background-color:#eef2f6; direction:rtl;">
  {{TEST_BANNER}}

  <!-- Preheader (shows in inbox preview) -->
  <div style="display:none; max-height:0; overflow:hidden; font-size:1px; line-height:1px; color:#eef2f6;">
    אורדן קרגו – שילוח בינלאומי בים ובאוויר, מהמפעל ועד הדלת. נשמח להכיר.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2f6;">
    <tr>
      <td align="center" style="padding:30px 10px;">

        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px; max-width:600px; background-color:#ffffff; border-radius:14px; overflow:hidden; font-family:Arial, 'Segoe UI', Helvetica, sans-serif;">

          <!-- Header -->
          <tr>
            <td class="px" style="background-color:#0b2a4a; padding:22px 36px;" align="right">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="right" style="font-size:22px; font-weight:bold; color:#ffffff; letter-spacing:0.5px;">
                    אורדן קרגו <span style="color:#f5a623;">בע"מ</span>
                  </td>
                  <td align="left" style="font-size:13px; color:#9fb6cc;">
                    Ordan Cargo
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td class="px" style="background-color:#123d68; background-image:linear-gradient(135deg,#123d68 0%,#0b2a4a 100%); padding:44px 36px 40px;" align="right">
              <p style="margin:0 0 10px; font-size:13px; color:#f5a623; font-weight:bold; letter-spacing:1px;">שילוח בינלאומי · לוגיסטיקה · שחרור מהמכס</p>
              <h1 class="hero-title" style="margin:0 0 14px; font-size:30px; line-height:1.3; color:#ffffff; font-weight:bold;">
                המשלוח שלכם בידיים טובות,<br>מכל נמל בעולם ועד הדלת.
              </h1>
              <p style="margin:0; font-size:16px; line-height:1.7; color:#d4e1ee;">
                אנחנו מטפלים בכל שלבי השילוח, כדי שאתם תוכלו להתמקד בעסק.
              </p>
            </td>
          </tr>

          <!-- Intro -->
          <tr>
            <td class="px" style="padding:36px 36px 10px;" align="right">
              <p style="margin:0 0 14px; font-size:17px; color:#0b2a4a; font-weight:bold;">שלום {{CLIENT_NAME}},</p>
              <p style="margin:0 0 14px; font-size:15px; line-height:1.8; color:#3d4a57;">
                אורדן קרגו בע"מ מתמחה בשילוח בינלאומי של מטענים ביבוא וביצוא. אנחנו מלווים יבואנים ויצואנים לאורך כל הדרך, מהאיסוף אצל הספק, דרך ההובלה הימית או האווירית ועד שחרור הסחורה ומסירתה אצלכם.
              </p>
              <p style="margin:0; font-size:15px; line-height:1.8; color:#3d4a57;">
                אצלנו תקבלו מענה מהיר ועדכונים שוטפים בכל שלב.
              </p>
            </td>
          </tr>

          <!-- Services -->
          <tr>
            <td class="px" style="padding:26px 36px 6px;" align="right">
              <h2 style="margin:0 0 18px; font-size:20px; color:#0b2a4a;">השירותים שלנו</h2>
            </td>
          </tr>
          <tr>
            <td class="px" style="padding:0 26px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="col" width="50%" valign="top" style="padding:0 10px 18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f9fc; border-radius:10px; border-right:4px solid #f5a623;">
                      <tr><td style="padding:18px 18px;" align="right">
                        <p style="margin:0 0 6px; font-size:22px;">🚢</p>
                        <p style="margin:0 0 6px; font-size:16px; font-weight:bold; color:#0b2a4a;">הובלה ימית</p>
                        <p style="margin:0; font-size:14px; line-height:1.6; color:#5a6773;">מכולות מלאות (FCL) ומשלוחים חלקיים (LCL) מכל העולם.</p>
                      </td></tr>
                    </table>
                  </td>
                  <td class="col" width="50%" valign="top" style="padding:0 10px 18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f9fc; border-radius:10px; border-right:4px solid #f5a623;">
                      <tr><td style="padding:18px 18px;" align="right">
                        <p style="margin:0 0 6px; font-size:22px;">✈️</p>
                        <p style="margin:0 0 6px; font-size:16px; font-weight:bold; color:#0b2a4a;">הובלה אווירית</p>
                        <p style="margin:0; font-size:14px; line-height:1.6; color:#5a6773;">פתרון מהיר למשלוחים דחופים ולסחורה רגישה.</p>
                      </td></tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td class="col" width="50%" valign="top" style="padding:0 10px 18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f9fc; border-radius:10px; border-right:4px solid #f5a623;">
                      <tr><td style="padding:18px 18px;" align="right">
                        <p style="margin:0 0 6px; font-size:22px;">📋</p>
                        <p style="margin:0 0 6px; font-size:16px; font-weight:bold; color:#0b2a4a;">שחרור מהמכס</p>
                        <p style="margin:0; font-size:14px; line-height:1.6; color:#5a6773;">תיאום מלא מול עמילות המכס, כולל מסמכים ואישורים.</p>
                      </td></tr>
                    </table>
                  </td>
                  <td class="col" width="50%" valign="top" style="padding:0 10px 18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f9fc; border-radius:10px; border-right:4px solid #f5a623;">
                      <tr><td style="padding:18px 18px;" align="right">
                        <p style="margin:0 0 6px; font-size:22px;">🚚</p>
                        <p style="margin:0 0 6px; font-size:16px; font-weight:bold; color:#0b2a4a;">Door to Door</p>
                        <p style="margin:0; font-size:14px; line-height:1.6; color:#5a6773;">מהמחסן של הספק ועד המחסן שלכם, כולל הובלה יבשתית.</p>
                      </td></tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Why us -->
          <tr>
            <td class="px" style="padding:14px 36px 34px;" align="right">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b2a4a; border-radius:12px;">
                <tr>
                  <td style="padding:26px 26px;" align="right">
                    <p style="margin:0 0 16px; font-size:18px; font-weight:bold; color:#ffffff;">למה לעבוד איתנו?</p>
                    <p style="margin:0 0 10px; font-size:15px; line-height:1.6; color:#d4e1ee;"><span style="color:#f5a623; font-weight:bold;">✓</span>&nbsp; הצעות מחיר מהירות ושקופות, בלי הפתעות</p>
                    <p style="margin:0 0 10px; font-size:15px; line-height:1.6; color:#d4e1ee;"><span style="color:#f5a623; font-weight:bold;">✓</span>&nbsp; מעקב ועדכונים שוטפים על כל משלוח</p>
                    <p style="margin:0 0 10px; font-size:15px; line-height:1.6; color:#d4e1ee;"><span style="color:#f5a623; font-weight:bold;">✓</span>&nbsp; רשת סוכנים בנמלים המרכזיים בעולם</p>
                    <p style="margin:0; font-size:15px; line-height:1.6; color:#d4e1ee;"><span style="color:#f5a623; font-weight:bold;">✓</span>&nbsp; יחס אישי וחם עבור כל משלוח, קטן או גדול</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td class="px" style="padding:0 36px 38px;" align="center">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fff7e8; border:1px solid #f5d79e; border-radius:12px;">
                <tr>
                  <td style="padding:24px 24px;" align="center">
                    <p style="margin:0 0 8px; font-size:22px;">✉️</p>
                    <p style="margin:0 0 8px; font-size:17px; font-weight:bold; color:#0b2a4a;">
                      רוצים לפנות אלינו? פשוט השיבו למייל זה.
                    </p>
                    <p style="margin:0; font-size:15px; line-height:1.7; color:#3d4a57;">
                      יש לכם משלוח בדרך או בתכנון? כתבו לנו את הפרטים בתשובה למייל, ונחזור אליכם בהקדם.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Signature -->
          <tr>
            <td class="px" style="padding:0 36px 32px;" align="right">
              <p style="margin:0; font-size:15px; line-height:1.7; color:#3d4a57;">
                בברכה,<br>
                <strong style="color:#0b2a4a;">צוות אורדן קרגו בע"מ</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="px" style="background-color:#f6f9fc; border-top:1px solid #e1e8ef; padding:24px 36px;" align="center">
              <p style="margin:0 0 6px; font-size:14px; font-weight:bold; color:#0b2a4a;">אורדן קרגו בע"מ</p>
              <p style="margin:0 0 12px; font-size:13px; line-height:1.7; color:#6b7885;">לפרטים נוספים, השיבו למייל זה.</p>
              <p style="margin:0; font-size:11px; color:#9aa6b2;">
                קיבלתם מייל זה כי אתם לקוחות או אנשי קשר של אורדן קרגו.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;

// Client details come from a PDF (untrusted input), so escape them before they go into HTML
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

return $input.all().map((item) => {
  const client = item.json.body || {};
  const name = client.companyName ? escapeHtml(client.companyName) : 'לקוח יקר';

  // Test mode: the email goes to the project inbox, with a banner showing the real recipient
  const banner =
    '<div dir="rtl" style="background:#fff3b0;border-bottom:2px solid #e0b100;padding:12px 16px;' +
    'font-family:Arial,sans-serif;font-size:14px;color:#5c4a00;text-align:center;">' +
    'מצב בדיקה — המייל הזה היה נשלח אל: <strong dir="ltr">' +
    escapeHtml(client.email) +
    '</strong></div>';

  const html = TEMPLATE.replace('{{TEST_BANNER}}', banner).replace('{{CLIENT_NAME}}', name);

  return {
    json: {
      subject: 'Ordan Cargo — שמחים להכיר',
      html,
      client,
    },
  };
});
