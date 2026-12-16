# תוכנית — Milestone 15: Automations with n8n

מקורות: `MILESTONES.md` (Milestone 15 והפריטים הפתוחים), PRD 4.8 ו-6, ARCHITECTURE 6.2, 11.8, 12, 14, 16, 18, 19, 20, ADR-29, ADR-45 ו-ADR-48, והקוד הקיים (`backend/src/processing/processing.service.ts`, `backend/src/users/users.service.ts`, `backend/src/users/users.repository.ts`, `backend/src/activity-log/`, `backend/src/clients/client-status.service.ts`, `backend/src/common/config/env.schema.ts`, `backend/src/common/guards/`, `backend/test/`).

> **עודכן ב-5.12.2026**, אחרי Milestones 13 ו-14 ולפי החלטות חדשות של המשתמש: ה-AI Agent **לא כותב את המייל ללקוח**. במקום זה הוא **בודק את החברה ומזהה ליד חם** (סעיף 7.5). המייל ללקוח יוצא מהתבנית כמו שהיא.

## 1. נקודת המוצא

- **אין היום שום שליחת מיילים** (PRD 4.8 ו-6, ARCHITECTURE 14, ADR-29). המסמכים האלה יעודכנו באישור המשתמש (סעיף 10).
- **האירועים כבר קיימים בקוד:** לקוח חדש נוצר ב-`ProcessingService.save`, והרשמה עם סיסמה ב-`UsersService.register`. כניסה עם Google עוברת ב-`UsersRepository.upsertByGoogleId`, שהיום **לא יודע להבדיל** בין כניסה ראשונה לכניסה חוזרת.
- **נתוני השבוע כבר נשמרים:** כל העלאה כותבת שורה ל-`activity_logs` עם `details.outcome` (ADR-45). מאז Milestone 14, לקוח שנשמר ככפילות אפשרית נרשם כ-`MANUAL_REVIEW` עם `details.possibleDuplicateOf` (ADR-48). אין צורך בשינוי במסד הנתונים.
- **שדות הלקוח (אחרי Milestone 13):** אין Incoterms ו-Shipment Type; יש `shipperName`. `phone` ו-`address` אינם חובה.
- **ב-Vercel הפונקציה עלולה להיעצר מיד אחרי התשובה** (כמו ב-ADR-45), ולכן השליחה ל-n8n צריכה להסתיים לפני שהתשובה נשלחת, עם זמן מוגבל.
- **אין שינוי במבנה מסד הנתונים ואין Migration.** אין שינוי ב-Frontend.
- **Docker:** חריגה מכוונת, לפי החלטת המשתמש (4.12.2026), רק להרצת n8n על המחשב של המשתמש. האפליקציה ממשיכה לרוץ ב-Vercel.

## 2. החלטות המשתמש

| # | שאלה | הבחירה |
|---|---|---|
| א | איך n8n נחשף לאינטרנט? (4.12, עודכן 12.12) | **ngrok, עם כתובת קבועה בחינם:** `https://backlight-badness-banish.ngrok-free.dev`. בהתחלה נבחר Cloudflare Quick Tunnel (כתובת זמנית), ב-12.12 המשתמש החליף ל-ngrok, כדי שלא יצטרכו לעדכן את Vercel אחרי כל הפעלה מחדש (ADR-51). |
| ב | יום ושעת המיילים השבועיים (4.12) | **יום ראשון 09:00, שעון ישראל.** |
| ג | לאן נשלחות ההתראות (4.12) | **ל-Gmail של הפרויקט**, כמו המייל ללקוח. |
| ד | כניסה ראשונה עם Google = משתמש חדש? (4.12) | **כן.** התראה גם בהרשמה עם סיסמה וגם בכניסה הראשונה עם Google. |
| ה | תפקיד ה-AI Agent (5.12) | **בדיקת החברה וזיהוי ליד חם.** ה-Agent מחפש מידע על החברה. אם לדעתו יש לה פעילות בהיקף עולמי — זה ליד חם, ונשלח מייל למשתמש: נוסף ליד חם, ויש להרים טלפון ללקוח ולבדוק אם יש לו עוד פעילות. ה-AI **לא** כותב את המייל ללקוח. |
| ו | שפת מיילי ההתראה הפנימיים (5.12) | **עברית.** |
| ז | שם החברה באנגלית (5.12) | **Ordan Cargo** (מתקנים את `Orden Cargo Ltd.` בתבנית). |
| ח | קישור "להסרה מרשימת התפוצה" (5.12) | **מוסר.** נשאר רק המשפט "קיבלתם מייל זה כי...". |
| ט׳ | פרטי הקשר בתחתית המייל ללקוח (5.12) | **בלי פרטי קשר.** במקום הטלפון, המייל, האתר והכתובת יופיע רק: "לפרטים נוספים, השיבו למייל זה." |

