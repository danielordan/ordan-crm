# תוכנית — Milestone 13: Shipper Instead of Incoterms & Shipment Type

מקורות: `MILESTONES.md` (Milestone 13), PRD 4.4–4.6 ו-5, DESIGN 1.3, ARCHITECTURE 8.3–8.4, 9.1, 11.2, 12.1, 17, 21, ADR-30, ADR-36, ADR-39 ו-ADR-40, והקוד הקיים (רשימת הקבצים בסעיף 5).

## 1. נקודת המוצא

- **היום מחולצים 9 שדות.** שדות החובה ל-`Success`: Company Name, Email, Origin Port, Origin Country, Destination Port, **Incoterms**. Shipment Type לא חובה מאז ADR-39.
- **ברוב קובצי ה-HBL אין Incoterms**, ולכן לקוחות רבים נשמרים כ-`Failed` רק בגלל השדה הזה.
- **נמל הטעינה (Port of Loading) כבר מחולץ** בשדה Origin Port (ההוראה ל-AI: `originPort is the port of loading`). לכן הוא לא נוסף כשדה חדש.
- ה-Prompt כבר מורה ל-AI **לא** לקחת את פרטי ה-Consignee מבלוק ה-Shipper. עכשיו נוסיף שדה שנלקח **רק** מבלוק ה-Shipper.

## 2. החלטות המשתמש (4.12.2026)

| # | שאלה | הבחירה |
|---|---|---|
| א | מה עושים עם Incoterms ו-Shipment Type? | **מסירים את שניהם**, ובמקומם מחלצים **שם השולח (Shipper)** |
| ב | שדה נוסף במקום נמל הטעינה? | **לא.** נמל הטעינה נשאר ב-Origin Port כמו היום |
| ג | האם Shipper הוא שדה חובה? | **כן.** בלי Shipper הלקוח נשמר כ-`Failed` |
| ד | הערכים השמורים של Incoterms ו-Shipment Type | **נמחקים לצמיתות** (העמודות נמחקות ממסד הנתונים) |
| ה | הלקוחות הקיימים | **כולם נמחקים** (Development ו-Production), והמשתמש מעלה אותם מחדש. בלי המחיקה, העלאה מחדש הייתה נחסמת כ"כפילות" (אותו שם חברה ומייל) |

### החלטות שמוצעות בתוכנית (ברירות מחדל פשוטות)

| # | נושא | ההצעה |
|---|---|---|
| ו | השם בממשק | **Shipper** (באנגלית, כמו שאר השדות) |
| ז | המיקום במסך | **השדה הראשון בכרטיס Shipment Details**, לפני Origin Port |
| ח | השם בקוד ובמסד הנתונים | `shipperName` ב-API, `shipper_name` במסד הנתונים |
| ט | מה בדיוק נשמר | **שם החברה בלבד** מבלוק ה-Shipper, בלי כתובת, טלפון או מייל של השולח |
| י | `activity_logs` | **נשאר כמו שהוא.** שורות ישנות שמפנות ללקוחות שנמחקו נשארות (כמו אחרי מחיקה רגילה, ADR-45). המחיקה הכללית לא נרשמת בטבלה, כי היא לא נעשית דרך האפליקציה |

## 3. סדר השדות החדש

| קבוצה | שדה | חובה ל-`Success` |
|---|---|---|
| Consignee | Company Name | כן |
| Consignee | Email | כן |
| Consignee | Address | לא |
| Consignee | Phone | לא |
| פרטי משלוח | **Shipper** (שם השולח) | **כן** |
| פרטי משלוח | Origin Port (נמל מוצא / נמל טעינה) | כן |
| פרטי משלוח | Origin Country | כן |
| פרטי משלוח | Destination Port | כן |

Client Details: Company Name, Address, Phone, Email · **Shipment Details:** Shipper, Origin Port, Origin Country, Destination Port · Date Added, Processing Status.

## 4. מסד הנתונים — שני Migrations (נוהל ARCHITECTURE 21)

מחיקת עמודה היא "שינוי שובר": בזמן שה-Migration כבר רץ על Production אבל הקוד החדש עוד לא נפרס, הגרסה הישנה עדיין רצה וקוראת את העמודות האלה. לכן השינוי מתחלק לשני שלבים:

**`004_shipper_name.sql` — לפני ה-Push (תואם לגרסה הישנה):**
```sql
ALTER TABLE clients ADD COLUMN shipper_name text NULL;
```
הגרסה הישנה פשוט מתעלמת מהעמודה החדשה.

