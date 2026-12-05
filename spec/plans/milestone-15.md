# תוכנית — Milestone 15: Automations with n8n

מקורות: `MILESTONES.md` (Milestone 15 והפריטים הפתוחים), PRD 4.8 ו-6, ARCHITECTURE 6.2, 11.8, 12, 14, 16, 18, 19, 20, ADR-29 ו-ADR-45, והקוד הקיים (`backend/src/processing/processing.service.ts`, `backend/src/users/users.service.ts`, `backend/src/users/users.repository.ts`, `backend/src/activity-log/`, `backend/src/clients/client-status.service.ts`, `backend/src/common/config/env.schema.ts`, `backend/src/common/guards/`, `backend/test/`).

## 1. נקודת המוצא

- **אין היום שום שליחת מיילים** (PRD 4.8 ו-6, ARCHITECTURE 14, ADR-29). המסמכים האלה יעודכנו באישור המשתמש (סעיף 10).
- **האירועים כבר קיימים בקוד:** לקוח חדש נוצר ב-`ProcessingService.save`, והרשמה עם סיסמה ב-`UsersService.register`. כניסה עם Google עוברת ב-`UsersRepository.upsertByGoogleId`, שהיום **לא יודע להבדיל** בין כניסה ראשונה לכניסה חוזרת.
- **נתוני השבוע כבר נשמרים:** כל העלאה כותבת שורה ל-`activity_logs` עם `details.outcome` (ADR-45), ולכן אפשר לספור הצלחות, טיפול ידני, כפולות וכשלים בלי שינוי במסד הנתונים.
- **ב-Vercel הפונקציה עלולה להיעצר מיד אחרי התשובה** (כמו ב-ADR-45), ולכן השליחה ל-n8n צריכה להסתיים לפני שהתשובה נשלחת, עם זמן מוגבל.
- **אין שינוי במבנה מסד הנתונים ואין Migration.** אין שינוי ב-Frontend.
- **Docker:** חריגה מכוונת, לפי החלטת המשתמש (4.12.2026), רק להרצת n8n על המחשב של המשתמש. האפליקציה ממשיכה לרוץ ב-Vercel.

## 2. החלטות המשתמש (4.12.2026)

| # | שאלה (מהפריטים הפתוחים) | הבחירה |
|---|---|---|
| א | כתובת Cloudflare קבועה או זמנית? | **זמנית, בחינם** (Quick Tunnel, `trycloudflare.com`). בלי חשבון ובלי דומיין. אחרי כל הפעלה מחדש של n8n הכתובת משתנה, ומעדכנים אותה ב-Vercel (סעיף 8.3). |
| ב | יום ושעת המיילים השבועיים | **יום ראשון 09:00, שעון ישראל.** |
| ג | לאן נשלחות ההתראות (אוטומציות 2, 3, 4 והשגיאות) | **ל-Gmail של הפרויקט**, כמו המייל של אוטומציה 1. |
| ד | האם כניסה ראשונה עם Google נחשבת משתמש חדש? | **כן.** התראה גם בהרשמה עם שם משתמש וסיסמה וגם בכניסה הראשונה עם Google. |

### החלטות טכניות שמוצעות בתוכנית (ברירות מחדל פשוטות)

| # | נושא | ההצעה | למה |
|---|---|---|---|
| ה | איך n8n מקבל את נתוני האוטומציות השבועיות | **שני Endpoints מוגנים ב-Backend** (סעיף 5), ולא קריאה ישירה ממסד הנתונים | פרטי הגישה למסד הנתונים לא יוצאים מ-Vercel, והחישוב נבדק ב-Tests כמו שאר הקוד |
| ו | המודל של ה-AI Agent | **OpenAI** (אותו ספק של החילוץ), עם מפתח נפרד שמוגדר רק בתוך n8n | כבר יש חשבון; מפתח נפרד מאפשר לבטל אותו בלי לפגוע בחילוץ |
| ז | החיבור ל-Gmail | **SMTP עם App Password** של חשבון ה-Gmail של הפרויקט | הדרך הפשוטה ביותר, בלי הגדרת OAuth ב-Google Cloud. דורש אימות דו-שלבי בחשבון |
| ח | מפתח סודי | **מפתח אחד משותף** (`N8N_SHARED_SECRET`) לשני הכיוונים: Backend → n8n ו-n8n → Backend | פשוט לניהול; הוא נפרד מ-`BACKEND_API_KEY`, ולכן n8n לא מקבל גישה לשאר ה-API |
| ט | שפת המיילים | המייל ללקוח: **עברית, לפי תבנית ה-HTML של המשתמש** (סעיף 7.1). מיילי ההתראה הפנימיים: לפי בחירת המשתמש (סעיף 13) | הטקסטים בסעיף 7 הם טיוטה לאישור המשתמש |

