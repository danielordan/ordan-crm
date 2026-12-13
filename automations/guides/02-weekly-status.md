# מדריך: תהליך 02 — Weekly status (סיכום שבועי של סריקות HBL)

## מטרה

כל יום ראשון ב-09:00 (שעון ישראל), n8n שואל את האפליקציה כמה קבצי HBL נסרקו ב-7 הימים האחרונים ומה עלה בגורלם, ושולח מייל סיכום לתיבת ה-Gmail של הפרויקט.

## תרשים זרימה

```
Schedule Trigger (ראשון 09:00)
   ▼
HTTP Request  GET /api/v1/automations/weekly-summary  + Header X-Automations-Key
   ▼
Send Email (סיכום)
כשל בהרצה אמיתית → 00 — Error Catch-All
```

## מה האפליקציה מחזירה

`from`, `to` (7 ימים אחורה מרגע הבקשה, בשעון עולמי UTC), `total`, `autoSuccess`, `manualReview`, `possibleDuplicates` (מתוך manualReview), `duplicates`, `notRead`. החלק הזה באפליקציה חסום לכל מי שלא שולח את המפתח הסודי.

## הצמתים, לפי סדר החיבור

### הגדרות התהליך

**⋯ → Settings:**

- **Error Workflow:** `00 — Error Catch-All`
- **Timezone:** `Asia/Jerusalem`, כדי ש-09:00 יהיה לפי שעון ישראל.

### 1. Schedule Trigger

| שדה                    | ערך      |
| ---------------------- | -------- |
| Trigger Interval       | `Weeks`  |
| Weeks Between Triggers | `1`      |
| Trigger on Weekdays    | `Sunday` |
| Trigger at Hour        | `9am`    |
| Trigger at Minute      | `0`      |

### 2. HTTP Request

- **Method:** `GET`
- **URL:**
  ```
  https://ordan-crm.vercel.app/api/v1/automations/weekly-summary
  ```
  זו כתובת ה-Backend שבאוויר (מ-13.12.2026). לבדיקה מול האפליקציה המקומית: `http://host.docker.internal:4000/api/v1/automations/weekly-summary` (`host.docker.internal` מאפשר ל-n8n שרץ ב-Docker להגיע לאפליקציה שרצה במחשב).
- **Authentication:** `Generic Credential Type` → **Generic Auth Type:** `Header Auth` → `Automations key` (אותו חיבור כמו ב-Webhook של 04).

### 3. Send Email

- **Credential:** `SMTP account`. **From / To:** כתובת ה-Gmail של הפרויקט.
- **Subject** (Expression):
  ```
  סיכום סריקות HBL לשבוע {{ DateTime.fromISO($json.from).setZone('Asia/Jerusalem').toFormat('dd/MM') }}–{{ DateTime.fromISO($json.to).setZone('Asia/Jerusalem').toFormat('dd/MM/yyyy') }}
  ```
- **Email Format:** `HTML`
- **HTML** (Expression):
  ```
  <div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.8;">
  <h2 style="color:#0b2a4a;">סיכום סריקות HBL השבועי</h2>
  <p>תקופה: {{ DateTime.fromISO($json.from).setZone('Asia/Jerusalem').toFormat('dd/MM/yyyy') }} – {{ DateTime.fromISO($json.to).setZone('Asia/Jerusalem').toFormat('dd/MM/yyyy') }}</p>
  <table style="border-collapse:collapse;">
  <tr><td style="padding:4px 0;color:#6b7885;">סה"כ סריקות:</td><td style="padding:4px 12px;font-weight:bold;">{{ $json.total }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">✅ הצליחו:</td><td style="padding:4px 12px;">{{ $json.autoSuccess }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">✋ דורשות טיפול ידני:</td><td style="padding:4px 12px;">{{ $json.manualReview }} (מתוכן כפילות אפשרית: {{ $json.possibleDuplicates }})</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">🔁 כפולות:</td><td style="padding:4px 12px;">{{ $json.duplicates }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">❌ לא נקראו:</td><td style="padding:4px 12px;">{{ $json.notRead }}</td></tr>
  </table>
  <p style="color:#9aa6b2;font-size:12px;">נשלח אוטומטית ממערכת הלידים של Ordan Cargo</p>
  </div>
  ```
- **Options → Append n8n Attribution:** כבוי.

**Execute workflow** לבדיקה, שמירה (Cmd + S) ו-**Publish**. רק אחרי Publish המייל נשלח לבד בכל יום ראשון.

## בדיקות

| #   | בדיקה           | איך                                         | תוצאה צפויה                                               | תוצאה בפועל            |
| --- | --------------- | ------------------------------------------- | --------------------------------------------------------- | ---------------------- |
| 1   | תשובת האפליקציה | Execute step ב-HTTP Request (האפליקציה רצה) | `from`/`to` בהפרש 7 ימים, ומספרים שמסתכמים ל-`total`      | ✅ 21 = 4 + 7 + 10 + 0 |
| 2   | מייל הסיכום     | Execute workflow                            | מייל עם התקופה בפורמט ישראלי והמספרים                     | ✅ הגיע                |
| 3   | אבטחת גישה      | בקשה לכתובת בלי המפתח                       | נחסמת                                                     | ✅ נבדק בצד האפליקציה  |
| 4   | מקרה שגיאה      | —                                           | אם האפליקציה לא זמינה, ה-HTTP Request נכשל ו-00 שולח מייל | לא נבדק בנפרד          |

## תקלות ופתרונות

| שאלה / תקלה             | הסבר                                                                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| "השעה ב-from וב-to זהה" | תקין: רק השעה זהה, והתאריכים בהפרש 7 ימים. השעה מוצגת ב-UTC (האות Z), ולכן היא שעתיים מאחורי שעון ישראל. במייל מוצגים תאריכים בשעון ישראל |

## מעבר ל-Production (13.12.2026)

- ה-URL ב-HTTP Request הוחלף לכתובת ה-Backend שבאוויר, ואז Save + Publish.
- Execute step: המספרים הגיעו מהאתר שבאוויר. Execute workflow: המייל הגיע עם אותם מספרים. ✅
- תקלה: `Invalid URL ... must start with "http" or "https"` — הכתובת הודבקה בלי `https://`. פתרון: להדביק את הכתובת המלאה.
- כתובת ה-Backend נמצאת ב-Vercel, בפרויקט ה-Backend → Overview → Domains. **לא** במסך Settings → Domains, שמציע לקנות דומיין.
