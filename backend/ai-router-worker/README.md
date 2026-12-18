# AI Router: ארבעה ספקי AI עם מעבר אוטומטי

השרת הזה מקבל מהאפליקציה בקשת AI ושולח אותה לספק אחד: **Gemini**, **Groq**, **Cloudflare Workers AI** או **OpenRouter**. אם הספק נתקע, הוא עובר לבא בתור. מפתחות ה-API נשמרים **רק בשרת** (Cloudflare Worker), ואף פעם לא בטלפון.

## מה הוא עושה

- **סדר ספקים:** ספק ראשי וספקי גיבוי (`AI_PROVIDER_ORDER`).
- **מעבר אוטומטי:** קורה כשיש 429, נגמרה מכסה, יש שגיאת 5xx, המודל לא קיים או שהמפתח נדחה.
- **רק ספקים שמתאימים לבקשה:**
  - **תמונה:** רק מודלים שקוראים תמונות (Gemini, ‏Llama 4 ב-Groq, מודלי vision ב-OpenRouter).
  - **חיפוש ברשת (מחקר מסעדות):** רק Gemini.
- **ניסיון חוזר:** אחרי שגיאת 5xx או נפילת רשת, ניסיון אחד נוסף עם Exponential Backoff ו-Jitter.
- **הבחנה בין סוגי שגיאות:**
  - מפתח שנדחה (auth) מושבת ל-6 שעות.
  - מגבלת קצב (rate limit) מנוחה לפי `Retry-After`.
  - מגבלה יומית של Gemini מנוחה עד חצות שעון פסיפיק, כלומר בערך 10:00 בישראל.
- **אין לולאה אינסופית:**
  - כל שילוב של ספק, מפתח ומודל מנוסה לכל היותר פעם אחת בכל בקשה.
  - יש תקרת ניסיונות: `MAX_ATTEMPTS`=10 בסך הכול, ו-5 לכל ספק.
  - יש גבול זמן לכל בקשה.
- **בקשה אחת בכל פעם:** אותו תוכן לא נשלח לכמה ספקים במקביל.
- **בחירת מודל לפי מורכבות:** fast / balanced / best.
- **Streaming:** בצ'אט, כשהספק תומך בזה.
- **לוגים ונתוני שימוש:** לכל בקשה נרשמים ספק, מודל, תוצאה וזמן תגובה, בלי תוכן המשתמש. אפשר לראות אותם במסך **Settings → Provider status & usage** באפליקציה.

## התקנה דרך לוח הבקרה של Cloudflare (בלי מחשב מתקדם)

1. נכנסים ל-[dash.cloudflare.com](https://dash.cloudflare.com), עוברים ל-**Workers & Pages** ולוחצים **Create → Create Worker**. נותנים שם, למשל `cals-ai-router`, ולוחצים **Deploy**.
2. לוחצים **Edit code**, מוחקים את כל מה שיש שם, מדביקים את כל התוכן של הקובץ `worker.js` ולוחצים **Deploy**.
3. עוברים ל-**Settings → Variables and Secrets** ומוסיפים את הערכים הבאים. לכל ערך בוחרים **Type: Secret**.

   | שם | מה לשים | איפה משיגים |
   |---|---|---|
   | `ROUTER_ACCESS_TOKEN` | סיסמה ארוכה שתמציא (לפחות 24 תווים) | אתה ממציא |
   | `GEMINI_API_KEYS` | מפתח Gemini. כמה מפתחות מפרידים בפסיק | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
   | `GROQ_API_KEYS` | מפתח Groq (`gsk_…`) | [console.groq.com/keys](https://console.groq.com/keys) |
   | `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKENS` | רשות: לא צריך אם מוסיפים את ה-binding בשלב 4 | [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) (הרשאת Workers AI) |
   | `OPENROUTER_API_KEYS` | מפתח OpenRouter (`sk-or-…`) | [openrouter.ai/keys](https://openrouter.ai/keys) |

   אין חובה להגדיר את כל השלושה. ספק בלי מפתח פשוט מדולג.
4. **Cloudflare Workers AI בלי מפתח:** ב-**Settings → Bindings** מוסיפים **Workers AI** בשם `AI`. ככה ה-Worker משתמש ב-AI של Cloudflare ישירות, בחינם עד 10,000 neurons ביום, בלי טוקן.
5. **רשות:**
   - **כדי שהסטטיסטיקות והמנוחות יישמרו גם אחרי הפעלה מחדש:** ב-**Storage → KV** יוצרים namespace, וב-**Settings → Bindings** מוסיפים KV בשם `ROUTER_STATE`.
6. באפליקציה: **Settings → AI server**. מדביקים את כתובת ה-Worker (`https://cals-ai-router.<שם>.workers.dev`) ואת ה-`ROUTER_ACCESS_TOKEN`, ולוחצים **Connect**.

## משתנים נוספים (לא סודיים, רשות)

- `AI_PROVIDER_ORDER`: ברירת המחדל היא `gemini,groq,cloudflare,openrouter`. הראשון הוא הראשי.
- `ALLOWED_ORIGINS`: מאילו אתרים מותר לפנות לשרת. ברירת המחדל היא `https://avihihaviv-bit.github.io`.
- `GEMINI_MODELS_BALANCED`, `GROQ_MODELS_VISION`, `OPENROUTER_MODELS_FAST` וכו': החלפת רשימת המודלים, מופרדים בפסיק. `-` אומר רשימה ריקה.
- `MAX_ATTEMPTS`, `MAX_ATTEMPTS_PER_PROVIDER`, `REQUEST_DEADLINE_MS`.

## חשוב לדעת

- **מפתח נוסף של אותה חברה לא בהכרח נותן עוד מכסה.**
  - **Gemini:** המכסה נספרת לפי פרויקט Google Cloud, לא לפי מפתח.
  - פתיחת חשבונות או פרויקטים נוספים רק כדי לעקוף מגבלות עלולה להפר את תנאי השימוש של הספק.
  - הנתב לא מנסה לעקוף מגבלות. הוא רק עובר הלאה כשמפתח מוגבל.
- **מודלים חינמיים משתנים.**
  - **OpenRouter:** הנתב מושך בעצמו את רשימת המודלים החינמיים העדכנית שמקבלים תמונות.
  - **Groq:** אם מודל הוסר, הוא מסומן כלא זמין והנתב ממשיך לבא.
- **Streaming:** אם ספק נופל באמצע תשובה שכבר התחילה לזרום, אי אפשר להחליף ספק באמצע. מעבר קורה רק לפני שהתשובה מתחילה.
- **הגישה לשרת מוגנת בקוד `ROUTER_ACCESS_TOKEN`.** בלעדיו השרת סגור, כדי שאף אחד אחר לא ישתמש במפתחות שלך.

## בדיקות

```
node --test backend/ai-router-worker/test/router.test.mjs
```

הבדיקות מכסות:
- מעבר בין ספקים ומפתחות
- מנוחה אחרי 429 ומנוחה עד מחר אחרי מגבלה יומית
- מפתח שנדחה
- 503 עם Backoff
- תמונה רק למודלי vision, וחיפוש ברשת רק ב-Gemini
- תקרת ניסיונות
- המרת JSON
- Streaming
- הסתרת מפתחות במסך הסטטוס
- שמירת מצב ב-KV