## 3. התשתית — תיקייה חדשה `automations/`

```text
automations/
  docker-compose.yml        ← n8n + cloudflared
  .env.example              ← variable names only, no values
  workflows/
    01-new-client-email.json
    02-weekly-status.json
    03-weekly-fix-reminder.json
    04-new-user-alert.json
    00-error-catch-all.json
```

- **`docker-compose.yml`** — שני שירותים:
  - `n8n`: Image של n8n בגרסה קבועה (נבחרת בזמן הבנייה, לא `latest`). נתונים נשמרים ב-Docker volume בשם `n8n_data`, כך שהם נשארים בין הפעלות ולא נכנסים לתיקיית הפרויקט. פורט `5678` פתוח **רק למחשב המקומי** (`127.0.0.1`). `GENERIC_TIMEZONE` ו-`TZ` = `Asia/Jerusalem`, כדי שה"ראשון 09:00" יהיה לפי שעון ישראל. `restart: unless-stopped`.
  - `cloudflared`: Image של Cloudflare בגרסה קבועה, שמריץ Quick Tunnel אל `http://n8n:5678`. הכתובת הזמנית מופיעה בלוג שלו (`docker compose logs cloudflared`).
- **`automations/.env.example`** (את הערכים המשתמש ממלא ב-`automations/.env`):
  - `N8N_ENCRYPTION_KEY` — מצפין את פרטי הגישה ש-n8n שומר (Gmail, OpenAI).
  - `N8N_SHARED_SECRET` — אותו ערך כמו ב-Backend.
  - `NOTIFY_EMAIL` — כתובת ה-Gmail של הפרויקט (לאן נשלחים כל המיילים).
  - `BACKEND_URL` — כתובת ה-Backend שה-Workflows השבועיים פונים אליו (Production, או `http://host.docker.internal:4000` לבדיקה מקומית).
  - `APP_URL` — כתובת האתר, לבניית קישורי העריכה (`https://ordan-future-clients.vercel.app`).
- n8n קורא את המשתנים האלה ב-`$env` (מוגדר `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`). כך אין כתובות או מפתחות בתוך קובצי ה-JSON.
- **פרטי הגישה ל-Gmail ול-OpenAI** מוזנים על ידי המשתמש בממשק של n8n (Credentials), ונשמרים מוצפנים ב-volume. בקובצי ה-JSON מופיע רק השם של ה-Credential, בלי ערכים.
- **`.gitignore`:** `.env` כבר מכוסה. מוסיפים רק אם בזמן הבנייה ייווצר קובץ מקומי נוסף.
- **אבטחה:** ה-Quick Tunnel חושף לאינטרנט גם את מסך העריכה של n8n. הוא מוגן בחשבון הבעלים של n8n (סיסמה חזקה שהמשתמש יוצר בהפעלה הראשונה). ה-Webhooks מוגנים בכותרת עם `N8N_SHARED_SECRET` (Header Auth של n8n).
- **מקור האמת של ה-Workflows:** קובצי ה-JSON ב-Git. אחרי כל שינוי בממשק של n8n, מייצאים מחדש לקובץ. ההוראות ב-README כוללות ייבוא (`n8n import:workflow`) לשחזור במחשב חדש.

## 4. שינויים ב-Backend — שליחה ל-n8n

### 4.1 Module חדש: `automations`
- **`N8nNotifier`** עם מתודה אחת: `notify(event, payload)`.
  - שולח `POST` אל `${N8N_WEBHOOK_BASE_URL}/webhook/<event>` עם הכותרת `X-Automations-Key: <N8N_SHARED_SECRET>` וגוף JSON.
  - **זמן מוגבל:** `N8N_TIMEOUT_MS` (ברירת מחדל 3000). ה-Webhooks ב-n8n מוגדרים לענות **מיד** ("Respond immediately"), כך שה-AI Agent רץ אחרי התשובה, וההעלאה לא מחכה לו.
  - **לעולם לא זורק שגיאה.** הצלחה נרשמת ב-Logs כ-`n8n_notified`, כשל (זמן, תקלת רשת, תשובה שאינה 2xx) כ-`n8n_notify_failed`, עם שם האירוע וסוג הכשל בלבד — בלי הגוף ובלי המפתח.
  - **כשה-`N8N_WEBHOOK_BASE_URL` לא מוגדר** — לא נשלח כלום (נרשם ב-`debug`). כך Tests, סביבת Preview ומחשב בלי n8n ממשיכים לעבוד.
  - משתמש ב-`fetch` המובנה של Node עם `AbortSignal.timeout`. אין תלות חדשה.
