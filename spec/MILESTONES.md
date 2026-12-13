# MILESTONES — Ordan Cargo Future Clients

מסמך זה מחלק את פיתוח ה-MVP לאבני דרך (Milestones), על בסיס [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md) ו-[DESIGN.md](DESIGN.md).

---

## Development Execution Rules — הנחיות מחייבות ל-AI שמבצע את הפיתוח

1. יש לפתח את ה-Milestones **לפי הסדר** שמוגדר במסמך זה.
2. בסיום כל Milestone יש **לעצור את הפיתוח** ולהציג למשתמש:
   - את התוצר שהושלם: מה עובד, איך מריצים אותו ואיך בודקים אותו.
   - את תוצאות הבדיקה מול **כל** סעיף ב-Definition of Done. לכל סעיף יש לציין עבר או נכשל, ואיך זה נבדק.
3. **אין להתחיל** את ה-Milestone הבא ללא אישור מפורש של המשתמש.
4. פעולות שדורשות חשבון, הרשאה או תשלום אצל ספק חיצוני (Supabase, Google Cloud, OpenAI, Vercel, GitHub) מבצע **המשתמש**. ה-AI מנחה אותו צעד אחר צעד, בשפה פשוטה, וממתין לאישור שהשלב בוצע. ה-AI לא מזין credentials בעצמו.
5. Secrets לא נכנסים ל-Git. ההגדרות נשמרות בקובץ `.env` מקומי, ולצדו קובץ `.env.example` ללא ערכים.
6. כל שינוי במבנה מסד הנתונים מתבצע באמצעות **Database Migration** בקוד, ונבדק מול סביבת **Development בלבד**.
7. **סביבת Production לא בשימוש עד Milestone 6.** עד אז אין להריץ עליה Migrations ואין לגשת אליה. הבדיקה "Migrations שלא הורצו על Production" שמופיעה ב-`CLAUDE.md` לפני Push **לא חלה** על Milestones 1–5. בהם ה-Push לא ממתין ל-Production. ב-Milestone 6 ה-Migrations רצות על Production, באישור מפורש של המשתמש.
8. אין צורך להתקין Docker על מחשב המשתמש, ואין שימוש ב-Docker בפרויקט. הפריסה נעשית ישירות מ-GitHub ל-Vercel ב-Milestone 6.
9. אין להוסיף פיצ'רים, מסכים או יכולות שלא מופיעים ב-PRD. בפרט: **אין מייל שיווקי ואין Email Status**.
10. אם מתגלה סתירה בין המסמכים, יש לפעול לפי כללי הסתירות שב-`CLAUDE.md`. כשהם לא מכריעים, יש לעצור ולשאול.

---

## סקירת ה-Milestones

| # | Milestone | סוג | תלוי ב- |
|---|---|---|---|
| 1 | Project Foundation & App Shell | טכני (הקמה) | — |
| 2 | Sign in with Google & Clients List | Vertical Slice | 1 |
| 3 | Client Details, Edit & Delete | Vertical Slice | 2 |
| 4 | PDF Upload & Extraction | Vertical Slice | 3 |
| 5 | Deployment Readiness & Development Verification | טכני (הכנה ובדיקה) | 4 |
| 6 | Production Deployment | טכני (פריסה) | 5 |
| 7 | Extraction & Search Improvements | שיפורים אחרי עלייה לאוויר | 6 |
| 8 | Google Sign-In App Name | תיקון לפי משוב המרצה | 7 |
| 9 | 404 Page | תיקון לפי משוב המרצה | 7 |
| 10 | Wrong Credentials Error Handling | תיקון לפי משוב המרצה | 7 |
| 11 | Strong Password Enforcement | תיקון לפי משוב המרצה | 7 |
| 12 | Activity Log Table | שיפור: תיעוד פעולות במסד הנתונים | 7 |
| 13 | Shipper Instead of Incoterms & Shipment Type | שינוי בשדות שמחולצים מה-HBL | 12 |
| 14 | Stronger Duplicate Detection | תיקון: אותה חברה נשמרה פעמיים | 13 |
| 15 | Automations with n8n | פרויקט הסיום: 5 אוטומציות + טיפול בשגיאות | 14 |

---

## Milestone 1 — Project Foundation & App Shell ✅

### שם ומטרה
הקמת שלד הפרויקט: Frontend ו-Backend רצים מקומית ומחוברים זה לזה דרך ה-Proxy המאובטח, עם מעטפת ממשק שמבוססת על ה-Design System. זהו תנאי מקדים לכל ה-Slices הבאים.

### מה יש לממש
- **Repository** עם שתי אפליקציות: `frontend` (Next.js + React + TypeScript, App Router) ו-`backend` (NestJS + Node.js 24 LTS + TypeScript).
- **Backend:**
  - מבנה ה-Modules לפי ARCHITECTURE סעיף 6.2.
  - Config module שקורא את משתני הסביבה מ-ARCHITECTURE סעיף 19.
  - Structured JSON logging עם Request ID.
  - Global exception filter שלא חושף raw errors.
  - `GET /health`, שלא דורש מפתח API.
  - API Key Guard על `/api/v1/*`, שמחזיר 401 כשהמפתח חסר או שגוי.
  - Rate limiting.
- **Frontend:**
  - Middleware של Basic Auth עם `SITE_PASSWORD`. **הגנה זמנית:** מוחלפת בכניסה עם Google ב-Milestone 2 (ARCHITECTURE ADR-18).
  - מנגנון Proxy ב-Route Handlers ל-`BACKEND_API_URL`, שמוסיף את `X-API-Key`. ב-Milestone זה הוא נבדק מול endpoint בדיקה פנימי.
  - Design tokens מ-DESIGN סעיף 2: צבעים, הגופן Inter, Typography, Spacing, Radius ו-Shadow.
  - רכיבי בסיס: Button (Primary / Secondary / Destructive), Input, Select, Status Badge, Card, Alert, Modal.
  - **App Shell עם סרגל ניווט בצד שמאל**, לפי DESIGN סעיף 1.0: שם המערכת, **Clients** ו-**Upload PDF**.
  - Routes: `/` מפנה ל-`/clients`. בנוסף `/clients`, `/clients/[id]` ו-`/upload`, עם כותרות בלבד בשלב זה.
- **כלי פיתוח:**
  - Lint, Formatter ו-Test runner לשתי האפליקציות.
  - `.env.example` לשתי האפליקציות.
  - פקודה אחת שמריצה את שתי האפליקציות מקומית.
  - README עם הוראות הרצה.
  - עדכון "פקודות הרצה" ב-`CLAUDE.md`.

### תוצר מצופה
המשתמש מריץ את המערכת מקומית, מזין את סיסמת הגישה, רואה את המעטפת עם סרגל הניווט ומנווט בין Clients ל-Upload PDF.

