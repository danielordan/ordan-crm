# מדריך: תהליך 03 — Weekly fix reminder (תזכורת שבועית ללקוחות שצריך להשלים)

## מטרה

כל יום ראשון ב-09:00 (שעון ישראל) נשלח מייל עם רשימת הלקוחות שממתינים להשלמה: חסרים להם פרטים, או שהם נשמרו ככפילות אפשרית. לכל לקוח מופיעים מה חסר, מתי נוסף, וקישור שפותח אותו באפליקציה ישר במצב עריכה. כשאין מה לתקן, המייל נשלח בכל זאת, עם "אין לקוחות שממתינים להשלמה".

## תרשים זרימה

```
Schedule Trigger (ראשון 09:00)
   ▼
HTTP Request  GET /api/v1/automations/failed-clients  + Header X-Automations-Key
   ▼
Code (בונה טבלה ונושא)
   ▼
Send Email
כשל בהרצה אמיתית → 00 — Error Catch-All
```

## מה האפליקציה מחזירה

`{ items: [...] }`. לכל לקוח: `id`, `companyName`, `missingFields` (רשימה), `errorDetails`, `dateAdded`.

## הצמתים, לפי סדר החיבור

### הגדרות התהליך

**⋯ → Settings:** **Error Workflow** = `00 — Error Catch-All`, **Timezone** = `Asia/Jerusalem` → **Save**.

### 1. Schedule Trigger

כמו ב-02: `Weeks`, `1`, `Sunday`, `9am`, `0`.

### 2. HTTP Request

- **Method:** `GET`
- **URL:**
  ```
  https://ordan-crm.vercel.app/api/v1/automations/failed-clients
  ```
  לבדיקה מקומית: `http://host.docker.internal:4000/api/v1/automations/failed-clients`.
- **Authentication:** `Generic Credential Type` → `Header Auth` → `Automations key`.

### 3. Code

- **Mode:** Run Once for All Items, **Language:** JavaScript.
- הקוד: [`automations/n8n-snippets/03-build-reminder.js`](../n8n-snippets/03-build-reminder.js).
- מה הוא עושה:
  1. `APP_URL` בראש הקוד (`https://ordan-future-clients.vercel.app`; לבדיקה מקומית `http://localhost:3000`) משמש לבניית קישורי העריכה.
  2. בודק שהגיעה רשימת `items`. אם לא, נכשל (ו-00 שולח מייל שגיאה).
  3. לכל לקוח: שם החברה (או `NOT Available`), מה חסר (או הסיבה, למשל כפילות אפשרית), תאריך בפורמט ישראלי, וקישור "עריכת לקוח" (`/clients/<id>?edit=true`).
  4. עושה escape לכל הפרטים, כי הם מגיעים מ-PDF.
  5. רשימה ריקה: "כל הלקוחות מלאים. אין מה לתקן השבוע. ✅".
  6. נושא: "N לקוחות ממתינים להשלמה", או "אין לקוחות שממתינים להשלמה".
- הוא לא משנה ולא שומר כלום באפליקציה.

### 4. Send Email

- **Credential:** `SMTP account`. **From / To:** כתובת ה-Gmail של הפרויקט.
- **Subject** (Expression): `{{ $json.subject }}`
- **Email Format:** `HTML`
- **HTML** (Expression): `{{ $json.html }}`
- **Options → Append n8n Attribution:** כבוי.

**Execute workflow** לבדיקה, שמירה (Cmd + S) ו-**Publish**.

## בדיקות

| #   | בדיקה           | איך                                           | תוצאה צפויה                                             | תוצאה בפועל           |
| --- | --------------- | --------------------------------------------- | ------------------------------------------------------- | --------------------- |
| 1   | תשובת האפליקציה | Execute step ב-HTTP Request                   | רשימה בשם `items`                                       | ✅                    |
| 2   | הקוד            | נבדק לפני ההדבקה עם רשימה מלאה ועם רשימה ריקה | טבלה / "אין מה לתקן"                                    | ✅                    |
| 3   | מייל וקישור     | Execute workflow ולחיצה על "עריכת לקוח"       | המייל מגיע, והקישור פותח את הלקוח במצב עריכה            | ✅                    |
| 4   | אבטחת גישה      | בקשה לכתובת בלי המפתח                         | נחסמת                                                   | ✅ נבדק בצד האפליקציה |
| 5   | מקרה שגיאה      | —                                             | תשובה בלי `items` או אפליקציה לא זמינה → כשל ומייל מ-00 | לא נבדק בנפרד         |

## למה 02 ו-03 נפרדים?

שניהם רצים באותו זמן, ואפשר היה לאחד אותם למייל שבועי אחד. ההפרדה נשמרה כי כך תקלה באחד לא עוצרת את השני, ומייל השגיאה אומר בדיוק מה נכשל.

## מעבר ל-Production (13.12.2026)

- ה-URL ב-HTTP Request הוחלף לכתובת ה-Backend שבאוויר, ו-`APP_URL` בקוד לכתובת האתר שבאוויר. Save + Publish.
- Execute workflow: המייל הגיע, והקישור "עריכת לקוח" נפתח באתר שבאוויר. ✅