- כמו ב-`ActivityLogService`, הקריאה **ממתינה לסיום** (עד 3 שניות) לפני שהתשובה נשלחת, כדי שלא תלך לאיבוד כש-Vercel עוצר את הפונקציה.

### 4.2 האירועים

| אירוע (`event`) | מתי | נשלח מ- | גוף |
|---|---|---|---|
| `new-client` | העלאה שיצרה לקוח **חדש** בסטטוס `Success` (`AUTO_SUCCESS`). לא ב-`MANUAL_REVIEW`, לא בכפילות, לא בעריכה | `ProcessingService.save`, אחרי `activity.record` | `clientId`, `companyName`, `email`, `address`, `shipperName`, `originCountry`, `originPort`, `destinationPort`, `dateAdded` |
| `new-user` | הרשמה עם סיסמה, **או** כניסה ראשונה עם Google (החלטה ד) | `UsersService.register` ו-`UsersService.signInWithGoogle` | `userId`, `displayName` (שם המשתמש, או השם מ-Google), `method` (`password` / `google`), `registeredAt` |

- **זיהוי כניסה ראשונה עם Google:** ב-`upsertByGoogleId` מוסיפים ל-`RETURNING` את `(xmax = 0) AS inserted` — ב-PostgreSQL זה `true` רק כשהשורה נוצרה עכשיו. המתודה מחזירה גם `isNew`, וה-API החוצה לא משתנה.
- `activity_logs` **לא משתנה**: אין `action` חדש, ופרטי הלקוח והמשתמש לא נכנסים לטבלה (ARCHITECTURE 16.7).

## 5. שינויים ב-Backend — נתונים לאוטומציות השבועיות

שני Endpoints חדשים, `AutomationsController`, תחת `/api/v1/automations`:

```http
GET /api/v1/automations/weekly-summary
X-Automations-Key: <N8N_SHARED_SECRET>
```
- סופר את שורות `activity_logs` מ-7 הימים האחרונים (`created_at >= now() - interval '7 days'`):
  - `autoSuccess` — `client_created` עם `outcome = AUTO_SUCCESS`
  - `manualReview` — `client_created` עם `outcome = MANUAL_REVIEW`
  - `duplicates` — `duplicate_detected`
  - `notRead` — `extraction_failed` + `processing_failed`
  - `total` — סך כל ההעלאות, וגם `from` ו-`to` (תאריכים).
- שאילתה אחת עם `COUNT(*) FILTER (WHERE ...)`, parameterized.

```http
GET /api/v1/automations/failed-clients
X-Automations-Key: <N8N_SHARED_SECRET>
```
- כל הלקוחות בסטטוס `Failed`, מהישן לחדש: `id`, `companyName`, `dateAdded`, `missingFields` (שמות השדות החסרים, מחושבים עם `ClientStatusService` הקיים, כדי שיתאימו בדיוק למה שהמערכת דורשת).
- ה-Workflow בונה מכל `id` את הקישור `${APP_URL}/clients/<id>?edit=true` (ADR-31).

**הגנה:** ה-Controller מסומן `@Public()` מול `ApiKeyGuard` הקיים, ומקבל Guard משלו (`AutomationsKeyGuard`) שבודק את `X-Automations-Key` מול `N8N_SHARED_SECRET` בהשוואה `timingSafeEqual`. בלי מפתח, או כש-`N8N_SHARED_SECRET` לא מוגדר ב-Backend — `401`. כך המפתח של n8n פותח **רק** את שני ה-Endpoints האלה. ה-Rate limit הקיים חל גם עליהם.

## 6. משתני סביבה חדשים

**Backend** (`backend/.env.example`, ARCHITECTURE 19):