### החלטות טכניות שמוצעות בתוכנית (ברירות מחדל פשוטות)

| # | נושא | ההצעה | למה |
|---|---|---|---|
| ט | איך n8n מקבל את נתוני האוטומציות השבועיות | **שני Endpoints מוגנים ב-Backend** (סעיף 5), ולא קריאה ישירה ממסד הנתונים | פרטי הגישה למסד הנתונים לא יוצאים מ-Vercel, והחישוב נבדק ב-Tests |
| י | המודל של ה-AI Agent | **OpenAI** (אותו ספק של החילוץ), עם מפתח נפרד שמוגדר רק בתוך n8n | כבר יש חשבון; מפתח נפרד אפשר לבטל בלי לפגוע בחילוץ |
| יא | איך ה-Agent מחפש מידע על החברה | **חיפוש אינטרנט מובנה של OpenAI** (Web Search), דרך אותו מפתח. אם בגרסת n8n שתיבחר אין לזה תמיכה — כלי חיפוש **Tavily** (חשבון חינמי, עד 1,000 חיפושים בחודש), באישור המשתמש | בלי חיפוש באינטרנט, המודל יודע רק על חברות גדולות ומוכרות, ועלול לנחש |
| יב | החיבור ל-Gmail | **SMTP עם App Password** של חשבון ה-Gmail של הפרויקט | הדרך הפשוטה ביותר, בלי OAuth ב-Google Cloud. דורש אימות דו-שלבי |
| יג | מפתח סודי | **מפתח אחד משותף** (`N8N_SHARED_SECRET`) לשני הכיוונים | פשוט לניהול; נפרד מ-`BACKEND_API_KEY`, ולכן n8n לא מקבל גישה לשאר ה-API |
| יד | איך שתי האוטומציות של לקוח חדש מופעלות | ה-Backend שולח **אירוע אחד** (`new-client`) ל-Workflow 01. אחרי שליחת המייל, 01 מפעיל את Workflow 05 (בדיקת ליד חם) כ-Sub-workflow, **בלי לחכות לו** | קריאה אחת מה-Backend (זמן המתנה אחד), וכל אוטומציה עדיין ב-Workflow משלה |

> **שינוי בדרך העבודה (החלטת המשתמש, 5.12):** ה-Workflows נבנים יחד עם המשתמש, צעד אחר צעד, ב-n8n שכבר רץ אצלו ב-Docker (`http://localhost:5678`), ולא נוצרים כקבצים מראש. מהתשתית שבסעיף הזה נשארה בינתיים רק תבנית המייל (`automations/templates/client-intro-email.html`). המייל נשלח בצומת **Send Email** (SMTP), ולא בצומת Gmail, כי צומת Gmail דורש פרויקט נפרד ב-Google Cloud.

> **התקדמות (9.12.2026):** נבנו ונבדקו ב-n8n המקומי: 04, 00 (כולל כשל מכוון מ-04), 01, 02, 03. נשאר: 05 (ממתין למפתח OpenAI), חיבור 01 ← 05, ומעבר לאתר שבאוויר. קוד צומתי ה-Code שמודבקים ב-n8n נמצא ב-`automations/n8n-snippets/` (ב-03 צריך לעדכן `APP_URL` בכתובת האתר שבאוויר). ב-02 וב-03 ה-HTTP Request פונה בינתיים אל `http://host.docker.internal:4000`.

> **התקדמות (12.12.2026):** ngrok הותקן וחובר לחשבון. `https://backlight-badness-banish.ngrok-free.dev` פותח את n8n מהאינטרנט (אחרי דף האזהרה של ngrok החינמי ומסך הכניסה של n8n). `WEBHOOK_URL` של n8n לא שונה: האפליקציה לא צריכה אותו, ושינוי שלו מחייב ליצור את ה-Container מחדש, מה שהיה מוחק את ה-Workflows (אין Volume). 05 נבנה ונבדק ב-11.12 (מדריך: `automations/guides/05-hot-lead-check.md`). 6 ה-Workflows יוצאו ב-12.12 (`n8n export:workflow`) אל `automations/workflows/` — גיבוי, ובלי מפתחות (רק שמות Credentials). נשאר: מעבר לאתר שבאוויר (`APP_URL` ב-01, 03 ו-05, `BACKEND_URL` ב-02 ו-03, משתני Vercel), Test קובצי ה-JSON, README ועדכון מסמכים.

> **התקדמות (13.12.2026):** Migration `007` אומת על Production. משתני n8n נוספו ב-Vercel (Backend, Production) ובוצע Redeploy. ב-n8n: כתובת ה-Backend שבאוויר (`https://ordan-crm.vercel.app`) ב-02 ו-03, ו-`APP_URL` של האתר שבאוויר ב-03 ו-05 (ב-01 אין כתובת מקומית). המשתמש בדק באתר שבאוויר: 02 ו-03 (הרצה ידנית, מייל וקישור), העלאה ← 01 + 05 (מייל היכרות ומייל ליד חם), הרשמה ← 04 (עם מיקום), ו-ngrok סגור ← העלאה והרשמה עובדות בלי מיילים. גיבויי ה-Workflows יוצאו מחדש.