**`005_drop_incoterms_shipment_type.sql` — אחרי שהגרסה החדשה באוויר:**
```sql
DELETE FROM clients;
ALTER TABLE clients DROP COLUMN incoterms;
ALTER TABLE clients DROP COLUMN shipment_type;   -- its CHECK constraint is dropped with it
```
- המחיקה של הלקוחות נמצאת **בשלב השני**, כך שגם לקוח שהועלה בדקות שבין הפריסה ל-Migration נמחק, ואין מצב ביניים של לקוחות בלי Shipper. **את הלקוחות מעלים מחדש רק אחרי שלב 2.**
- שני ה-Migrations רצים בתוך Transaction ונרשמים ב-`schema_migrations`, כמו היום.
- **זו פעולה בלתי הפיכה.** לפני כל הרצה (Development ו-Production) אעצור ואבקש אישור מפורש.
- **Production:** כמו ב-ADR-34/37/45 — המשתמש מריץ את התוכן ב-SQL Editor של `ordan-prod` (כולל הרישום ב-`schema_migrations`), או דרך `npm run db:migrate:prod`. אני מכין את הטקסט המדויק להדבקה.

**ב-Development:** מריצים את שניהם, ואחר כך `npm run db:seed` (עם נתוני דוגמה מעודכנים).

**ה-Tests של ה-e2e** רצים ב-schema זמני, ולכן לא נוגעים בנתונים של Development.

## 5. שינויים בקוד

### Backend
| קובץ | שינוי |
|---|---|
| `extraction/extraction.schema.ts` | `shipperName: string \| null` במקום `incoterms` ו-`shipmentType` |
| `extraction/ai-extraction.service.ts` | הוראות חדשות (סעיף 6). `OPENAI_EXTRACTION_PROMPT_VERSION` עולה ל-`v5` (ברירת המחדל ב-`env.schema.ts`) |
| `extraction/extraction-normalizer.service.ts` | `cleanText(shipperName)`; הסרת הטיפול ב-Incoterms וב-FCL/LCL |
| `clients/client.types.ts` | `shipperName` ב-`ClientFields` ו-`shipper_name` ב-`ClientRow`; הסרת `ShipmentType` |
| `clients/client-status.service.ts` | רשימת החובה: `['shipperName', 'Shipper']` במקום Incoterms |
| `clients/client.mapper.ts`, `clients.repository.ts` | העמודה החדשה ב-INSERT/UPDATE/SELECT; בחיפוש (ADR-40): `shipper_name` במקום `incoterms` ו-`shipment_type` |
| `clients/dto/update-client.dto.ts` | `shipperName` (טקסט, אופציונלי, nullable); הסרת ה-enum של `shipmentType` |
| `clients/clients.service.ts` | `shipperName` ברשימת שדות הטקסט של בדיקת "אנגלית בלבד" (ADR-36) |
| `migrations/004_…`, `005_…` | סעיף 4 |
| `seed/seed-data.ts` | שמות שולחים לדוגמה; לקוחות `Failed` לדוגמה עם Shipper חסר |

### Frontend
| קובץ | שינוי |
|---|---|
| `lib/client-details.ts` | `SHIPMENT_FIELDS`: Shipper, Origin Port, Origin Country, Destination Port. הסרת `ShipmentType` וההמרה שלו |
| `components/clients/ClientFieldsCard.tsx` | הסרת ה-Dropdown של Shipment Type. Shipper הוא Input רגיל |
| `lib/contact-validation.ts` | `shipperName` במקום `incoterms` ברשימת השדות של "אנגלית בלבד" |
| מסך Upload | אין שינוי בקוד: רשימת השדות החסרים מגיעה מה-Backend (`Missing required fields: Shipper.`) |

## 6. ההוראות החדשות ל-AI

נוסף לחלק של פרטי המשלוח (במקום שתי השורות של Incoterms ו-FCL/LCL):

> - shipperName is the company name from the Shipper block only (it may be labelled "Shipper/Exporter"). Return the company name only, without address, phones, emails, VAT numbers or contact names. Copy it as written. If there is no Shipper block or it has no company name, return null.

- ההוראה הקיימת שאוסרת לקחת פרטי Consignee מבלוק ה-Shipper נשארת.
- **בדיקה על קבצים אמיתיים:** אריץ את החילוץ על קובצי ה-HBL שבתיקייה `samples/` (מקומית בלבד, הקבצים לא נכנסים ל-Git), ואציג לך טבלה: הקובץ, ה-Shipper שחולץ, והסטטוס לפני ואחרי. אם יש טעויות — אתקן את ההוראות לפני שממשיכים.

## 7. Tests