| משתנה | הערות |
|---|---|
| `N8N_WEBHOOK_BASE_URL` | אופציונלי. Development: `http://localhost:5678`. Production: הכתובת הזמנית של Cloudflare |
| `N8N_SHARED_SECRET` | אופציונלי, לפחות 32 תווים. **חובה כש-`N8N_WEBHOOK_BASE_URL` מוגדר** (בדיקה ב-`env.schema.ts`) |
| `N8N_TIMEOUT_MS` | ברירת מחדל `3000` |

- ב-Production: המשתמש מוסיף את שני הראשונים במשתני הסביבה של Project ה-Backend ב-Vercel, כ-Secret ולסביבת Production בלבד (ARCHITECTURE 20.1). אחרי שינוי משתנה ב-Vercel צריך Redeploy כדי שייכנס לתוקף.
- **Frontend:** אין שינוי.

## 7. ה-Workflows ב-n8n

כל ה-Workflows שולחים דרך אותו Credential של Gmail (SMTP), ל-`NOTIFY_EMAIL`. בכל אחד מהם ההגדרה **Error Workflow** = `00 — Error Catch-All`.

### 7.1 `01 — New client email (AI Agent)`

**המייל מבוסס על תבנית ה-HTML שהמשתמש סיפק** (`orden-cargo-email.html`): עברית, RTL, כותרת Navy, ארבעה כרטיסי שירות, "למה לעבוד איתנו?", קריאה להשיב למייל וחתימה.

- **התבנית נשמרת בפרויקט** בקובץ `automations/templates/client-intro-email.html`, ומחוברת ל-n8n כתיקייה לקריאה בלבד (`./templates:/templates:ro` ב-`docker-compose.yml`, עם `N8N_RESTRICT_FILE_ACCESS_TO=/templates`). כך משנים את העיצוב במקום אחד, והוא נשמר ב-Git.
- **מה ה-AI Agent כותב:** רק שני דברים, והשאר נשאר בדיוק כמו בתבנית:
  1. **שורת נושא** אישית (עד ~60 תווים).
  2. **פסקה אישית אחת** (2–3 משפטים, בעברית), שמחליפה את הפסקה "אצלנו תקבלו מענה מהיר..." בחלק הפתיחה. היא מתייחסת למשלוח של הלקוח: מדינת המוצא, נמל המוצא, נמל היעד והשולח (Shipper) — רק לפי מה שנשלח (Incoterms ו-FCL/LCL הוסרו ב-Milestone 13).
  - הוראות ל-Agent: עברית, טון חם ומקצועי, בלי מחירים, בלי הבטחות, בלי להמציא פרטים, ותשובה כ-JSON עם `subject` ו-`paragraph`.
- **מילוי מקומות ריקים בתבנית:**
  - `[שם הלקוח]` ← שם החברה (`companyName`).
  - `[PHONE]`, `[EMAIL]`, `[WEBSITE]`, `[כתובת המשרד]` ← פרטי הקשר של החברה (סעיף 13).
  - `[UNSUBSCRIBE_LINK]` ← לפי החלטת המשתמש (סעיף 13).
- **אבטחה:** הטקסט של ה-AI ופרטי הלקוח (שמגיעים מ-PDF, כלומר מקלט לא אמין — ARCHITECTURE 16.6) עוברים escape של HTML לפני שהם נכנסים לתבנית, כדי שלא יוכלו להכניס קוד או קישורים למייל.
- **מצב בדיקה:** בראש המייל, מעל הכותרת, פס צהוב בולט:
  `מצב בדיקה — המייל הזה היה נשלח אל: <client email>`

**השלבים ב-Workflow:**
1. **Webhook** `POST /webhook/new-client`, Header Auth עם `N8N_SHARED_SECRET`, עונה מיד.
2. **בדיקת קלט:** חסרים `clientId` או `email` → **Stop and Error** (מפעיל את ה-Error Workflow).
3. **AI Agent** (OpenAI Chat Model) → `subject` ו-`paragraph`.
4. **קריאת התבנית** מ-`/templates/client-intro-email.html`.
5. **Code:** escape, מילוי המקומות הריקים והוספת פס מצב הבדיקה.
6. **Send Email** (HTML) אל `NOTIFY_EMAIL` — **לא לכתובת הלקוח**.