## 3. התשתית — תיקייה חדשה `automations/`

```text
automations/
  docker-compose.yml        ← n8n (the ngrok tunnel runs outside Docker)
  .env.example              ← variable names only, no values
  templates/
    client-intro-email.html ← the user's template (copied from Downloads)
  workflows/
    00-error-catch-all.json
    01-new-client-email.json
    02-weekly-status.json
    03-weekly-fix-reminder.json
    04-new-user-alert.json
    05-hot-lead-check.json
```

- **`docker-compose.yml`** — שירות אחד:
  - `n8n`: Image של n8n בגרסה קבועה (נבחרת בזמן הבנייה, לא `latest`). נתונים נשמרים ב-Docker volume בשם `n8n_data`. פורט `5678` פתוח **רק למחשב המקומי** (`127.0.0.1`). `GENERIC_TIMEZONE` ו-`TZ` = `Asia/Jerusalem`. `restart: unless-stopped`. התבניות מחוברות כתיקייה לקריאה בלבד (`./templates:/templates:ro`, עם `N8N_RESTRICT_FILE_ACCESS_TO=/templates`).
- **ה-Tunnel (ngrok):** לא רץ ב-Docker. מותקן ב-Mac (`brew install ngrok`), מחובר לחשבון החינמי של המשתמש (Authtoken שנשמר פעם אחת), ומופעל בחלון Terminal שנשאר פתוח: `ngrok http --url=backlight-badness-banish.ngrok-free.dev 5678`. הכתובת קבועה.
- **`automations/.env.example`** (את הערכים המשתמש ממלא ב-`automations/.env`):
  - `N8N_ENCRYPTION_KEY` — מצפין את פרטי הגישה ש-n8n שומר (Gmail, OpenAI).
  - `N8N_SHARED_SECRET` — אותו ערך כמו ב-Backend.
  - `NOTIFY_EMAIL` — כתובת ה-Gmail של הפרויקט (לאן נשלחים כל המיילים).
  - `BACKEND_URL` — כתובת ה-Backend שה-Workflows השבועיים פונים אליו (Production, או `http://host.docker.internal:4000` לבדיקה מקומית).
  - `APP_URL` — כתובת האתר, לבניית קישורים ללקוח (`https://ordan-future-clients.vercel.app`).
- n8n קורא את המשתנים ב-`$env` (`N8N_BLOCK_ENV_ACCESS_IN_NODE=false`). אין כתובות או מפתחות בתוך קובצי ה-JSON.
- **פרטי הגישה ל-Gmail ול-OpenAI** (ול-Tavily, אם יידרש) מוזנים על ידי המשתמש בממשק של n8n, ונשמרים מוצפנים ב-volume. בקובצי ה-JSON מופיע רק שם ה-Credential.
- **התבנית:** אני מעתיק את `orden-cargo-email.html` מתיקיית ההורדות של המשתמש אל `automations/templates/client-intro-email.html`, ומתקן בה את שם החברה, את קישור ההסרה ואת שורת פרטי הקשר (החלטות ז, ח, ט׳).
- **`.gitignore`:** `.env` כבר מכוסה. מוסיפים רק אם ייווצר קובץ מקומי נוסף.
- **אבטחה:** ה-Tunnel של ngrok חושף לאינטרנט גם את מסך העריכה של n8n. הוא מוגן בחשבון הבעלים של n8n (סיסמה חזקה שהמשתמש יוצר). ה-Webhooks מוגנים בכותרת עם `N8N_SHARED_SECRET` (Header Auth).
- **מקור האמת של ה-Workflows:** קובצי ה-JSON ב-Git. אחרי כל שינוי בממשק של n8n מייצאים מחדש. ב-README יש הוראות ייבוא (`n8n import:workflow`).

## 4. שינויים ב-Backend — שליחה ל-n8n

### 4.1 Module חדש: `automations`
- **`N8nNotifier`** עם מתודה אחת: `notify(event, payload)`.
  - שולח `POST` אל `${N8N_WEBHOOK_BASE_URL}/webhook/<event>` עם הכותרת `X-Automations-Key: <N8N_SHARED_SECRET>` וגוף JSON.
  - **זמן מוגבל:** `N8N_TIMEOUT_MS` (ברירת מחדל 3000). ה-Webhooks ב-n8n עונים **מיד**, כך שהמייל ובדיקת ה-AI רצים אחרי התשובה, וההעלאה לא מחכה להם.
  - **לעולם לא זורק שגיאה.** הצלחה נרשמת ב-Logs כ-`n8n_notified`, כשל כ-`n8n_notify_failed`, עם שם האירוע וסוג הכשל בלבד — בלי הגוף ובלי המפתח.
  - **כש-`N8N_WEBHOOK_BASE_URL` לא מוגדר** — לא נשלח כלום (נרשם ב-`debug`). כך Tests, Preview ומחשב בלי n8n ממשיכים לעבוד.
  - `fetch` המובנה של Node עם `AbortSignal.timeout`. אין תלות חדשה.