**Backend (Unit):** הסכמה החדשה; ה-Normalizer מנקה את `shipperName`; `ClientStatusService` — בלי Incoterms ועם כל השאר → `Success`, בלי Shipper → `Failed` עם `Missing required fields: Shipper.`; DTO העריכה מקבל `shipperName` ודוחה `incoterms`/`shipmentType`; "אנגלית בלבד" חל על Shipper; ההוראות ל-AI כוללות את כלל ה-Shipper.

**Backend (e2e, schema זמני):** Migrations 004 ו-005 — העמודה החדשה קיימת והישנות לא; העלאה (עם AI מדומה) שומרת Shipper; עריכה של Shipper מחשבת סטטוס מחדש; חיפוש לפי שם השולח מוצא את הלקוח; `activity_logs` ממשיך לרשום (`changedFields` עם `shipperName`).

**Frontend:** Client Details מציג Shipper ולא מציג Incoterms/Shipment Type; במצב עריכה אין Dropdown; הודעת "אנגלית בלבד" ל-Shipper.

**ידני (Development):** העלאת קבצים מ-`samples/`, עריכה, חיפוש, ומעבר על המסכים בדפדפן.

## 8. עדכון מסמכים (באישור המשתמש, לפני סימון 🟡)

- **PRD:** סעיף 1/מטרות (שורת "חילוץ פרטי המשלוח"), 4.4 (טבלת השדות), 4.5 (Success/Failed), 4.6 (סדר השדות), טבלת המקרים בסעיף 5, וסעיף החיפוש (שדות החיפוש).
- **DESIGN 1.3:** כרטיס Shipment Details ומצב העריכה (בלי Dropdown). ה-Wireframes וה-Mockups עדיין מציגים Incoterms ו-Shipment Type; ההחלטה של המשתמש גוברת, ואציין זאת ב-DESIGN.
- **ARCHITECTURE:** 8.3 (Structured Output), 8.4 (כללי ה-Prompt), 9.1 (שדות החובה), 11.2 (טבלת `clients`), 11.7 (Migrations 004–005), 12.1 (שדות העריכה והחיפוש), 17.1 (`MISSING_SHIPPER` במקום `MISSING_INCOTERMS` ו-`MISSING_SHIPMENT_TYPE`), ADR-39 ו-ADR-40 מסומנים כ"הוחלפו בחלקם".
- **ADR-46:** Shipper במקום Incoterms ו-Shipment Type, מחיקת הלקוחות, והמחיקה בשני שלבים.
- **Milestone 14:** התוכנית של האוטומציות תעודכן לשדות החדשים (תוכן ה-Webhook, השדות החסרים בתזכורת).

## 9. סדר הבנייה

1. Backend: סכמה, Prompt, Normalizer, Types, Status, Repository, DTO + Tests.
2. Migrations 004–005 + Tests של ה-e2e.
3. Frontend: שדות, כרטיס, ולידציה + Tests.
4. Seed מעודכן.
5. **עצירה:** אישור להרצת שני ה-Migrations על Development (מוחק את כל הלקוחות שם). אחר כך `npm run db:seed`.
6. בדיקה על קבצים מ-`samples/` והצגת הטבלה (סעיף 6).
7. בדיקה בדפדפן: העלאה, פרטים, עריכה, חיפוש.
8. עדכון מסמכים (סעיף 8) — באישור המשתמש.
9. Lint, Format ו-Tests. סימון 🟡.

**Production (בזמן הדחיפה, אחרי האישור שלך):**
1. אישור → Migration 004 על Production → בדיקה.
2. Push → Vercel פורס את הגרסה החדשה → בדיקה שהאתר עולה.
3. אישור נוסף → Migration 005 על Production (**מוחק את כל הלקוחות ואת העמודות הישנות**) → בדיקה.
4. רק עכשיו מעלים את הלקוחות מחדש.

## 10. סיכונים ומגבלות

- **מחיקה בלתי הפיכה:** כל הלקוחות, וכל ערכי Incoterms ו-Shipment Type, נמחקים בשתי הסביבות. אין גיבוי בתוכנית החינמית של Supabase. אם יש קבצים שאין לך עותק שלהם — כדאי לשמור אותם לפני כן.
- **בין שלב 2 לשלב 3 ב-Production** (כמה דקות), לקוחות שנוצרו לפני כן מוצגים בלי Shipper (`NOT Available`). לא מעלים קבצים בזמן הזה.
- **Shipper שגוי:** בקבצים שבהם יש בבלוק ה-Shipper חברת שילוח שפועלת "בשם" הספק (`ON BEHALF OF`), יישמר הטקסט כפי שהוא כתוב. אפשר לתקן בעריכה.
- **ה-KPI ההיסטורי** ב-`activity_logs` מערבב תקופות עם כללי חובה שונים. כדי להשוות, מסננים לפי תאריך.