### 7.2 `02 — Weekly status`
1. **Schedule Trigger:** יום ראשון 09:00.
2. **HTTP Request** אל `${BACKEND_URL}/api/v1/automations/weekly-summary` עם `X-Automations-Key`.
3. **Send Email** — טיוטה:
   > **Subject:** Weekly HBL scan summary — `<from>`–`<to>`
   > Total scans: X · Successful: X · Need manual handling: X · Duplicates: X · Could not be read: X

### 7.3 `03 — Weekly fix reminder`
1. **Schedule Trigger:** יום ראשון 09:00.
2. **HTTP Request** אל `${BACKEND_URL}/api/v1/automations/failed-clients`.
3. **Send Email** — טיוטה:
   > **Subject:** X clients need your attention
   > רשימה: שם החברה (או `NOT Available`) · השדות החסרים · קישור **Edit Client**.
   > כשאין לקוחות כאלה: `All clients are complete. Nothing to fix this week.` (המייל נשלח בכל זאת, כדי שיהיה ברור שהאוטומציה רצה.)

### 7.4 `04 — New user alert`
1. **Webhook** `POST /webhook/new-user`, Header Auth, עונה מיד.
2. **בדיקת קלט:** חסר `userId` → **Stop and Error**.
3. **Send Email** — טיוטה:
   > **Subject:** New user: `<displayName>`
   > `<displayName>` signed up with `<Google / username and password>` at `<time, Israel time>`.

### 7.5 `00 — Error Catch-All`
1. **Error Trigger.**
2. **Send Email** — טיוטה:
   > **Subject:** ⚠️ Automation failed: `<workflow name>`
   > Step: `<node that failed>` · Time: `<time, Israel time>` · Error: `<short message>` · Link to the execution in n8n.

**חשוב לבדיקה:** ב-n8n, Error Workflow מופעל רק בהרצה אמיתית (Webhook או Schedule), **לא** בהרצה ידנית מתוך העורך. לכן הבדיקה של כשל מכוון נעשית בשליחת Webhook עם גוף ריק (סעיף 9).

## 8. מה המשתמש מבצע (בהדרכה צעד אחר צעד, בשפה פשוטה)

### 8.1 הכנה חד-פעמית
1. התקנת **Docker Desktop** ל-Mac.
2. **Gmail של הפרויקט:** הפעלת אימות דו-שלבי ויצירת **App Password**.
3. **OpenAI:** יצירת מפתח נפרד ל-n8n.
4. מילוי `automations/.env` (העתק של `.env.example` שאני יוצר) ו-`N8N_WEBHOOK_BASE_URL` + `N8N_SHARED_SECRET` ב-`backend/.env`. אני מכין פקודה שמייצרת מפתח אקראי — את הערך המשתמש מדביק בעצמו.
5. הפעלת n8n (`docker compose up -d` מתוך `automations/`), יצירת חשבון בעלים ב-`http://localhost:5678`, הזנת ה-Credentials של Gmail, OpenAI וה-Header Auth, וייבוא ה-Workflows והפעלתם (Active).

### 8.2 חיבור לאתר שבאוויר
6. העתקת הכתובת הזמנית מהלוג של `cloudflared`, והוספת `N8N_WEBHOOK_BASE_URL` ו-`N8N_SHARED_SECRET` ב-Vercel (Project ה-Backend, Production בלבד).
7. Redeploy — יקרה ממילא עם ה-Push של הקוד. **לפני Push אעצור ואבקש אישור** (CLAUDE.md).
8. ב-n8n: `BACKEND_URL` מצביע על ה-Backend של Production, כדי שהמיילים השבועיים יציגו את הנתונים האמיתיים.

### 8.3 אחרי כל הפעלה מחדש (וביום ההצגה, 16.12.2026)
- המחשב דלוק, Docker פתוח, `docker compose up -d`.
- הכתובת הזמנית השתנתה → מעדכנים את `N8N_WEBHOOK_BASE_URL` ב-Vercel ולוחצים Redeploy (בערך 2 דקות). ב-README יהיה צ'קליסט קצר לזה.
- המיילים השבועיים יוצאים רק אם המחשב דלוק ביום ראשון ב-09:00. אם לא — אפשר להפעיל ידנית (וזה גם מה שנבדק ב-DoD).

## 9. Tests