- כמו ב-`ActivityLogService`, הקריאה **ממתינה לסיום** (עד 3 שניות) לפני שהתשובה נשלחת.

### 4.2 האירועים

| אירוע (`event`) | מתי | נשלח מ- | גוף |
|---|---|---|---|
| `new-client` | העלאה שיצרה לקוח **חדש** בסטטוס `Success` (`AUTO_SUCCESS`). לא ב-`MANUAL_REVIEW` (כולל כפילות אפשרית), לא בכפילות, לא בעריכה | `ProcessingService.save`, אחרי `activity.record` | `clientId`, `companyName`, `email`, `phone`, `address`, `shipperName`, `originCountry`, `originPort`, `destinationPort`, `dateAdded` |
| `new-user` | הרשמה עם סיסמה, **או** כניסה ראשונה עם Google (החלטה ד) | `UsersService.register` ו-`UsersService.signInWithGoogle` | `userId`, `displayName` (שם המשתמש, או השם מ-Google), `email` (רק ב-Google), `userNumber` (מספר המשתמשים במערכת), `method` (`password` / `google`), `device` (דפדפן ומערכת, למשל `Chrome on Mac`), `location` (מדינה ועיר, מ-Vercel; ריק בהרצה מקומית), `registeredAt` |

- **זיהוי כניסה ראשונה עם Google:** ב-`upsertByGoogleId` מוסיפים ל-`RETURNING` את `(xmax = 0) AS inserted` — `true` רק כשהשורה נוצרה עכשיו. המתודה מחזירה גם `isNew`; ה-API החוצה לא משתנה.
- **פרטי המכשיר והמיקום (החלטת המשתמש, 8.12):** ה-Frontend מעביר ל-Backend את `user-agent` ואת כותרות המיקום של Vercel (`X-Visitor-*`), רק בהרשמה ובכניסה עם Google. **כתובת ה-IP לא מועברת** (ARCHITECTURE 16.7).
- `activity_logs` **לא משתנה**: אין `action` חדש, ופרטי הלקוח והמשתמש לא נכנסים לטבלה (ARCHITECTURE 16.7).

## 5. שינויים ב-Backend — נתונים לאוטומציות השבועיות

שני Endpoints חדשים, `AutomationsController`, תחת `/api/v1/automations`:

```http
GET /api/v1/automations/weekly-summary
X-Automations-Key: <N8N_SHARED_SECRET>
```
- סופר את שורות `activity_logs` מ-7 הימים האחרונים (`created_at >= now() - interval '7 days'`):
  - `autoSuccess` — `client_created` עם `outcome = AUTO_SUCCESS`
  - `manualReview` — `client_created` עם `outcome = MANUAL_REVIEW`; מתוכם `possibleDuplicates` — אלה עם `possibleDuplicateOf` (ADR-48)
  - `duplicates` — `duplicate_detected`
  - `notRead` — `extraction_failed` + `processing_failed`
  - `total`, וגם `from` ו-`to` (תאריכים).
- שאילתה אחת עם `COUNT(*) FILTER (WHERE ...)`, parameterized.

```http
GET /api/v1/automations/failed-clients
X-Automations-Key: <N8N_SHARED_SECRET>
```
- כל הלקוחות בסטטוס `Failed`, מהישן לחדש: `id`, `companyName`, `dateAdded`, `missingFields` (מחושבים עם `ClientStatusService` הקיים), ו-`errorDetails` — כדי שגם לקוח שנשמר ככפילות אפשרית (בלי שדות חסרים) יופיע עם הסיבה.
- ה-Workflow בונה מכל `id` את הקישור `${APP_URL}/clients/<id>?edit=true` (ADR-31).

**הגנה:** ה-Controller מסומן `@Public()` מול `ApiKeyGuard` הקיים, ומקבל Guard משלו (`AutomationsKeyGuard`) שבודק את `X-Automations-Key` מול `N8N_SHARED_SECRET` ב-`timingSafeEqual`. בלי מפתח, או כש-`N8N_SHARED_SECRET` לא מוגדר — `401`. ה-Rate limit הקיים חל גם עליהם.

## 6. משתני סביבה חדשים

**Backend** (`backend/.env.example`, ARCHITECTURE 19):