### Definition of Done
- [ ] `frontend` ו-`backend` עולים מקומית בפקודה אחת, לפי ה-README, ללא שגיאות.
- [ ] פתיחת האתר מציגה חלון סיסמה של הדפדפן. סיסמה שגויה נחסמת, וסיסמה נכונה נכנסת.
- [ ] `GET /health` מחזיר 200 בלי מפתח API.
- [ ] בקשה ל-`/api/v1/*` בלי `X-API-Key` או עם מפתח שגוי מחזירה 401.
- [ ] בקשה שעוברת דרך ה-Proxy של ה-Frontend מגיעה ל-Backend בהצלחה.
- [ ] גלישה ל-`/` מפנה ל-`/clients`.
- [ ] סרגל הניווט מוצג בכל המסכים, והניווט בין Clients ל-Upload PDF עובד.
- [ ] הצבעים, הגופן והרכיבים תואמים ל-DESIGN.md.
- [ ] Lint ו-Tests רצים ועוברים בשתי האפליקציות.
- [ ] אין Secrets ב-Repository, ו-`.env.example` מתעד את כל המשתנים.

---

## Milestone 2 — Sign in with Google & Clients List ✅

### שם ומטרה
המשתמש נכנס למערכת עם חשבון Google, ונרשם אוטומטית בכניסה הראשונה. אחר כך הוא צופה ברשימת הלקוחות במסך הבית, ומחפש, מסנן, ממיין ומדפדף בה. זהו ה-Milestone הראשון שמשתמש במסד הנתונים, ולכן הוא כולל גם את הקמת סביבות ה-Database.

### מה יש לממש
- **הקמת סביבות Supabase** (ARCHITECTURE ADR-19). המשתמש מבצע את הצעדים בהדרכה צעד אחר צעד:
  1. יצירת חשבון ב-Supabase.
  2. יצירת **שני Projects נפרדים**, `ordan-dev` ו-`ordan-prod`, כל אחד עם Database password חזק משלו.
  3. העתקת ה-Connection String של **Development** (Session pooler) ומזהה ה-Project שלו לקובץ `.env` המקומי (`DATABASE_URL`, `DATABASE_DEV_PROJECT_REF`).
  4. שמירת פרטי Production בצד, לשימוש ב-Milestone 6. **אין להתחבר ל-Production בשלב זה.**
