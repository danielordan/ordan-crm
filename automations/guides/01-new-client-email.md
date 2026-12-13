# מדריך: תהליך 01 — New client email (מייל היכרות ללקוח חדש)

## מטרה

כשהאפליקציה שומרת לקוח חדש בסטטוס **Success** (נקרא בהצלחה מ-HBL, לא כפול ולא חסרים בו שדות), נשלח מייל היכרות מעוצב מהתבנית של Ordan Cargo, עם שם הלקוח. אחרי המייל, 01 מפעיל את תהליך **05 — Hot lead check** (בדיקת ליד חם עם AI), ולא מחכה לו.

**מצב בדיקה:** המייל נשלח לתיבת ה-Gmail של הפרויקט, **לא** ללקוח. בראש המייל מופיע פס צהוב: "מצב בדיקה — המייל הזה היה נשלח אל: <מייל הלקוח>".

## תרשים זרימה

```
אפליקציה (לקוח נשמר ב-Success)
   │  POST /webhook/new-client  + Header X-Automations-Key
   ▼
Webhook → If (יש clientId וגם email?) ─true→ Code in JavaScript → Send an Email
                                     │                                   │
                                     └false→ Stop and Error             ▼
                                                              Client for hot lead check
                                                                         │
                                                                         ▼
                                                              Run hot lead check ──→ 05 (לא מחכה)
כשל בהרצה אמיתית → 00 — Error Catch-All
```

## מה האפליקציה שולחת (בתוך `body`)

`clientId`, `companyName`, `email`, `phone`, `address`, `shipperName`, `originCountry`, `originPort`, `destinationPort`, `dateAdded`.

## הצמתים, לפי סדר החיבור

### הגדרות התהליך

**⋯ → Settings → Error Workflow:** `00 — Error Catch-All` → **Save**.

### 1. Webhook

| שדה            | ערך                                          |
| -------------- | -------------------------------------------- |
| HTTP Method    | `POST`                                       |
| Path           | `new-client`                                 |
| Authentication | `Header Auth` → `Automations key` (כמו ב-04) |
| Respond        | `Immediately`                                |

### 2. If

- תנאי 1: `{{ $json.body.clientId }}` → **String → is not empty**
- **Add condition**, תנאי 2: `{{ $json.body.email }}` → **String → is not empty**
- בין התנאים: **AND**.

### 3. Stop and Error (ביציאת false)

```
ההודעה שהגיעה מהאפליקציה לא תקינה: חסר מזהה לקוח או מייל
```

### 4. Code in JavaScript (ביציאת true)

- **Mode:** Run Once for All Items, **Language:** JavaScript.
- הקוד: [`automations/n8n-snippets/01-build-email.js`](../n8n-snippets/01-build-email.js). פותחים את הקובץ, Cmd + A, Cmd + C, ומדביקים במקום הקוד שבצומת.
- מה הוא עושה:
  1. מחזיק עותק של תבנית המייל ([`automations/templates/client-intro-email.html`](../templates/client-intro-email.html)).
  2. מכניס את שם החברה במקום `{{CLIENT_NAME}}` (אם אין שם: "לקוח יקר").
  3. עושה escape לשם ולמייל, כי הם מגיעים מ-PDF.
  4. מוסיף את הפס הצהוב של מצב הבדיקה.
  5. מוציא `subject`, `html`, ו-`client` (פרטי הלקוח, ל-05).
- הוא לא שולח ולא שומר כלום בעצמו.

### 5. Send an Email

- **Credential:** `SMTP account`. **From / To:** כתובת ה-Gmail של הפרויקט.
- **Subject** (Expression): `{{ $json.subject }}` (יוצא "Ordan Cargo — שמחים להכיר")
- **Email Format:** `HTML`
- **HTML** (Expression): `{{ $json.html }}`
- **Options → Append n8n Attribution:** כבוי.

### 6. Client for hot lead check (Edit Fields (Set))

- **Mode:** Manual Mapping
- שדה אחד: **Name** `client`, **Type** `Object`, **Value** (Expression):
  ```
  {{ $('Code in JavaScript').item.json.client }}
  ```