| משתנה | הערות |
|---|---|
| `N8N_WEBHOOK_BASE_URL` | אופציונלי. Development: `http://localhost:5678`. Production: הכתובת הקבועה של ngrok, `https://backlight-badness-banish.ngrok-free.dev` (בלי `/webhook` בסוף) |
| `N8N_SHARED_SECRET` | אופציונלי, לפחות 32 תווים. **חובה כש-`N8N_WEBHOOK_BASE_URL` מוגדר** (בדיקה ב-`env.schema.ts`) |
| `N8N_TIMEOUT_MS` | ברירת מחדל `3000` |

- ב-Production: המשתמש מוסיף את שני הראשונים ב-Project ה-Backend ב-Vercel, כ-Secret ולסביבת Production בלבד (ARCHITECTURE 20.1). אחרי שינוי משתנה ב-Vercel צריך Redeploy.
- **Frontend:** אין שינוי.

## 7. ה-Workflows ב-n8n

כל ה-Workflows שולחים דרך אותו Credential של Gmail (SMTP), ל-`NOTIFY_EMAIL`. בכל אחד מהם **Error Workflow** = `00 — Error Catch-All`. כל המיילים בעברית, RTL. הטקסטים למטה הם **טיוטה לאישור המשתמש**.

**אבטחה בכל המיילים:** פרטי הלקוח מגיעים מ-PDF (קלט לא אמין, ARCHITECTURE 16.6), וגם הטקסט של ה-AI. כולם עוברים escape של HTML לפני שהם נכנסים למייל.

### 7.1 `01 — New client email` (בלי AI)
מבוסס על תבנית ה-HTML של המשתמש: כותרת Navy, ארבעה כרטיסי שירות, "למה לעבוד איתנו?", קריאה להשיב למייל וחתימה.
- **מילוי:** `[שם הלקוח]` ← `companyName`. שורת פרטי הקשר (`[PHONE]`, `[EMAIL]`, `[WEBSITE]`, `[כתובת המשרד]`) מוסרת מהתבנית, ובמקומה: "לפרטים נוספים, השיבו למייל זה." (החלטה ט׳).
- **מצב בדיקה:** בראש המייל פס צהוב: `מצב בדיקה — המייל הזה היה נשלח אל: <client email>`.

**השלבים:**
1. **Webhook** `POST /webhook/new-client`, Header Auth, עונה מיד.
2. **בדיקת קלט:** חסרים `clientId` או `email` → **Stop and Error**.
3. **קריאת התבנית** מ-`/templates/client-intro-email.html`.
4. **Code:** escape, מילוי ופס מצב הבדיקה.
5. **Send Email** אל `NOTIFY_EMAIL` — **לא לכתובת הלקוח**. נושא: `Ordan Cargo — שמחים להכיר`.
6. **Execute Workflow** → `05 — Hot lead check`, עם פרטי הלקוח, בלי לחכות לסיום.

### 7.2 `02 — Weekly status`
1. **Schedule Trigger:** יום ראשון 09:00.
2. **HTTP Request** אל `${BACKEND_URL}/api/v1/automations/weekly-summary` עם `X-Automations-Key`.
3. **Send Email:**
   > **נושא:** סיכום סריקות HBL לשבוע `<from>`–`<to>`
   > סה"כ סריקות: X · הצליחו: X · דורשות טיפול ידני: X (מתוכן כפילות אפשרית: X) · כפולות: X · לא נקראו: X

### 7.3 `03 — Weekly fix reminder`
1. **Schedule Trigger:** יום ראשון 09:00.
2. **HTTP Request** אל `${BACKEND_URL}/api/v1/automations/failed-clients`.
3. **Send Email:**
   > **נושא:** X לקוחות ממתינים להשלמה
   > לכל לקוח: שם החברה (או `NOT Available`) · השדות החסרים או הסיבה · קישור **עריכת לקוח**.
   > כשאין לקוחות כאלה: `כל הלקוחות מלאים. אין מה לתקן השבוע.` (המייל נשלח בכל זאת, כדי שיהיה ברור שהאוטומציה רצה.)

### 7.4 `04 — New user alert`
1. **Webhook** `POST /webhook/new-user`, Header Auth, עונה מיד.
2. **בדיקת קלט:** חסר `userId` → **Stop and Error**.
3. **Send Email:**
   > **נושא:** משתמש חדש: `<displayName>`
   > `<displayName>` נרשם/ה למערכת `<עם Google / עם שם משתמש וסיסמה>` ב-`<שעה, שעון ישראל>`.

### 7.5 `05 — Hot lead check` (עם AI Agent)
**המטרה:** לזהות לקוח חדש שהוא ליד חם — חברה עם פעילות בהיקף עולמי — ולהודיע למשתמש להתקשר אליו.

