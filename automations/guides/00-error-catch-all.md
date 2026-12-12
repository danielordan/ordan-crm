# מדריך: תהליך 00 — Error Catch-All (מייל על כל אוטומציה שנכשלה)

## מטרה

כשאחת האוטומציות האחרות (01–05) נכשלת, נשלח מייל לתיבת ה-Gmail של הפרויקט: איזו אוטומציה נכשלה, באיזה שלב, מתי, מה הייתה השגיאה, וקישור להרצה ב-n8n. כך תקלה לא עוברת בשקט.

גרסת n8n בזמן הבנייה: 3.4.2 (Docker מקומי, `http://localhost:5678`).

## תרשים זרימה

```
01 / 02 / 03 / 04 / 05 נכשל (בהרצה אמיתית)
        │  (Settings → Error Workflow = 00)
        ▼
Error Trigger → Send an Email (לתיבת הפרויקט)
```

## הכנה חד-פעמית (משותפת לכל התהליכים)

- **Credential מסוג SMTP** בשם `SMTP account`, לשליחת מיילים מ-Gmail של הפרויקט:
  - **User:** כתובת ה-Gmail המלאה של הפרויקט
  - **Password:** סיסמת אפליקציה (App Password) של Google, 16 אותיות **בלי רווחים** (דורש אימות דו-שלבי בחשבון)
  - **Host:** `smtp.gmail.com`, **Port:** `465`, **SSL/TLS:** דלוק
- משתמשים בצומת **Send Email** (אייקון מעטפה), ולא בצומת **Gmail**. צומת Gmail דורש ב-n8n מקומי פרויקט נפרד ב-Google Cloud, והחיבור שלו עלול להתנתק כל 7 ימים.

## הצמתים, לפי סדר החיבור

### 1. Error Trigger

אין מה למלא.

### 2. Send an Email

- **Credential:** `SMTP account`
- **From Email / To Email:** כתובת ה-Gmail של הפרויקט
- **Subject** (Expression):
  ```
  ⚠️ אוטומציה נכשלה: {{ $json.workflow.name }}
  ```
- **Email Format:** `HTML`
- **HTML** (Expression):
  ```
  <div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.8;">
  <h2 style="color:#b42318;">⚠️ אוטומציה נכשלה</h2>
  <table style="border-collapse:collapse;">
  <tr><td style="padding:4px 0;color:#6b7885;">אוטומציה:</td><td style="padding:4px 12px;">{{ $json.workflow.name }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">שלב שנכשל:</td><td style="padding:4px 12px;">{{ $json.execution.lastNodeExecuted || 'לא ידוע' }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">זמן:</td><td style="padding:4px 12px;">{{ $now.setZone('Asia/Jerusalem').toFormat('dd/MM/yyyy HH:mm') }}</td></tr>
  <tr><td style="padding:4px 0;color:#6b7885;">שגיאה:</td><td style="padding:4px 12px;" dir="ltr">{{ String($json.execution.error?.message || 'לא ידוע').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }}</td></tr>
  </table>
  <p>{{ $json.execution.url ? '<a href="' + $json.execution.url + '">פתיחת ההרצה ב-n8n</a>' : '' }}</p>
  <p style="color:#9aa6b2;font-size:12px;">נשלח אוטומטית ממערכת הלידים של Ordan Cargo</p>
  </div>
  ```
  הודעת השגיאה עוברת escape, כי היא יכולה להכיל טקסט שהגיע מ-PDF או מה-AI.
- **Options → Append n8n Attribution:** כבוי.

שמירה (Cmd + S) ו-**Publish**.

## חיבור תהליך אחר ל-00

בכל תהליך: **⋯ → Settings → Error Workflow** = `00 — Error Catch-All` → **Save**. מחוברים: 01, 02, 03, 04, 05.

## בדיקות

| #   | בדיקה                  | איך                                                                                                                                                                                                      | תוצאה צפויה                                                                                       | תוצאה בפועל   |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------- |
| 1   | כשל מכוון ב-04         | ב-Terminal, עם הערך של `N8N_SHARED_SECRET` מ-`backend/.env` במקום `הסוד`: `curl -X POST http://localhost:5678/webhook/new-user -H "X-Automations-Key: הסוד" -H "Content-Type: application/json" -d '{}'` | מייל "⚠️ אוטומציה נכשלה: 04 — New user alert", שלב Stop and Error; ב-Executions: 04 אדום, 00 ירוק | ✅ המייל הגיע |
| 2   | כשל מכוון ב-05, דרך 01 | שורת `throw` זמנית ב-Prepare lead, והעלאת לקוח מהאפליקציה (פירוט במדריך 05)                                                                                                                              | מייל שגיאה על 05; 01 לא נפגע                                                                      | ✅            |

**חשוב:** Error Workflow מופעל רק בהרצה אמיתית (Webhook, Schedule, או תהליך שהופעל מתהליך אחר בהרצה אמיתית). כשלוחצים Execute מתוך העורך, הוא **לא** מופעל.

## תקלות ופתרונות

| תקלה                                        | סיבה                                                  | פתרון                                                                  |
| ------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- |
| שמירת ה-SMTP נכשלה                          | רווחים בסיסמת האפליקציה, SSL/TLS כבוי, או User לא מלא | סיסמה רצופה בלי רווחים, SSL/TLS דלוק עם פורט 465, User עם `@gmail.com` |
| הודעות אדומות "undefined" בשדות בזמן הבנייה | עוד לא הייתה תקלה שממנה אפשר למלא את הפרטים           | תקין, להתעלם                                                           |