**Unit (Backend):**
- `N8nNotifier`: בלי URL לא נשלח כלום; שולח לכתובת הנכונה עם הכותרת והגוף; זמן שעבר, שגיאת רשת ותשובת 500 — לא זורקים, ונרשמים כ-`n8n_notify_failed` בלי המפתח.
- `ProcessingService`: `new-client` נשלח רק ב-`AUTO_SUCCESS`; לא ב-`MANUAL_REVIEW`, בכפילות ובכשל חילוץ; כשל ב-n8n לא משנה את תשובת ההעלאה.
- `UsersService`: `new-user` נשלח בהרשמה ובכניסה ראשונה עם Google, ולא בכניסה חוזרת או בכניסה עם סיסמה; כשל ב-n8n לא מפיל הרשמה.
- `AutomationsKeyGuard`: מפתח נכון עובר; מפתח שגוי, חסר, או `N8N_SHARED_SECRET` לא מוגדר — `401`.
- `env.schema`: `N8N_WEBHOOK_BASE_URL` בלי `N8N_SHARED_SECRET` נדחה.

**E2E (Supabase Development, schema זמני, כמו היום):**
- `upsertByGoogleId` מחזיר `isNew = true` רק בפעם הראשונה.
- `weekly-summary` סופר נכון שורות `activity_logs` שנוצרו ב-Test, ומתעלם משורות בנות יותר מ-7 ימים.
- `failed-clients` מחזיר רק לקוחות `Failed`, עם השדות החסרים הנכונים.
- שני ה-Endpoints מחזירים `401` בלי המפתח, וגם עם `X-API-Key` הרגיל.
- העלאה והרשמה מצליחות כש-`N8N_WEBHOOK_BASE_URL` מצביע על כתובת שלא עונה.

**בדיקת קובצי ה-Workflows (Test קטן ב-Node):** כל קובץ ב-`automations/workflows/` הוא JSON תקין, מוגדר בו Error Workflow (מלבד ה-Catch-All עצמו), ואין בו ערכים שנראים כמו מפתחות (`sk-`, סיסמאות, כתובות `trycloudflare.com`).

**בדיקה ידנית (שלי ב-Development, ושל המשתמש ב-Production):**
- n8n על Docker מקומי, Backend מקומי עם `N8N_WEBHOOK_BASE_URL=http://localhost:5678`: העלאת HBL תקין → מייל AI ב-Gmail; הרשמה → מייל משתמש חדש; הרצה ידנית של 02 ו-03 → מספרים ורשימה שתואמים למסד הנתונים.
- כשל מכוון: `curl` ל-`/webhook/new-client` עם המפתח וגוף ריק → מייל שגיאה.
- `docker compose stop` → העלאה והרשמה עובדות כרגיל, ובלוג מופיע `n8n_notify_failed`.

## 10. עדכון מסמכים (באישור המשתמש, לפני שמסמנים 🟡)

אציג למשתמש את הנוסח לפני השינוי:
- **PRD 4.8:** במקום "לא שולחת מיילים" — 4 האוטומציות, ושכל המיילים נשלחים בשלב זה רק ל-Gmail של הפרויקט. **PRD 6:** "שליחת מיילים מהמערכת" יוצא מרשימת "מחוץ לטווח"; **מייל שיווקי ללקוח אמיתי נשאר מחוץ לטווח** עד בדיקה משפטית (ADR-10).
- **ARCHITECTURE:** סעיף 14 (שליחת מיילים דרך n8n), 6.2 (Module `automations`), 12 (שני ה-Endpoints החדשים), 16 (המפתח המשותף וה-Tunnel), 19 (המשתנים החדשים), 25 (Microsoft 365 נשאר אפשרות עתידית).
- **ADR-46:** מיילים דרך n8n (מחליף את ADR-29). **ADR-47:** n8n על Docker מקומי + Cloudflare Quick Tunnel, והמגבלות (מחשב דלוק, כתובת משתנה, Redeploy).
- **MILESTONES.md:** מילוי שלושת הפריטים הפתוחים של Milestone 15 לפי סעיף 2.
- **README:** הפעלה, עצירה, ייבוא/ייצוא Workflows, החלפת כתובת אחרי הפעלה מחדש, בדיקה ידנית.
- **CLAUDE.md:** אומר "אל תציע להתקין Docker". לא אשנה אותו; החריגה מתועדת ב-MILESTONES וב-ADR-47. אם המשתמש ירצה — יעדכן בעצמו או יבקש.

## 11. סדר הבנייה