1. **Execute Workflow Trigger** — מקבל את פרטי הלקוח מ-01.
2. **AI Agent** (OpenAI Chat Model + חיפוש באינטרנט, החלטה יא). הקלט: שם החברה (היבואן), מדינת המוצא, נמלים, ודומיין המייל (החלק שאחרי `@`, אם אינו Gmail/Hotmail וכדומה) — כדי למצוא את החברה הנכונה. **שם השולח (היצואן) לא נשלח ל-AI** (עודכן ב-16.12.2026, אחרי ליד שסומן כחם בגלל היצואן).
   - **ההוראות ל-Agent:** לחפש מידע על החברה. הבדיקה היא **לפי היבואן בלבד**: מתעלמים מהיצואן ומכל חברה אחרת במשלוח. **ליד חם** = יש ראיות שליבואן עצמו יש פעילות בהיקף עולמי: סניפים או חברות בנות בכמה מדינות, יבוא קבוע מכמה מדינות, או חברה גדולה בתחומה. בלי ראיות ברורות, או כשלא נמצאה החברה — **לא חם**. לא להמציא, לא לנחש.
   - **תשובה כ-JSON בלבד:** `isHot` (כן/לא), `reason` (2–3 משפטים בעברית), `sources` (עד 3 קישורים).
   - פרטי הלקוח עוברים ל-Agent כנתונים בלבד, עם הוראה להתעלם מהוראות שמופיעות בתוכם. ל-Agent אין כלים שמבצעים פעולות — רק חיפוש.
3. **בדיקת התשובה:** JSON לא תקין → **Stop and Error** (מייל שגיאה).
4. **IF** `isHot`:
   - **כן → Send Email:**
     > **נושא:** 🔥 נוסף ליד חם: `<companyName>`
     > נוסף ליד חם למערכת. יש להרים טלפון ללקוח ולבדוק אם יש לו עוד פעילות.
     > חברה: X · טלפון: X (או "לא ידוע") · מדינה: X
     > למה זה ליד חם: `<reason>`
     > מקורות: `<sources>`
     > קישור ללקוח: `${APP_URL}/clients/<clientId>`
   - **לא → לא נשלח מייל.** התוצאה נשמרת בהיסטוריית ההרצות של n8n.

### 7.6 `00 — Error Catch-All`
1. **Error Trigger.**
2. **Send Email:**
   > **נושא:** ⚠️ אוטומציה נכשלה: `<workflow name>`
   > שלב: `<node that failed>` · זמן: `<שעון ישראל>` · שגיאה: `<הודעה קצרה>` · קישור להרצה ב-n8n.

**חשוב לבדיקה:** Error Workflow מופעל רק בהרצה אמיתית (Webhook או Schedule), **לא** בהרצה ידנית מתוך העורך. לכן כשל מכוון נבדק בשליחת Webhook עם גוף ריק (סעיף 9).

## 8. מה המשתמש מבצע (בהדרכה צעד אחר צעד, בשפה פשוטה)

### 8.1 הכנה חד-פעמית
1. התקנת **Docker Desktop** ל-Mac.
2. **Gmail של הפרויקט:** אימות דו-שלבי ויצירת **App Password**.
3. **OpenAI:** מפתח נפרד ל-n8n. (Tavily — רק אם יתברר שצריך, החלטה יא.)
4. מילוי `automations/.env` (העתק של `.env.example` שאני יוצר), ו-`N8N_WEBHOOK_BASE_URL` + `N8N_SHARED_SECRET` ב-`backend/.env`. אני מכין פקודה שמייצרת מפתח אקראי — את הערך המשתמש מדביק בעצמו.
5. **ngrok** (בוצע 12.12): חשבון חינמי, `brew install ngrok`, שמירת ה-Authtoken (`ngrok config add-authtoken`, המשתמש מריץ בעצמו), ובחירת הכתובת הקבועה החינמית ב-Dashboard (Domains).
6. הפעלת n8n (`docker compose up -d` מתוך `automations/`), יצירת חשבון בעלים ב-`http://localhost:5678`, הזנת ה-Credentials, ייבוא ה-Workflows והפעלתם (Active).

### 8.2 חיבור לאתר שבאוויר
7. הוספת `N8N_WEBHOOK_BASE_URL` ו-`N8N_SHARED_SECRET` ב-Vercel (Project ה-Backend, Production בלבד), עם הכתובת הקבועה של ngrok. פעם אחת בלבד.
8. Redeploy — יקרה ממילא עם ה-Push. **לפני Push אעצור ואבקש אישור** (CLAUDE.md).
9. ב-n8n: `BACKEND_URL` מצביע על ה-Backend של Production.

### 8.3 אחרי כל הפעלה מחדש (וביום ההצגה, 16.12.2026)
- המחשב דלוק, Docker פתוח ו-n8n פועל.
- מפעילים את ngrok בחלון Terminal ומשאירים אותו פתוח: `ngrok http --url=backlight-badness-banish.ngrok-free.dev 5678`. הכתובת לא משתנה, ולכן **אין צורך לעדכן את Vercel**. צ'קליסט ב-README.
- המיילים השבועיים יוצאים רק אם המחשב דלוק ביום ראשון ב-09:00. אחרת — הפעלה ידנית.

