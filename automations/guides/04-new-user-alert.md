# מדריך: תהליך 04 — New user alert (התראה על משתמש חדש)

## מטרה

כשמשתמש חדש נרשם לאפליקציה (עם Google או עם שם משתמש וסיסמה), נשלח מייל לתיבת ה-Gmail של הפרויקט: מי נרשם, איך, מתי, ופרטים שעוזרים לזהות הרשמה חשודה (מייל, מספר משתמש, מכשיר, מיקום). כתובת IP **לא** נשלחת, מטעמי פרטיות.

## תרשים זרימה

```
אפליקציה (משתמש חדש נרשם)
   │  POST /webhook/new-user  + Header X-Automations-Key
   ▼
Webhook → If (יש userId?) ─true→ Send Email
                          └false→ Stop and Error → (00 שולח מייל שגיאה)
```

## הכנה חד-פעמית

- **Credential מסוג Header Auth** בשם `Automations key`:
  - **Name:** `X-Automations-Key`
  - **Value:** המפתח הסודי המשותף, אותו ערך כמו `N8N_SHARED_SECRET` ב-`backend/.env` (מחרוזת של 64 תווים שנוצרה ב-`openssl rand -hex 32`). **זה לא** סיסמת האפליקציה של Google.
- **Credential מסוג SMTP** בשם `SMTP account` (ראה מדריך 00).
- ב-`backend/.env`: `N8N_WEBHOOK_BASE_URL=http://localhost:5678` ו-`N8N_SHARED_SECRET`.

## מה האפליקציה שולחת (בתוך `body`)

`userId`, `displayName`, `method` (`google` או סיסמה), `registeredAt`, `email` (רק בהרשמה עם Google), `userNumber`, `device` (למשל "Chrome on Mac"), `location` (רק באתר שבאוויר; מקומית ריק).

## הצמתים, לפי סדר החיבור

### הגדרות התהליך

**⋯ → Settings → Error Workflow:** `00 — Error Catch-All`.

### 1. Webhook (On webhook call)

| שדה            | ערך                               |
| -------------- | --------------------------------- |
| HTTP Method    | `POST`                            |
| Path           | `new-user`                        |
| Authentication | `Header Auth` → `Automations key` |
| Respond        | `Immediately`                     |

### 2. If

- תנאי: `{{ $json.body.userId }}` → **String → is not empty**
- **true** → Send Email. **false** → Stop and Error.

### 3. Stop and Error (ביציאת false)

- **Error Message:**
  ```
  ההודעה שהגיעה מהאפליקציה לא תקינה: חסר מזהה משתמש (userId)
  ```

### 4. Send Email (ביציאת true)

- **Credential:** `SMTP account`. **From / To:** כתובת ה-Gmail של הפרויקט.
- **Subject** (Expression):
  ```
  משתמש חדש: {{ $json.body.displayName || 'ללא שם' }}
  ```
- **Email Format:** `HTML`
- **HTML** (Expression):
  ```
  <div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.8;">
  <h2 style="color:#0b2a4a;">משתמש חדש במערכת</h2>
  <p><strong>{{ $json.body.displayName || 'ללא שם' }}</strong> נרשם/ה למערכת {{ $json.body.method === 'google' ? 'עם Google' : 'עם שם משתמש וסיסמה' }}.</p>
  <table style="border-collapse:collapse;">
  <tr><td style="padding:4px 0;color:#6b7885;">זמן:</td><td style="padding:4px 12px;">{{ DateTime.fromISO($json.body.registeredAt).setZone('Asia/Jerusalem').toFormat('dd/MM/yyyy HH:mm') }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">מייל:</td><td style="padding:4px 12px;" dir="ltr">{{ $json.body.email || 'אין (הרשמה עם שם משתמש)' }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">מספר משתמש:</td><td style="padding:4px 12px;">{{ $json.body.userNumber ?? 'לא ידוע' }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">מכשיר:</td><td style="padding:4px 12px;" dir="ltr">{{ $json.body.device || 'לא ידוע' }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">מיקום:</td><td style="padding:4px 12px;">{{ $json.body.location || 'לא ידוע' }}</td></tr>
  </table>
  <p style="color:#9aa6b2;font-size:12px;">נשלח אוטומטית ממערכת הלידים של Ordan Cargo</p>
  </div>
  ```
- **Options → Append n8n Attribution:** כבוי.

שמירה (Cmd + S) ו-**Publish**. בלי Publish ה-Webhook לא מקבל הודעות מהאפליקציה.

## בדיקות

| #   | בדיקה        | איך                                                   | תוצאה צפויה                                                            | תוצאה בפועל                                 |
| --- | ------------ | ----------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------- |
| 1   | הרשמה רגילה  | הרשמה ב-http://localhost:3000/sign-up עם `test-n8n-1` | מייל "משתמש חדש: test-n8n-1"; הרצה ירוקה ב-Executions                  | ✅                                          |
| 2   | פרטים נוספים | הרשמה עם `test-n8n-2` אחרי עדכון ה-HTML               | מייל עם זמן, מספר משתמש, מכשיר; מיקום "לא ידוע" (מקומית)               | ✅                                          |
| 3   | מקרה שגיאה   | `curl` עם גוף ריק `{}` (פירוט במדריך 00)              | 04 נעצר ב-Stop and Error; מייל שגיאה מ-00                              | ✅                                          |
| 4   | אבטחת גישה   | —                                                     | ה-Webhook מוגן ב-Header Auth: בקשה בלי `X-Automations-Key` הנכון נדחית | לפי ההגדרות; לא הורצה בדיקה נפרדת בלי המפתח |

## תקלות ופתרונות

| תקלה                                   | סיבה                      | פתרון                                                                           |
| -------------------------------------- | ------------------------- | ------------------------------------------------------------------------------- |
| נבחר צומת **Gmail** ("Send a message") | שני צמתים דומים בחיפוש    | מוחקים ובוחרים **Send Email** עם אייקון המעטפה                                  |
| בלבול בין שני הסודות                   | —                         | `Automations key` = המפתח המשותף מ-`backend/.env`; סיסמת Google משמשת רק ב-SMTP |
| הודעות אדומות "undefined" בזמן הבנייה  | עוד לא הגיעה הודעה אמיתית | תקין                                                                            |

## מעבר ל-Production (13.12.2026)

- ב-Vercel (פרויקט ה-Backend, Production בלבד): `N8N_WEBHOOK_BASE_URL` = הכתובת הקבועה של ngrok, ו-`N8N_SHARED_SECRET`, ואז Redeploy.
- הרשמה של `test-live-1` באתר שבאוויר: המייל הגיע מיד, **עם מיקום**. ✅
- כש-ngrok סגור: הרשמה של `test-live-2` הצליחה כרגיל, ולא נשלח מייל (כצפוי). ✅