1. `env.schema` + `backend/.env.example` + `N8nNotifier` + Tests.
2. `isNew` ב-`upsertByGoogleId`, וחיבור השליחה ב-`ProcessingService` וב-`UsersService` + Tests.
3. `AutomationsController` + `AutomationsKeyGuard` + שני ה-Endpoints + Tests.
4. `automations/docker-compose.yml` + `.env.example` (והעתקה ל-`automations/.env`).
5. **עצירה:** הדרכת המשתמש בהכנה (סעיף 8.1).
6. בניית 5 ה-Workflows, ייצוא ל-JSON + Test הקבצים.
7. בדיקה מקומית מלאה (סעיף 9), כולל n8n כבוי.
8. עדכון מסמכים (סעיף 10) — באישור המשתמש.
9. Lint, Format ו-Tests. סימון 🟡.
10. **עצירה לפני Push:** החיבור לאתר שבאוויר (סעיף 8.2) דורש Push ו-Redeploy, ולכן אבקש אישור. אחרי הפריסה — בדיקת ה-DoD באתר שבאוויר.

**Production:** אין Migration ואין שינוי במבנה מסד הנתונים. השינוי היחיד ב-Production הוא שני משתני סביבה ב-Vercel.

## 12. סיכונים ומגבלות

- **המחשב חייב להיות דלוק** עם Docker ו-n8n, כדי שהאוטומציות יעבדו. כשהוא כבוי, האפליקציה עובדת כרגיל, אבל מיילים של לקוחות ומשתמשים חדשים **לא נשלחים ולא נשלחים בדיעבד** (אין תור, ADR-8). הכשל נרשם ב-Logs של Vercel.
- **כתובת זמנית:** אחרי כל הפעלה מחדש צריך לעדכן את Vercel. עד שמעדכנים — האוטומציות 1 ו-4 לא מקבלות אירועים.
- **העלאה והרשמה עלולות להתארך עד 3 שניות** כש-n8n לא עונה. כשהוא כבוי לגמרי, Cloudflare עונה מהר בשגיאה, וההשהיה קצרה.
- **ה-AI Agent** מקבל את פרטי הלקוח (כולל המייל) ושולח אותם ל-OpenAI. זה אותו ספק שכבר מקבל את תוכן ה-HBL.
- **אין שליחה ללקוחות אמיתיים.** הכתובת של הלקוח מופיעה רק בשורת ה-TEST בתוך המייל שמגיע ל-Gmail של הפרויקט.
- **מסך העריכה של n8n חשוף לאינטרנט** דרך ה-Tunnel, ומוגן רק בסיסמת הבעלים של n8n.

## 13. פתוח — ממתין לתשובת המשתמש לפני הבנייה

1. **אישור הטקסטים** של כל המיילים (סעיף 7).
2. **פרטי הקשר בתחתית המייל ללקוח:** טלפון, מייל, אתר וכתובת המשרד — או הסרת השורה.
3. **שורת "להסרה מרשימת התפוצה":** אין במערכת מנגנון הסרה (PRD 6), והמיילים מגיעים רק ל-Gmail של הפרויקט. ההמלצה: להסיר את הקישור בשלב הזה ולהשאיר את המשפט "קיבלתם מייל זה כי...".
4. **שם החברה באנגלית:** בתבנית כתוב `Orden Cargo Ltd.`, ובאפליקציה `Ordan Cargo`. איזה נכון?
5. **שפת מיילי ההתראה הפנימיים** (סטטוס שבועי, תזכורת, משתמש חדש, שגיאה): עברית או אנגלית.
6. **תפקיד ה-AI Agent (4.12.2026):** המשתמש לא רוצה שה-AI יכתוב את המייל ללקוח, ורוצה להשתמש בו למשהו אחר. האפשרויות שהוצגו: ניתוח ליד חדש (חם/פושר/קר ונקודות לשיחה), סיכום שבועי חכם, עוזר שעונה על שאלות במייל, או הסבר שגיאות בשפה פשוטה. אם ה-AI לא כותב את המייל ללקוח, המייל יוצא מהתבנית כמו שהיא, ורק שם החברה מתמלא בו. סעיף 7.1 יעודכן לפי הבחירה.
7. **השפעה של Milestone 13:** אם השדות שמחולצים מה-PDF ישתנו, התוכנית הזו תיבדק מחדש: תוכן ה-Webhook של לקוח חדש, השדות החסרים בתזכורת, והנתונים שה-AI מקבל.