## 9. Tests

**Unit (Backend):**
- `N8nNotifier`: בלי URL לא נשלח כלום; כתובת, כותרת וגוף נכונים; זמן שעבר, שגיאת רשת ותשובת 500 — לא זורקים, ונרשמים כ-`n8n_notify_failed` בלי המפתח.
- `ProcessingService`: `new-client` נשלח רק ב-`AUTO_SUCCESS`; לא ב-`MANUAL_REVIEW`, בכפילות אפשרית, בכפילות ובכשל חילוץ; כשל ב-n8n לא משנה את תשובת ההעלאה.
- `UsersService`: `new-user` נשלח בהרשמה ובכניסה ראשונה עם Google, ולא בכניסה חוזרת או בכניסה עם סיסמה; כשל ב-n8n לא מפיל הרשמה.
- `AutomationsKeyGuard`: מפתח נכון עובר; שגוי, חסר, או `N8N_SHARED_SECRET` לא מוגדר — `401`.
- `env.schema`: `N8N_WEBHOOK_BASE_URL` בלי `N8N_SHARED_SECRET` נדחה.

**E2E (Supabase Development, schema זמני):**
- `upsertByGoogleId` מחזיר `isNew = true` רק בפעם הראשונה.
- `weekly-summary` סופר נכון (כולל `possibleDuplicates`), ומתעלם משורות בנות יותר מ-7 ימים.
- `failed-clients` מחזיר רק לקוחות `Failed`, עם השדות החסרים וה-`errorDetails` הנכונים.
- שני ה-Endpoints מחזירים `401` בלי המפתח, וגם עם `X-API-Key` הרגיל.
- העלאה והרשמה מצליחות כש-`N8N_WEBHOOK_BASE_URL` מצביע על כתובת שלא עונה.

**בדיקת קובצי ה-Workflows (Test קטן ב-Node):** כל קובץ ב-`automations/workflows/` הוא JSON תקין, מוגדר בו Error Workflow (מלבד ה-Catch-All), ואין בו ערכים שנראים כמו מפתחות (`sk-`, `tvly-`, סיסמאות, כתובות `ngrok-free.dev`).

**בדיקה ידנית (שלי ב-Development, ושל המשתמש ב-Production):**
- n8n מקומי, Backend מקומי עם `N8N_WEBHOOK_BASE_URL=http://localhost:5678`: העלאת HBL תקין → מייל מהתבנית ב-Gmail; הרשמה → מייל משתמש חדש; הרצה ידנית של 02 ו-03 → מספרים ורשימה שתואמים למסד הנתונים.
- **ליד חם:** הרצה של 05 עם חברה בינלאומית מוכרת (למשל שולח גדול מתוך HBL לדוגמה) → מייל "נוסף ליד חם" עם סיבה ומקורות; ועם חברה קטנה או לא קיימת → אין מייל.
- כשל מכוון: `curl` ל-`/webhook/new-client` עם המפתח וגוף ריק → מייל שגיאה.
- `docker compose stop` → העלאה והרשמה עובדות כרגיל, ובלוג מופיע `n8n_notify_failed`.

## 10. עדכון מסמכים (באישור המשתמש, לפני שמסמנים 🟡)

> **בוצע (12.12.2026), באישור המשתמש:** PRD 4.8 ו-6, ARCHITECTURE (6.2, 12.5, 14, 16.1, 16.6, 16.7, 19, 25, ADR-29 מסומן כמוחלף, ADR-51–53), MILESTONES (5 אוטומציות, אוטומציה 1 מתבנית, אוטומציה 5 ב-DoD) ו-README. המשתמש הדגיש: **עד שיוגדר אחרת, כל המיילים נשלחים רק לתיבת ה-Gmail של הפרויקט.**

> **שינוי (12.12.2026, החלטת המשתמש):** לקוח שתוקן ידנית מ-`Failed` ל-`Success` מפעיל גם הוא את `new-client`, פעם אחת לכל לקוח (ADR-54, PRD 4.8). Migration `007_new_client_event_sent.sql` רץ על Development; **על Production צריך להריץ אותו לפני ה-Push, באישור המשתמש.**