- **הקמת Google OAuth לסביבת Development.** המשתמש מבצע את הצעדים בהדרכה צעד אחר צעד:
  1. יצירת Project ב-Google Cloud.
  2. הגדרת OAuth consent screen, והעברתו למצב "In production" כדי שכל חשבון Google יוכל להיכנס.
  3. יצירת OAuth Client מסוג Web application, עם redirect ל-`http://localhost:3000/api/auth/callback/google`.
  4. העתקת ה-Client ID וה-Client Secret ל-`frontend/.env` (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`), ויצירת `AUTH_SECRET`.
- **מנגנון Database Migrations**, לפי ARCHITECTURE סעיף 11.7. ה-Migration הראשון יוצר את הטבלאות `clients` ו-`users`, את כל ה-Indexes מסעיפים 11.4, 11.5 ו-11.6, ומפעיל RLS.
- **Sign in with Google**, לפי PRD 4.1, ARCHITECTURE סעיפים 5.1, 11.6, 12.3 ו-16.1, ו-DESIGN סעיף 1.7:
  - Backend: Users Module ו-`POST /api/v1/users/google-sign-in` (upsert לפי `googleId`).
  - Frontend: Auth.js עם Google provider, מסך **Sign In**, ו-Proxy שבודק session: דפים מפנים ל-`/sign-in`, ו-`/api/*` מחזירים 401.
  - הסרת Basic Auth ו-`SITE_PASSWORD` מ-Milestone 1, ועדכון `.env.example` וה-README.
- **Client schema** לפי ARCHITECTURE סעיף 11.2.
- **Backend:** `GET /api/v1/clients` לפי ARCHITECTURE סעיפים 12.1 ו-13:
  - `search` על Company Name, Email ו-Phone. חיפוש הטלפון לפי ספרות בלבד.
  - סינון לפי `processingStatus`.
  - `sortOrder` לפי `dateAdded`.
  - Pagination של 25 רשומות, עם `hasNextPage`.
- **Frontend:** מסך **Clients** לפי DESIGN סעיף 1.1:
  - כותרת וכפתור **Upload PDF**.
  - Search, Filter ו-Refresh.
  - טבלה עם 5 עמודות ו-**View**.
  - מיון בלחיצה על Date Added.
  - Status Badges.
  - הצגת `NOT Available` לערכים חסרים.
  - תאריכים בפורמט `Jul 20, 2026`, לפי Asia/Jerusalem.
  - **Previous** ו-**Next**.
  - מצב ריק ומצב טעינה.
- **Seed script לסביבת Development בלבד.** הסקריפט יוצר רשומות בדיקה שמכסות את שני הסטטוסים ואת השדות החסרים. הוא נחסם מלרוץ כש-`DATABASE_URL` לא מצביע על ה-Project של Development (ARCHITECTURE ADR-20).

### תוצר מצופה
המשתמש נכנס עם Google ונרשם בטבלת `users`. מסך Clients עובד מקצה לקצה מול ה-Database של Development: רשומות הבדיקה מוצגות, וחיפוש, סינון, מיון ו-Pagination פועלים.

### Definition of Done
- [ ] שני Projects ב-Supabase (Development ו-Production) קיימים, והמשתמש אישר את הקמתם. ה-Backend המקומי מחובר ל-Development בלבד.
- [ ] ה-Migrations רצו בהצלחה על **Development**, וכל ה-Indexes קיימים בפועל.
- [ ] הרצה חוזרת של ה-Migrations לא משנה ולא שוברת דבר.
- [ ] Seed script רץ על Development.
- [ ] Google OAuth Development הוגדר על ידי המשתמש, והכניסה עם Google עובדת.
- [ ] כניסה ראשונה עם Google יוצרת רשומה ב-`users`, וכניסה חוזרת לא יוצרת כפילות. אין סיסמאות ב-Database.
- [ ] בלי כניסה, כל דף מפנה ל-`/sign-in`, ו-`/api/*` מחזיר 401. חלון הסיסמה של הדפדפן ו-`SITE_PASSWORD` הוסרו.
- [ ] מסך Sign In תואם ל-DESIGN.md סעיף 1.7.
- [ ] החיפוש לפי Company Name, Email ו-Phone מחזיר תוצאות נכונות. למשל, `03-555` מוצא את `+972 3 555...` כשהספרות תואמות.
- [ ] הסינון לפי Processing Status עובד.
- [ ] המיון לפי Date Added עובד בשני הכיוונים, וברירת המחדל היא החדשים ראשונים.
- [ ] יש 25 רשומות בעמוד, ו-Previous ו-Next עובדים ומושבתים בקצוות.
- [ ] Refresh טוען את הנתונים מחדש.
- [ ] ערכים חסרים מוצגים כ-`NOT Available`, וב-Database הם `null`.
- [ ] פרמטרים לא חוקיים מחזירים 400, לא 500.
- [ ] Tests ל-API של הרשימה עוברים.
- [ ] המסך תואם ל-DESIGN.md, כולל סעיף 1.6 (מה לא נבנה).

---

## Milestone 3 — Client Details, Edit & Delete ✅

### שם ומטרה
המשתמש צופה בכל פרטי הלקוח, עורך אותם, כולל פרטי המשלוח, ורואה את הסטטוס מחושב מחדש. בנוסף הוא יכול למחוק לקוח.

### מה יש לממש
- **Backend:**
  - `ClientStatusService`, לפי ARCHITECTURE סעיף 9.1, שמחשב את `processingStatus` ואת `errorDetails`.
  - `DuplicateDetectionService`, לפי ARCHITECTURE סעיפים 9.3 ו-9.4. ב-Milestone זה הוא משמש לעריכה, וב-Milestone 4 גם להעלאה.
  - `GET /api/v1/clients/:id`.
  - `PATCH /api/v1/clients/:id`, עם כל 9 השדות הניתנים לעריכה:
    - עדכון השדות המנורמלים.
    - חישוב מחדש של הסטטוס.
    - החזרת 409 על כפילות.
  - `DELETE /api/v1/clients/:id`.
  - UUID validation, ו-404 ללקוח שלא קיים.
- **Frontend:**
  - מסך **Client Details**, לפי DESIGN סעיף 1.3: Cards לפרטי הלקוח, לפרטי המשלוח ולמצב הרשומה; Date Added עם שעה; Error Details רק כשהסטטוס הוא `Failed`.
  - מצב עריכה, עם Save ו-Cancel ו-Dropdown ל-Shipment Type. בכפילות מוצגת הודעה, והטופס נשאר במצב עריכה.
  - Delete Modal, לפי DESIGN סעיף 1.4. אחרי המחיקה המשתמש חוזר ל-Clients.

### תוצר מצופה
המשתמש פותח לקוח מהרשימה, רואה את כל פרטיו, עורך ושומר אותם, ורואה את הסטטוס מתעדכן לפי הכללים. בנוסף הוא יכול למחוק לקוח אחרי אישור.

### Definition of Done
- [ ] Client Details מציג את כל השדות לפי DESIGN, ו-Error Details מוצג רק כשהסטטוס הוא `Failed`.
- [ ] Edit, Save ו-Cancel עובדים, והערכים נשמרים בדיוק כפי שהוזנו.
- [ ] השלמה של כל שדות החובה ברשומה `Failed` משנה את הסטטוס ל-`Success` ומרוקנת את Error Details. נבדק על רשומת Seed.
- [ ] מחיקה של שדה חובה ברשומה `Success` משנה את הסטטוס ל-`Failed`, ו-Error Details מפרט את השדות החסרים.
- [ ] Address ו-Phone ריקים לא משפיעים על הסטטוס.
- [ ] עריכה שיוצרת כפילות נחסמת, לפי כל אחד משלושת כללי הכפילות, ומוצגת הודעה. שום דבר לא נשמר.
- [ ] Delete דורש אישור. Cancel ו-Close לא משנים דבר, ו-Delete מוחק לצמיתות וחוזר ל-Clients.
- [ ] `:id` לא תקין מחזיר 400, ולקוח שלא קיים מחזיר 404.
- [ ] Unit tests ל-`ClientStatusService` ול-`DuplicateDetectionService`, ו-Integration tests ל-GET, PATCH ו-DELETE, עוברים.
- [ ] המסך וה-Modal תואמים ל-DESIGN.md.

---

## Milestone 4 — PDF Upload & Extraction ✅

### שם ומטרה
המשתמש מעלה PDF של HBL. המערכת מחלצת ממנו את פרטי ה-Consignee ואת פרטי המשלוח, בודקת כפילות ושומרת לקוח עם הסטטוס הנכון. כשנדרש טיפול ידני, מוצגת הודעה במסך.

### מה יש לממש
- **הקמת OpenAI לסביבת Development.** המשתמש יוצר OpenAI API key בהדרכה צעד אחר צעד, ושומר אותו ב-`backend/.env`.
- **Database Migration**, אם נדרש שינוי ב-schema או ב-Indexes. ה-Migration רץ על Development.
- **Backend:** `POST /api/v1/documents/process`, לפי ARCHITECTURE סעיפים 6.3, 7, 8, 9 ו-12.2:
  - קובץ PDF יחיד עד 4 MB, עם ולידציה של MIME ו-magic bytes. הקובץ נשאר בזיכרון בלבד.
  - חילוץ טקסט עם PDF.js.
  - חילוץ מובנה עם OpenAI Structured Outputs, עם timeout של 60 שניות, לפי ה-Prompt rules בסעיף 8.4.
  - Normalization וכלל "TO ORDER".
  - כשל חילוץ מלא: לא נוצרת רשומה.
  - Duplicate Detection באמצעות `DuplicateDetectionService` מ-Milestone 3.
  - יצירת רשומה, כשהסטטוס מחושב ב-`ClientStatusService`.
  - Log events ו-`processing_outcome`, לפי ARCHITECTURE סעיף 18. בלי תוכן המסמך ובלי Secrets.
- **Frontend:** מסך **Upload PDF**, לפי DESIGN סעיף 1.2:
  - Drag & Drop ו-**Choose PDF File**.
  - בדיקת סוג וגודל בצד הלקוח.
  - Processing indicator.
  - הודעות התוצאה לפי הטבלה ב-DESIGN.
  - **Try Again** בכשל טכני ובכשל חילוץ מלא.
  - **Edit Client** ברשומה שנשמרה עם `Failed`, שפותח את הלקוח במצב עריכה.
  - Route ההעלאה ב-Proxy מגדיר `maxDuration` של 130 שניות (ARCHITECTURE סעיף 7.5).

### תוצר מצופה
- המשתמש מעלה HBL אמיתי, והלקוח מופיע במסך Clients עם הפרטים והסטטוס הנכונים.
- מקרה חריג מציג הודעת טיפול ידני במסך.
- העלאה חוזרת של אותו קובץ לא יוצרת כפילות.

### Definition of Done
- [ ] OpenAI Development הוגדר על ידי המשתמש, והחיבור אליו עובד.
- [ ] Migrations, אם נוספו, רצו בהצלחה על **Development**.
- [ ] העלאת HBL תקין יוצרת לקוח עם כל 9 השדות שחולצו בצורה נכונה, עם `Success`, ומוצגת `Client added successfully.` נבדק על קובצי HBL לדוגמה שהמשתמש סיפק.
- [ ] שדה שלא מופיע במסמך נשמר כ-`null`. המערכת לא מנחשת ערכים.
- [ ] HBL שחסר בו שדה חובה אחד או יותר נשמר עם `Failed`, ו-Error Details מפרט את כולם. מוצגת ההודעה `Information was extracted, but some required fields are missing.`, רשימת השדות החסרים והכפתור **Edit Client**.
- [ ] Address או Phone חסרים לא מונעים `Success`.
- [ ] Consignee מסוג "TO ORDER" נשמר עם Company Name חסר.
- [ ] כפילות לפי כל אחד משלושת הכללים: אין רשומה חדשה, אין שינוי ברשומה הקיימת, ומוצגת הודעת כפילות.
- [ ] בלי Company Name ובלי Email נוצרת רשומה חדשה גם בהעלאה חוזרת.
- [ ] PDF ללא טקסט, אף שדה שלא חולץ, כשל AI או timeout מדומה: לא נוצרת רשומה, ומוצגים ההודעה `Could not extract information from the file. Please try again.` והכפתור **Try Again**.
- [ ] קובץ שאינו PDF, או קובץ גדול מ-4 MB, נחסם גם ב-Frontend וגם ב-Backend, עם ההודעה המתאימה.
- [ ] ה-PDF לא נשמר בשום מקום: לא בדיסק ולא ב-Database.
- [ ] הלוגים מכילים את אירועי העיבוד ואת ה-outcome, ללא טקסט ה-PDF וללא Secrets.
- [ ] כל תרחישי ARCHITECTURE סעיף 24 מכוסים ב-tests, עם mock ל-OpenAI, ועוברים.
- [ ] מסך Upload PDF תואם ל-DESIGN.md.

---

## Milestone 5 — Deployment Readiness & Development Verification ✅

### שם ומטרה
הכנת הקוד לפריסה, בלי לפרוס, ובדיקה שסביבת Development תקינה מקצה לקצה. ב-Milestone זה אין Push ואין גישה ל-Production.

### מה יש לממש
- **הכנת הקוד לפריסה ב-Vercel** (ARCHITECTURE סעיף 15.2 ו-ADR-24):
  - `backend/vercel.json`, עם `maxDuration` של 120 שניות ו-`includeFiles` עבור `certs/supabase-ca.crt`.
  - נעילת גרסת Node.js ל-`24.x` בשדה `engines`.
  - Pool קטן של חיבורי Database ב-Production.
  - פקודת Migration ל-Production, שמבקשת את ה-Connection String בשדה נסתר ולא שומרת אותו (ARCHITECTURE סעיף 21). הפקודה נבנית כאן, ורצה רק ב-Milestone 6.
- **README:** הוראות הפריסה, ותיעוד איך מריצים Migrations על Production.
- **בדיקת סביבת Development:** הרצת ה-Migrations, הבדיקות האוטומטיות, הבנייה והאפליקציה המקומית, מול Supabase Development בלבד.

### תוצר מצופה
המשתמש מריץ את המערכת מקומית, וכל זרימות ה-PRD עובדות מול שירותי Development. הקוד מוכן לפריסה ב-Milestone 6.

### Definition of Done
- [ ] `npm run dev` מעלה את שתי האפליקציות ללא שגיאות.
- [ ] `npm run db:migrate` על Development מסתיים בהצלחה, ולא משנה דבר כשאין Migration חדש.
- [ ] Lint, Format ו-Tests עוברים, כולל ה-Tests מול Supabase Development.
- [ ] הבנייה של `frontend` ושל `backend` עוברת.
- [ ] `GET /health` מחזיר 200, ובקשה ל-`/api/v1/*` בלי מפתח מחזירה 401.
- [ ] בלי כניסה, דף מפנה ל-`/sign-in`, ו-`/api/*` מחזיר 401.
- [ ] המשתמש נכנס עם Google, ו-Clients, Client Details, Edit, Delete ו-Upload PDF עובדים מול Development.
- [ ] פקודת ה-Migration ל-Production מסרבת לקלט לא תקין ולכתובת של Development, ולא מציגה את הערך שהודבק.
- [ ] לא בוצעו Push, פריסה או גישה ל-Production.

---

## Milestone 6 — Production Deployment ✅

### שם ומטרה
פריסת המערכת לסביבת Production מאובטחת, ועדכון סביבת Production לכל השינויים שבוצעו עד כה.

### מה יש לממש
- **הרצת Migrations על Production**, לפי הנוהל ב-ARCHITECTURE סעיף 21: **כל ה-Database Migrations** רצים על Supabase Production, **באישור מפורש של המשתמש**, לפני ה-Push של הגרסה שתלויה בהם.
- **הקמת שירותי Production.** המשתמש מבצע את הצעדים בהדרכה צעד אחר צעד:
  - **Supabase Production**, שהוקם ב-Milestone 2: בדיקה שהפרויקט פעיל ולא מושהה.
  - **OpenAI key** ל-Production.
  - **Vercel, Project ל-Backend:**
    - חיבור ה-Repository ב-GitHub, עם Root Directory `backend`.
    - Region הקרוב ביותר ל-Supabase Production.
    - הגדרת משתני הסביבה של ה-Backend (ARCHITECTURE סעיף 19) עם ערכי Production, כולל `DATABASE_URL`. הערכים הסודיים מוגדרים כ-Secret, ורק לסביבת Production של Vercel.
  - **Vercel, Project ל-Frontend:**
    - חיבור אותו Repository, עם Root Directory `frontend` ואותו Region.
    - הגדרת `BACKEND_API_URL` (הכתובת של Project ה-Backend), `BACKEND_API_KEY`, `AUTH_SECRET`, `AUTH_GOOGLE_ID` ו-`AUTH_GOOGLE_SECRET` עם ערכי Production, רק לסביבת Production של Vercel.
  - **Google OAuth Production:** OAuth Client נפרד, עם redirect לכתובת ה-Production של ה-Frontend.
  - **תוכנית Vercel ותוכנית Supabase:** בדיקה מול המשתמש אם נדרשות תוכניות בתשלום (ARCHITECTURE סעיפים 3.2 ו-15.4). התוכנית החינמית של Vercel מיועדת לשימוש לא מסחרי בלבד.
- **אבטחה לפי ARCHITECTURE סעיף 16:**
  - `AUTH_SECRET` ו-`BACKEND_API_KEY` חזקים ושונים מאלה של Development.
  - HTTPS בלבד.
  - אין Secrets בקוד או ב-Repository.
- **Smoke test ב-Production:** העלאה של HBL אמיתי ובדיקת התהליך כולו.
- **Push ל-GitHub** של הגרסה שנפרסת, באישור המשתמש.
- **README:** עדכון ההוראות, אם התגלה בפריסה משהו שונה מהכתוב.

### תוצר מצופה
המערכת זמינה ב-Production בכתובת HTTPS שמוגנת בכניסה עם Google, מחוברת לשירותי Production בלבד, וכל זרימות ה-PRD עובדות בה מקצה לקצה.

### Definition of Done
- [ ] כל ה-Migrations רצו בהצלחה על **Production**, באישור המשתמש, וה-Indexes קיימים.
- [ ] Push ל-`main` ב-GitHub מפעיל פריסה אוטומטית ב-Vercel, ושני ה-Projects נפרסים בהצלחה.
- [ ] ה-Frontend וה-Backend זמינים ב-Vercel ב-HTTPS, ו-`/health` מחזיר 200.
- [ ] ה-Backend מתחבר ל-Database עם אימות תעודה ב-Production, ו-PDF.js עובד בסביבת Vercel.
- [ ] פרטי Production נשמרים רק ב-Vercel, ולא ב-Repository או בקובץ במחשב המשתמש. Preview deployments לא מקבלים פרטי Production.
- [ ] האתר דורש כניסה עם Google, והכניסה עובדת ב-Production. ה-Backend מחזיר 401 לבקשה ישירה בלי מפתח API.
- [ ] ה-Backend ב-Production מחובר רק לשירותי Production.
- [ ] Smoke test: העלאת HBL תקין יוצרת לקוח עם `Success`.
- [ ] Smoke test: מקרה Manual Review מציג את ההודעה המתאימה במסך.
- [ ] Clients, Client Details, Edit ו-Delete עובדים ב-Production.
- [ ] Logs זמינים ב-Runtime Logs של Vercel, ללא תוכן PDF וללא Secrets.
- [ ] ה-README מעודכן עם הוראות הפריסה וה-Migration.

---

## Milestone 7 — Extraction & Search Improvements ✅

### שם ומטרה
שיפורים אחרי העלייה ל-Production, לפי משוב מהשימוש בפועל: פחות לקוחות תקינים שנשמרים עם `Failed`, הגבלת ניסיונות חוזרים במסך ההעלאה, וחיפוש בכל פרטי הלקוח.

### מה יש לממש
- **Shipment Type לא חובה** (PRD 4.4, 4.5; ARCHITECTURE 9.1, ADR-39): הסרתו מרשימת שדות החובה. השדה עדיין מחולץ, נשמר, מוצג וניתן לעריכה.
- **כלל Email ו-Phone** (PRD 4.5): לקוח עם Email ובלי Phone הוא `Success`. לקוח עם Phone ובלי Email נשאר `Failed`, כדי שאפשר יהיה להתקשר אליו. הכלל כבר מתקיים בקוד, ונוספה לו בדיקה.
- **Try Again עד 3 פעמים** (PRD 4.3; DESIGN 1.2; ADR-39): אחרי 3 לחיצות שנכשלו לאותו קובץ מוצגת ההודעה `Could not process this file after several attempts. Please handle it manually.` בלי כפתור. קובץ חדש מתחיל שוב מ-3 ניסיונות.
- **חיפוש בכל פרטי הלקוח** (PRD 4.2; DESIGN 1.1; ARCHITECTURE 12.1, ADR-40): השדה מחפש גם ב-Address, Origin Port, Origin Country, Destination Port, Incoterms ו-Shipment Type. הטקסט בשדה: `Search by company, email, phone, country, port...`.
- עדכון הבדיקות האוטומטיות.

### תוצר מצופה
HBL בלי FCL/LCL נשמר עם `Success` כשכל שאר שדות החובה קיימים; מסך ההעלאה מפסיק להציע Try Again אחרי 3 ניסיונות; חיפוש "China" ברשימת הלקוחות מוצא לקוחות שהמשלוח שלהם יצא מסין.

### Definition of Done
- [ ] העלאת HBL שחסר בו רק Shipment Type יוצרת לקוח עם `Success`, ו-Shipment Type מוצג כ-`NOT Available`.
- [ ] לקוח עם Email ובלי Phone נשמר עם `Success`. לקוח עם Phone ובלי Email נשמר עם `Failed`, ו-Error Details כולל את Email.
- [ ] עריכה שמוחקת את Shipment Type לא משנה את הסטטוס ל-`Failed`.
- [ ] אחרי כשל חילוץ, אפשר ללחוץ **Try Again** עד 3 פעמים. אחרי הכשל השלישי מוצגת הודעת "several attempts" בלי כפתור.
- [ ] בחירת קובץ חדש אחרי 3 ניסיונות מחזירה את הכפתור **Try Again** במקרה של כשל.
- [ ] חיפוש לפי מדינת מוצא, נמל מוצא או נמל יעד מוצא את הלקוחות המתאימים. החיפוש לפי שם, מייל וטלפון ממשיך לעבוד.
- [ ] Lint ו-Tests רצים ועוברים בשתי האפליקציות.
- [ ] אין שינוי במבנה מסד הנתונים, ולכן אין Migration ל-Production.

---

## Milestone 8 — Google Sign-In App Name ✅

### שם ומטרה
משוב המרצה: במסך הכניסה של Google מוצג `ordan-crm-3f91.vercel.app` כשם האפליקציה, וזה נראה חשוד. המטרה: שהמשתמש יראה שם ברור ומוכר, **Ordan Cargo**.

### מה יש לממש
- **הגדרות Google Cloud (Production).** המשתמש מבצע את הצעדים בהדרכה צעד אחר צעד:
  - ב-OAuth consent screen (Branding): שם האפליקציה `Ordan Cargo`, לוגו, ומייל תמיכה.
  - בדיקה מה Google דורש כדי שהשם יוצג במקום הכתובת (Brand verification): דף בית, דף מדיניות פרטיות, ו-Authorized domain בבעלות החברה. אם נדרש דומיין משלנו (כתובת `vercel.app` לא ניתנת לאימות) — לעצור ולהציג למשתמש את האפשרויות והעלויות לפני שממשיכים.
- **אם נדרש דף מדיניות פרטיות:** דף ציבורי פשוט, שזמין בלי כניסה. הטקסט שלו — מהמשתמש, לא מומצא.
- עדכון ה-README עם ההגדרות.

### תוצר מצופה
בכניסה עם Google, המשתמש רואה `Ordan Cargo` כשם האפליקציה.

### Definition of Done
- [ ] במסך הבחירה של Google ב-Production מוצג השם `Ordan Cargo` (או השם שהמשתמש בחר), ולא כתובת ה-`vercel.app`.
- [ ] הכניסה עם Google ממשיכה לעבוד ב-Development וב-Production.
- [ ] אם נוסף דף ציבורי: הוא נפתח בלי כניסה, ושאר הדפים עדיין דורשים כניסה.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 9 — 404 Page ✅

### שם ומטרה
משוב המרצה: אין דף "הדף לא נמצא" שמתאים לעיצוב האתר. המטרה: כתובת שלא קיימת מציגה דף 404 בעיצוב המערכת.

### מה יש לממש
- **דף 404 ב-Frontend** (`not-found`), לפי ה-Design System: כותרת, הסבר קצר, וכפתור שמחזיר ל-**Clients**.
- אותו דף מוצג גם ל-Client Details של לקוח שלא קיים או עם מזהה לא תקין.
- הטקסטים יוגדרו מול המשתמש בשלב התכנון, ויתווספו ל-DESIGN.md באישורו.
- Test לדף.

### תוצר מצופה
גלישה לכתובת לא קיימת, למשל `/abc`, מציגה דף 404 מעוצב עם דרך חזרה.

### Definition of Done
- [ ] כתובת לא קיימת מציגה את דף ה-404 של המערכת, ולא את דף ברירת המחדל של Next.js.
- [ ] הדף תואם לצבעים, לגופן ולרכיבים של DESIGN.md.
- [ ] הכפתור מחזיר ל-Clients (או ל-Sign In כשהמשתמש לא מחובר).
- [ ] לקוח שלא קיים, או מזהה לא תקין, מציג את דף ה-404.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 10 — Wrong Credentials Error Handling ✅

### שם ומטרה
משוב המרצה: כניסה עם שם משתמש או סיסמה שגויים מציגה דף שגיאה `This page couldn't load` במקום הודעה. המטרה: להציג את ההודעה שכבר מוגדרת ב-PRD 4.1 וב-DESIGN 1.7.

### מה יש לממש
- איתור הסיבה לקריסה: שחזור הבעיה מקומית וב-Production.
- תיקון זרימת הכניסה כך שבפרטים שגויים מוצג ה-Alert `Wrong username or password.` מעל השדות, השדות מסומנים באדום ושם המשתמש נשאר בשדה.
- כשל אחר (למשל השרת לא זמין) מציג `Sign in failed. Please try again.` — לא דף שגיאה.
- **Error boundary כללי** בעיצוב המערכת, כך ששגיאה לא צפויה במסך כלשהו מציגה הודעה וכפתור חזרה, ולא את דף ברירת המחדל של הדפדפן.
- Tests שמכסים כניסה שגויה.

### תוצר מצופה
כניסה עם פרטים שגויים נשארת במסך Sign In ומציגה הודעה ברורה.

### Definition of Done
- [ ] שם משתמש לא קיים, או סיסמה שגויה, מציגים `Wrong username or password.` במסך Sign In, בלי דף שגיאה. ההודעה לא מגלה אם שם המשתמש קיים.
- [ ] שם המשתמש נשאר בשדה אחרי הכישלון, ואפשר לנסות שוב מיד.
- [ ] כשל טכני בכניסה מציג `Sign in failed. Please try again.`
- [ ] שגיאה לא צפויה במסך כלשהו מציגה דף שגיאה בעיצוב המערכת.
- [ ] נבדק גם ב-Development וגם ב-Production (אחרי פריסה).
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 11 — Strong Password Enforcement ✅

### שם ומטרה
משוב המרצה: אפשר להירשם עם סיסמה חלשה כמו `12345678`. המטרה: לחייב סיסמה חזקה בהרשמה.

### מה יש לממש
- **כללי הסיסמה** ייקבעו מול המשתמש בשלב התכנון, ויתווספו ל-PRD 4.1 באישורו (ראה פריטים פתוחים).
- **בדיקה ב-Backend** (המקור הקובע), ובנוסף ב-Frontend כדי להציג את השגיאה מיד.
- מסך **Create account**: טקסט העזר מתחת לשדה הסיסמה מציג את כל הכללים, והודעת שגיאה ברורה כשהסיסמה לא עומדת בהם.
- הכללים חלים רק על חשבונות חדשים. חשבונות קיימים ממשיכים להיכנס כרגיל.
- Tests: סיסמאות חלשות נחסמות, וסיסמה חזקה מתקבלת.

### תוצר מצופה
ניסיון הרשמה עם `12345678` נחסם עם הודעה שמסבירה מה חסר.

### Definition of Done
- [ ] הרשמה עם `12345678`, או עם סיסמה שלא עומדת בכללים, נחסמת עם הודעה ברורה.
- [ ] בקשה ישירה ל-Backend עם סיסמה חלשה נחסמת גם היא (400).
- [ ] סיסמה שעומדת בכל הכללים מאפשרת הרשמה וכניסה אוטומטית ל-Clients.
- [ ] טקסט העזר במסך Create account מציג את הכללים.
- [ ] משתמשים קיימים ממשיכים להיכנס.
- [ ] אין שינוי במבנה מסד הנתונים, ולכן אין Migration ל-Production.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 12 — Activity Log Table ✅

### שם ומטרה
היום הפעולות במערכת נרשמות רק ב-Logs של Vercel, שנשמרים שעה אחת עד יום אחד (ARCHITECTURE 18). המטרה: טבלת לוגים קבועה במסד הנתונים, כך שתהיה גישה לכל פעולה שמתרחשת במערכת — מי ביצע, מה, על איזה לקוח ומתי — גם אחרי זמן רב.

### מה יש לממש
- **טבלה חדשה במסד הנתונים** (`activity_logs`) דרך Migration. כל שורה: זמן, המשתמש שביצע (`userId`, אם ידוע), סוג הפעולה, מזהה הלקוח (אם רלוונטי), תוצאה (הצליח/נכשל), ופרטים נוספים קצרים (למשל שמות השדות ששונו), ו-Request ID.
- **רישום הפעולות** ב-Backend, לפי האירועים שכבר מוגדרים ב-ARCHITECTURE 18:
  - משתמשים: הרשמה (`user_registered`), כניסה (`user_signed_in`), כניסה שנכשלה (`password_sign_in_failed`).
  - לקוחות: העלאת מסמך ותוצאת העיבוד (`processing_outcome`, `client_created`, `duplicate_detected`, `extraction_failed`), עריכה (`client_updated`), מחיקה (`client_deleted`).
  - צפייה ברשימה ובפרטי לקוח — רק אם יוחלט כך בשלב התכנון (ראה פריטים פתוחים).
- **כשל בכתיבת הלוג לא מפיל את הפעולה עצמה.** הפעולה ממשיכה, והכשל נרשם ב-Logs הרגילים.
- **פרטיות ואבטחה (ARCHITECTURE 16.7):** לא נשמרים סיסמאות, מפתחות, tokens או תוכן ה-PDF. בעריכה נשמרים שמות השדות ששונו; שמירת הערכים הישנים והחדשים — רק אם יוחלט כך בשלב התכנון.
- **גישה ללוגים:** דרך ה-Table Editor של Supabase (Development ו-Production). מסך לוגים בתוך האפליקציה לא כלול, כי הוא לא מופיע ב-PRD — אם יוחלט שצריך, יתווסף קודם ל-PRD באישור המשתמש.
- עדכון ARCHITECTURE (מבנה הטבלה, סעיף 18) כ-ADR, והוראות ב-README איך לצפות בלוגים ב-Supabase.
- Tests: כל פעולה מהרשימה יוצרת שורה מתאימה בטבלה, וכשל בכתיבת הלוג לא מפיל את הפעולה.

### תוצר מצופה
אחרי כניסה, העלאה, עריכה ומחיקה של לקוח, כל הפעולות מופיעות בטבלת `activity_logs` ב-Supabase, עם המשתמש שביצע אותן והזמן.

### Definition of Done
- [ ] הטבלה `activity_logs` נוצרת דרך Migration ב-Development.
- [ ] הרשמה, כניסה, כניסה שנכשלה, העלאה (כולל התוצאה), עריכה ומחיקה — כל אחת יוצרת שורה בטבלה, עם המשתמש, הזמן ומזהה הלקוח כשרלוונטי.
- [ ] בטבלה אין סיסמאות, מפתחות, tokens או תוכן PDF.
- [ ] כשל בכתיבה לטבלה לא מונע מהפעולה עצמה להצליח.
- [ ] אפשר לצפות בלוגים ב-Table Editor של Supabase, ויש לכך הוראות ב-README.
- [ ] ה-Migration הורצה על Production באישור מפורש של המשתמש, ונבדק שם שפעולות נרשמות.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 13 — Shipper Instead of Incoterms & Shipment Type ✅

### שם ומטרה
ברוב קובצי ה-HBL לא כתובים תנאי מכר (Incoterms), ולכן לקוחות רבים נשמרים כ-`Failed`. גם FCL/LCL לא מופיע ברוב הקבצים. המטרה, לפי החלטת המשתמש (4.12.2026): להפסיק לחלץ את שני השדות האלה, ולחלץ במקומם את **שם השולח (Shipper)** — שדה שמופיע כמעט בכל HBL.

### מה יש לממש
- **חילוץ:** ה-AI מחלץ את שם החברה מבלוק ה-Shipper, ולא מחלץ עוד Incoterms ו-Shipment Type. נמל הטעינה ממשיך להיות מחולץ כמו היום, בשדה Origin Port.
- **שדות חובה ל-`Success`:** Company Name, Email, **Shipper**, Origin Port, Origin Country, Destination Port. Incoterms יוצא מהרשימה.
- **מסכים:** השדה **Shipper** מוצג ונערך ב-Client Details (בכרטיס Shipment Details), ונכלל בחיפוש. Incoterms ו-Shipment Type (כולל ה-Dropdown) מוסרים מכל המסכים.
- **מסד הנתונים (Migrations):** עמודה חדשה לשם השולח. העמודות של Incoterms ו-Shipment Type **נמחקות לצמיתות**, יחד עם הערכים שבהן.
- **מחיקת כל הלקוחות הקיימים** (Development ו-Production), כדי להעלות אותם מחדש עם השדה החדש. טבלת `activity_logs` נשארת.
- **Production:** לפי נוהל המחיקה בשני שלבים (ARCHITECTURE 21), באישור מפורש של המשתמש בכל שלב.
- עדכון PRD (4.4, 4.5, 4.6, 5), DESIGN (1.3), ARCHITECTURE (8, 9, 11, 12, 17) ו-ADR, באישור המשתמש.
- Tests.

### תוצר מצופה
העלאת HBL שאין בו תנאי מכר יוצרת לקוח `Success`, כשכל שאר שדות החובה קיימים. שם השולח מוצג בפרטי הלקוח, ואפשר לערוך אותו ולחפש לפיו.

### Definition of Done
- [ ] שם השולח מחולץ נכון מקובצי HBL אמיתיים (נבדק על הקבצים שבתיקייה `samples/`).
- [ ] לקוח בלי תנאי מכר ובלי FCL/LCL, אבל עם כל שדות החובה, נשמר כ-`Success`. לקוח בלי Shipper נשמר כ-`Failed`, ו-Error Details מציין את זה.
- [ ] Shipper מוצג, ניתן לעריכה ונמצא בחיפוש. Incoterms ו-Shipment Type לא מופיעים באף מסך.
- [ ] ה-Migrations רצו על Development, הלקוחות נמחקו, והעמודות הישנות לא קיימות.
- [ ] ה-Migrations רצו על Production באישור מפורש של המשתמש, בשני שלבים, והאתר שבאוויר עובד עם השדה החדש.
- [ ] PRD, DESIGN ו-ARCHITECTURE עודכנו באישור המשתמש.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 14 — Stronger Duplicate Detection ✅

### שם ומטרה
ב-Production נשמרה אותה חברה פעמיים: `OPC Hadera` ו-`OPC HADERA LTD`. השמות נבדלו רק בסיומת `LTD`, ולכן בדיקת הכפילות לא זיהתה אותם. לפי החלטת המשתמש (5.12.2026): אסור שאותה חברה תיכנס פעמיים בלי בדיקה שלו.

### מה יש לממש
- **השוואת שמות חברה:** בבדיקת הכפילות מתעלמים מסיומות של סוג החברה (למשל `LTD`, `Ltd.`, `Limited`, `Co.`, `Inc`, `LLC`, `Corp`, `בע"מ`) ומסימני פיסוק. `OPC HADERA LTD` ו-`OPC Hadera` נחשבים אותו שם.
- **אותו שם ואותו מייל, או אותו שם כשלאחד מהם אין מייל:** כפילות. לא נוצרת רשומה, כמו היום.
- **אותו שם ומייל שונה:** הלקוח **נשמר כ-`Failed`**, ו-Error Details מציין שהוא כנראה כפילות ושל איזה לקוח (למשל `Possible duplicate of: OPC Hadera.`). המשתמש בודק ומחליט איזה לקוח למחוק.
- **בעריכה, לפי החלטת המשתמש (5.12.2026, ADR-49):** שמירה של לקוח כשללקוח אחר יש אותו שם חברה נחסמת, גם כשהמייל שונה, וההודעה מציינת את הלקוח האחר. כך אותה חברה לא נשמרת פעמיים כ-`Success`.
- **עדכון הרשומות הקיימות** (Development ו-Production), כדי שהשמות השמורים יושוו לפי הכלל החדש. ב-Production באישור מפורש של המשתמש.
- עדכון PRD, ARCHITECTURE ו-ADR, באישור המשתמש.
- Tests.

### תוצר מצופה
העלאה של `OPC HADERA LTD` כשכבר קיים `OPC Hadera` לא יוצרת לקוח שני בלי בדיקה: היא נחסמת ככפילות, או נשמרת כ-`Failed` לבדיקת המשתמש כשהמייל שונה.

### Definition of Done
- [ ] שמות שנבדלים רק בסיומת חברה, באותיות גדולות/קטנות או בסימני פיסוק, מזוהים כאותו שם.
- [ ] אותו שם ואותו מייל (או בלי מייל) נחסם ככפילות, בהעלאה ובעריכה.
- [ ] אותו שם ומייל שונה נשמר כ-`Failed`, עם שם הלקוח הקיים ב-Error Details, ומסך ההעלאה מציג את זה בבירור.
- [ ] בעריכה, שמירה כשללקוח אחר יש אותו שם חברה (גם עם מייל אחר) נחסמת, עם הודעה שמציינת את הלקוח האחר.
- [ ] הרשומות הקיימות עודכנו ב-Development, וב-Production באישור המשתמש.
- [ ] PRD ו-ARCHITECTURE עודכנו באישור המשתמש.
- [ ] Lint ו-Tests רצים ועוברים.

---

## Milestone 15 — Automations with n8n ✅

### שם ומטרה
דרישת המרצה לפרויקט הסיום: לפחות 3 אוטומציות ב-n8n, אחת מהן לפחות עם AI Agent, כל אחת ב-Workflow משלה, הגנה מפני שגיאות (Catch-All Workflow), ואוטומציות שנגישות מהאינטרנט ועובדות בזמן ההצגה (**16.12.2026**).
המטרה: לחבר לאפליקציה 5 אוטומציות שרצות ב-n8n על Docker מקומי, ונחשפות לאינטרנט דרך ngrok, בכתובת קבועה (ADR-51).

> **חריגה מכוונת, לפי החלטת המשתמש (4.12.2026):** כלל 8 למעלה ו-`CLAUDE.md` קובעים שאין Docker בפרויקט. ב-Milestone הזה Docker משמש **רק להרצת n8n** על מחשב המשתמש. האפליקציה עצמה ממשיכה לרוץ ב-Vercel כמו היום, בלי Docker.

### מה יש לממש
- **תשתית n8n:**
  - קובץ `docker-compose.yml` בתיקייה חדשה `automations/`, שמריץ n8n על Docker במחשב המשתמש, עם שמירת הנתונים בין הפעלות.
  - **ngrok** (Tunnel עם כתובת https קבועה, בחשבון חינמי) שחושף את n8n לאינטרנט, כדי שה-Backend ב-Vercel יוכל לפנות אליו.
  - הוראות הפעלה צעד אחר צעד ב-README. התקנת Docker, החשבונות ב-ngrok וב-Gmail — המשתמש מבצע, בהדרכה.
  - כל Workflow נשמר גם כקובץ JSON בתיקייה `automations/workflows/`, כדי שיהיה ב-GitHub ואפשר יהיה לשחזר אותו.
- **5 האוטומציות, כל אחת ב-Workflow משלה. עד שיוגדר אחרת, כל המיילים נשלחים רק ל-Gmail של הפרויקט:**
  1. **מייל ללקוח אחרי הצלחה:** כשנוצר לקוח חדש בסטטוס Success, ה-Backend שולח את פרטי הלקוח ל-n8n (Webhook). n8n בונה מייל היכרות מתבנית קבועה ושולח אותו. **המייל נשלח רק ל-Gmail של הפרויקט**, עם פס בראשו שמציין לאיזו כתובת הוא היה נשלח. (שונה ב-5.12.2026: ה-AI לא כותב את המייל, ADR-53.)
  2. **סטטוס שבועי:** פעם בשבוע n8n שולח למשתמש מייל עם מספר סריקות ה-HBL בשבוע האחרון: כמה הצליחו, כמה דורשות טיפול ידני, כמה היו כפולות וכמה לא נקראו. הנתונים מגיעים מטבלת `activity_logs` (Milestone 12).
  3. **תזכורת שבועית לתיקונים:** פעם בשבוע n8n שולח רשימה של הלקוחות שעדיין בסטטוס `Failed`. לכל לקוח מופיעים השדות החסרים וקישור לעריכה.
  4. **התראה על משתמש חדש:** כשמישהו נרשם למערכת, ה-Backend מודיע ל-n8n, ו-n8n שולח מייל מיידי למשתמש עם שם המשתמש והשעה.
  5. **בדיקת ליד חם (עם AI Agent):** אוטומציה 1 מפעילה אותה לכל לקוח חדש, בלי לחכות לה. **AI Agent** מחפש באינטרנט מידע על החברה. אם יש לה פעילות בהיקף עולמי, נשלח מייל "נוסף ליד חם, יש להרים טלפון ללקוח", עם נימוק ומקורות (ADR-53).
- **Catch-All Error Workflow:** Workflow נפרד עם Error Trigger, שמוגדר כ-Error Workflow של כל חמש האוטומציות. כשאוטומציה נכשלת, הוא שולח למשתמש מייל עם שם ה-Workflow, השלב שנכשל והשעה.
- **שינויים ב-Backend:**
  - שליחה ל-Webhook של n8n באירועים "לקוח חדש Success" ו"משתמש נרשם". השליחה מוגנת במפתח סודי משותף.
  - **כשל או חוסר זמינות של n8n (למשל המחשב כבוי) לא מפיל את ההעלאה או את ההרשמה.** יש לשליחה זמן מוגבל, והכשל נרשם בלוגים.
  - הדרך שבה n8n מקבל את נתוני האוטומציות השבועיות (2 ו-3) — קריאה ישירה ממסד הנתונים, או Endpoint מוגן ב-Backend — תיקבע בשלב התכנון.
  - משתנים חדשים ב-`.env.example` (כתובת ה-Webhook והמפתח הסודי), בלי ערכים.
- **עדכון מסמכים באישור המשתמש:** PRD 4.8 ו-6 (היום שליחת מיילים מוגדרת שם כ"מחוץ לטווח"), ARCHITECTURE (סעיף 14, ADR חדש שמחליף את ADR-29, ו-ADR על n8n, Docker ו-ngrok).
- Tests: השליחה ל-n8n קורית באירועים הנכונים, וכשל ב-n8n לא מפיל את הפעולה.

### תוצר מצופה
5 אוטומציות ו-Error Workflow רצים ב-n8n, נגישים מהאינטרנט דרך ngrok, ומחוברים לאפליקציה שבאוויר. כל המיילים מגיעים ל-Gmail של הפרויקט.

### Definition of Done
- [ ] n8n רץ על Docker במחשב המשתמש ונגיש מהאינטרנט בכתובת https קבועה דרך ngrok.
- [ ] העלאה שיוצרת לקוח Success (באתר שבאוויר) מפעילה את אוטומציה 1. מייל ההיכרות מגיע ל-Gmail של הפרויקט, ולא לכתובת הלקוח.
- [ ] אותה העלאה מפעילה גם את אוטומציה 5. לחברה עם פעילות עולמית מגיע ל-Gmail של הפרויקט מייל "נוסף ליד חם" עם נימוק ומקורות; לחברה קטנה או לא מוכרת לא נשלח מייל.
- [ ] אוטומציה 2 (סטטוס שבועי) מציגה מספרים נכונים לפי `activity_logs`. נבדק בהרצה ידנית.
- [ ] אוטומציה 3 (תזכורת לתיקונים) מציגה את כל הלקוחות בסטטוס `Failed`, עם קישורים תקינים. נבדק בהרצה ידנית.
- [ ] הרשמת משתמש חדש מפעילה את אוטומציה 4, ומייל מגיע מיד.
- [ ] כל אוטומציה נמצאת ב-Workflow משלה, וכולן מחוברות ל-Error Workflow. כשל מכוון באחת מהן שולח מייל שגיאה.
- [ ] כש-n8n כבוי, העלאה והרשמה באפליקציה ממשיכות לעבוד כרגיל.
- [ ] קובצי ה-JSON של כל ה-Workflows ו-`docker-compose.yml` נמצאים ב-`automations/`, ויש הוראות הפעלה ב-README.
- [ ] אין סיסמאות או מפתחות בקבצים שנכנסים ל-Git.
- [ ] PRD ו-ARCHITECTURE עודכנו באישור המשתמש.
- [ ] Lint ו-Tests רצים ועוברים.

---

## פריטים פתוחים (TBD) שמשפיעים על הפיתוח

| פריט | השפעה | Milestone |
|---|---|---|
| טקסט הודעת השגיאה במסך Sign In | נדרש להצגת כשל כניסה | 2 |
| כפתור Sign out | לא מוגדר ב-PRD. להחליט אם נדרש | 2 |
| קובצי HBL לדוגמה | נדרשים לבדיקת החילוץ | 4 |
| זמינות מודל ה-AI שנבחר | לבדוק בתחילת Milestone 4 | 4 |
| מדיניות שמירת הנתונים של OpenAI | לבדוק לפני שימוש עם נתונים אמיתיים | 4 |
| תוכנית Vercel לשימוש מסחרי | עלות | 6 |
| תוכנית Supabase ל-Production | עלות, גיבוי ומניעת השהיה | 6 |
| שם האפליקציה במסך Google, ואם נדרש דומיין משלנו ודף פרטיות | נדרש להצגת השם במקום הכתובת | 8 |
| טקסטי דף ה-404 | נדרשים לדף | 9 |
| שליחת מיילים דרך סוכן עם קונקטור ל-Microsoft 365 | לא חלק מה-MVP. שלב עתידי | — |
| טקסטים של המיילים, יום ושעת השליחה השבועית, ולאיזו כתובת נשלחות ההתראות | נדרשים לאוטומציות | 115 |
| ~~כתובת קבועה או זמנית ל-n8n~~ — הוחלט (12.12.2026): ngrok עם כתובת קבועה בחינם (ADR-51) | אין צורך לעדכן את ה-Backend ב-Vercel אחרי הפעלה מחדש, אבל צריך להפעיל את ngrok בכל פעם | 115 |
| המחשב צריך להיות דלוק, עם Docker ו-n8n פועלים, בזמן הבדיקה וההצגה (16.12.2026) | בלי זה האוטומציות לא נגישות | 115 |
| שליחה ללקוחות אמיתיים | מחייבת בדיקה משפטית (מייל שיווקי, ADR-10) | עתידי |
| רשימת מיילים שנשלחו ובקשות הסרה, שנשארת גם אחרי מחיקת לקוח | בלעדיה לקוח שנמחק ונוסף מחדש מקבל שוב מייל, ואין דרך לכבד בקשת הסרה (ARCHITECTURE 25) | עתידי, לפני שליחה ללקוחות אמיתיים |
| בדיקה משפטית למייל שיווקי | לא משפיעה על ה-MVP. תנאי לגרסה עתידית | — |
| מדיניות גיבוי | לא משפיעה על ה-MVP | — |