- **Include Other Input Fields:** כבוי.
- **למה:** הפלט של Send an Email הוא רק אישור שליחה (`accepted`, `rejected`...), בלי פרטי הלקוח. הצומת שולף אותם מחדש בצורה ש-05 מצפה לה.

### 7. Run hot lead check (Execute A Sub Workflow)

- **Source:** Database
- **Workflow:** From list → `05 — Hot lead check`
- **Mode:** Run once with all items
- **Options → Wait For Sub-Workflow Completion:** כבוי. בדיקת ה-AI לוקחת כמה שניות, וכך כשל בה לא מפיל את 01.
- ההודעה הצהובה "This sub-workflow will consume all input data" היא מידע בלבד.

שמירה (Cmd + S) ו-**Publish**. האפליקציה פונה לגרסה המפורסמת. לכן אחרי כל שינוי: Save ואז Publish.

## בדיקות

| #   | בדיקה                  | איך                                                                               | תוצאה צפויה                                                                         | תוצאה בפועל                                                                     |
| --- | ---------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1   | מייל היכרות מהאפליקציה | העלאת HBL מ-`samples/` ב-http://localhost:3000 (אם הלקוח כפול: מוחקים ומעלים שוב) | מייל "Ordan Cargo — שמחים להכיר" עם פס צהוב ושם החברה                               | ✅                                                                              |
| 2   | 01 ← 05 מתוך n8n       | נתוני בדיקה של MSC מוצמדים ל-Webhook (Edit Output), Execute workflow              | כל הצמתים ירוקים; מייל היכרות ל-info@msc.com; ב-05 הרצה על MSC                      | ✅                                                                              |
| 3   | מקצה לקצה מהאפליקציה   | העלאת `FHS26100188-HBL DRAFT.pdf` של לקוח חדש                                     | לקוח ב-Success; 01 ו-05 רצו; מייל היכרות עם השם הנכון                               | ✅ (אחרי תיקון קריאת ה-HBL באפליקציה, ADR-50)                                   |
| 4   | כשל ב-05 לא מפיל את 01 | כשל מכוון ב-05 (פירוט במדריך 05)                                                  | 01 מסתיים בהצלחה ומייל ההיכרות נשלח; מייל שגיאה על 05                               | ✅                                                                              |
| 5   | אבטחת גישה             | —                                                                                 | ה-Webhook מוגן ב-Header Auth; פרטי הלקוח עוברים escape; המייל נשלח רק לתיבת הפרויקט | לפי ההגדרות; לא הורצה בדיקה נפרדת בלי המפתח, ולא בדיקה של גוף בלי clientId ל-01 |

**על נתוני הבדיקה המוצמדים ל-Webhook:** הם משמשים רק בהרצה ידנית מתוך העורך. הודעה אמיתית מהאפליקציה לא מושפעת מהם.

## תקלות ופתרונות

| תקלה                                              | סיבה                                                 | פתרון                             |
| ------------------------------------------------- | ---------------------------------------------------- | --------------------------------- |
| לא נשלח מייל אחרי העלאה                           | הלקוח נשמר ככפול או עם שדות חסרים, ולכן לא ב-Success | מוחקים את הלקוח או מעלים קובץ אחר |
| בצומת Client for hot lead check הסוג היה `String` | ברירת מחדל                                           | משנים ל-`Object`                  |
| הלקוח נקרא בשם חברת השילוח (FULLSEA) במקום WIGBOX | באג בקריאת ה-HBL באפליקציה, לא ב-n8n                 | תוקן באפליקציה (ADR-50)           |

## מעבר ל-Production (13.12.2026)

- אין ב-01 כתובות מקומיות, ולכן לא היה צריך לשנות בו דבר. מה שהשתנה: המשתנים ב-Vercel (ראו מדריך 04).
- העלאת HBL של לקוח חדש באתר שבאוויר: מייל היכרות עם פס צהוב, ו-05 הופעל ושלח מייל ליד חם. ✅
- כש-ngrok סגור: ההעלאה הצליחה כרגיל, בלי מייל (כצפוי). ✅