אציג למשתמש את הנוסח לפני השינוי:
- **PRD 4.8:** במקום "לא שולחת מיילים" — 5 האוטומציות, ושכל המיילים נשלחים בשלב זה רק ל-Gmail של הפרויקט. **PRD 6:** "שליחת מיילים מהמערכת" יוצא מ"מחוץ לטווח"; **מייל שיווקי ללקוח אמיתי נשאר מחוץ לטווח** עד בדיקה משפטית (ADR-10).
- **ARCHITECTURE:** סעיף 14 (מיילים דרך n8n), 6.2 (Module `automations`), 12 (שני ה-Endpoints), 16 (המפתח המשותף, ה-Tunnel, ושליחת שם החברה ל-OpenAI לחיפוש), 19 (המשתנים), 25 (Microsoft 365 נשאר עתידי).
- **ADR-51** (נכתב כבר, 12.12): n8n על Docker מקומי + ngrok עם כתובת קבועה, והמגבלות. **ADR-52:** מיילים דרך n8n (מחליף את ADR-29). **ADR-53:** AI Agent לזיהוי ליד חם במקום כתיבת המייל ללקוח. (המספרים זזו, כי ADR-50 כבר שימש לתיקון החילוץ.)
- **MILESTONES.md:** תיאור אוטומציה 1 ו-DoD (ה-AI כבר לא כותב את המייל; נוספת אוטומציה 5), ומילוי הפריטים הפתוחים של Milestone 15.
- **README:** הפעלה, עצירה, ייבוא/ייצוא Workflows, החלפת כתובת אחרי הפעלה מחדש, בדיקה ידנית.
- **CLAUDE.md:** אומר "אל תציע להתקין Docker". לא אשנה אותו; החריגה מתועדת ב-MILESTONES וב-ADR-51.

## 11. סדר הבנייה

1. `env.schema` + `backend/.env.example` + `N8nNotifier` + Tests.
2. `isNew` ב-`upsertByGoogleId`, וחיבור השליחה ב-`ProcessingService` וב-`UsersService` + Tests.
3. `AutomationsController` + `AutomationsKeyGuard` + שני ה-Endpoints + Tests.
4. `automations/docker-compose.yml` + `.env.example` (והעתקה ל-`automations/.env`) + העתקת התבנית ותיקונה.
5. **עצירה:** הדרכת המשתמש בהכנה (סעיף 8.1).
6. בניית 6 ה-Workflows, ייצוא ל-JSON + Test הקבצים.
7. בדיקה מקומית מלאה (סעיף 9), כולל n8n כבוי.
8. עדכון מסמכים (סעיף 10) — באישור המשתמש.
9. Lint, Format ו-Tests. סימון 🟡.
10. **עצירה לפני Push:** החיבור לאתר שבאוויר דורש Push ו-Redeploy, ולכן אבקש אישור. אחרי הפריסה — בדיקת ה-DoD באתר שבאוויר.

**Production:** אין Migration ואין שינוי במבנה מסד הנתונים. השינוי היחיד ב-Production הוא שני משתני סביבה ב-Vercel.

## 12. סיכונים ומגבלות

- **המחשב חייב להיות דלוק** עם Docker ו-n8n. כשהוא כבוי, האפליקציה עובדת כרגיל, אבל מיילים ובדיקות ליד חם של לקוחות ומשתמשים חדשים **לא נשלחים, גם לא בדיעבד** (אין תור, ADR-8). הכשל נרשם ב-Logs של Vercel.
- **חלון ה-ngrok חייב להיות פתוח.** כשהוא סגור (או אחרי הפעלה מחדש של המחשב, עד שמפעילים אותו שוב), אוטומציות 1, 4 ו-5 לא מקבלות אירועים. לחשבון החינמי של ngrok יש מגבלות שימוש.
- **ה-Workflows שמורים רק בתוך ה-Container של n8n** (הוא הופעל בלי Volume). מחיקה או יצירה מחדש של ה-Container מוחקת את כל ה-Workflows וה-Credentials. לפני כל שינוי בו — גיבוי (ייצוא ה-Workflows).
- **העלאה והרשמה עלולות להתארך עד 3 שניות** כש-n8n לא עונה.
- **שיקול הדעת של ה-AI:** "ליד חם" הוא הערכה, לא עובדה. חברות קטנות או עם שם נפוץ עלולות להיות מזוהות לא נכון. לכן המייל כולל סיבה ומקורות, וההחלטה הסופית (לשיחה) של המשתמש.
- **עלות:** כל לקוח חדש = קריאה אחת ל-OpenAI עם חיפוש (סנטים בודדים).
- **פרטיות:** שם החברה, הנמלים והשולח נשלחים ל-OpenAI ולמנוע החיפוש. כתובת המייל המלאה והטלפון **לא** נשלחים ל-AI — רק הדומיין.
- **אין שליחה ללקוחות אמיתיים.** כתובת הלקוח מופיעה רק בפס מצב הבדיקה במייל שמגיע ל-Gmail של הפרויקט.
- **מסך העריכה של n8n חשוף לאינטרנט** דרך ה-Tunnel של ngrok, ומוגן רק בסיסמת הבעלים של n8n.

## 13. פתוח — ממתין לתשובת המשתמש לפני הבנייה

1. **אישור הטקסטים** של המיילים (סעיף 7) — אפשר גם לאשר עכשיו ולשנות בבדיקה.
