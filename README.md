# Aura Dine — MVP

הזמנת שולחן בשיחה קולית בעברית עם העוזר הדיגיטלי של המסעדה. ה-MVP מממש את סעיף 1.1 באפיון: **מסעדת פיילוט אחת** ("Trattoria Aura", מסעדה איטלקית; וגם מסעדה אסייתית שנייה, "Lotus Asian Kitchen"), שיחה קולית באתר שמסתיימת בהזמנה שנשמרה, וממשק ניהול בסיסי למנהל המסעדה.

## הרצה

דרישות: Node.js 20 ומעלה, ודפדפן **Chrome** או **Edge** עם מיקרופון. ב-Edge יש קולות עבריים טבעיים, ולכן הוא מומלץ.

```bash
cp backend/.env.example backend/.env   # ומלאו ANTHROPIC_API_KEY ו-SESSION_SECRET
cd backend
npx neon@latest link        # קישור לפרויקט Neon
npx neon@latest env pull    # משתני מסד הנתונים, האחסון ו-Realtime
cd ..
npm run setup               # prisma generate + יצירת הטבלאות + נתוני פיילוט
npm run dev                 # http://localhost:3000
```

- עמוד המסעדה: http://localhost:3000/r/aura-trattoria
- ממשק ניהול: http://localhost:3000/admin. פרטי ההתחברות לסביבת הפיתוח נמצאים ב-`backend/prisma/seed-data.ts`.
- איפוס סיסמה: הקוד "נשלח" למסוף השרת ולטבלת `EmailLog`.
- הודעות SMS: נשמרות בטבלת `SmsLog` ומוצגות בממשק הניהול ("SMS ובקשות חזרה").

בדיקות: `npm test` (מנוע ההזמנות, מניעת הזמנה כפולה במקביל, הסוכן עם לקוח Claude מדומה, התחברות ואיפוס סיסמה). בדיקת טיפוסים: `npm run typecheck`.

## ארכיטקטורה

| שכבה | מימוש |
|---|---|
| דיבור ← טקסט | Web Speech API בדפדפן (`he-IL`), `src/lib/voice/stt.ts` |
| שיחה ופעולות | Claude (`claude-opus-5-5`, effort נמוך לזמן תגובה קצר) עם כלים, `src/lib/agent/*` |
| טקסט ← דיבור | `speechSynthesis` בדפדפן, `src/lib/voice/tts.ts` |
| מערכת הזמנות | Next.js API + Prisma + Postgres ‏(Neon) |
| תמונות מסעדה | Neon Object Storage, העלאה מממשק הניהול ← הגדרות |
| לוח מקומות פנויים | מתעדכן בזמן אמת עם Neon Realtime |
| SMS | ממשק `SmsProvider` עם מימוש מדומה, `src/lib/sms/*` |

שכבות הדיבור ו-SMS מוסתרות מאחורי ממשקים קטנים, כך שאפשר להחליף אותן בהמשך ב-Azure, Google, ElevenLabs או Twilio.

### החלטות מימוש מרכזיות
- **מניעת הזמנה כפולה (9.4):** כל הזמנה כותבת שורה בטבלת `TableSlot` לכל חלון של 30 דקות שהיא תופסת, עם אילוץ ייחודיות על (שולחן, חלון). שתי בקשות מקבילות לא יכולות לקבל את אותו שולחן, גם תחת עומס. יש בדיקה שמריצה 10 בקשות במקביל.
- **אישור רק אחרי שמירה (10.1, 12.2, 20):** מסך הסיום שואל את מסד הנתונים אילו הזמנות נשמרו בשיחה, ולא מסתמך על מה שהסוכן אמר.
- **הפרדה בין מסעדות (18):** `restaurantId` נלקח תמיד מהסשן בצד השרת ולא מהמודל או מהלקוח, וכל שאילתה מסוננת לפיו.
- **מסעדה סגורה (11):** נאכף בשרת, לא רק בהנחיות לסוכן. ההגדרה `allowBookingWhenClosed` כבויה כברירת מחדל ומאפשרת לשנות זאת, כי הכלל הזה סותר את הבטחת הזמינות 24/7 בהצעת הערך.
- **חלופות (9.8):** בדיוק שתי שעות, אחת מוקדמת ואחת מאוחרת, ואם אין בשני הצדדים, שתי השעות הקרובות ביותר. אחר כך חיפוש באותו יום, ואחר כך הצעה לתאריך אחר.
- **העברה לנציג (7.3):** בשיחה מבוססת דפדפן אין העברה חיה. הסוכן אוסף שם וטלפון ויוצר בקשת חזרה שמופיעה בממשק הניהול (החלטה פתוחה 14).
- **השיחה נפתחת בחלון על עמוד המסעדה, ולא בעמוד נפרד:** דפדפנים מאפשרים השמעת קול רק אחרי לחיצה של המשתמש, וההרשאה הזו לא עוברת למעבר עמוד.

## ערכי ביניים להחלטות פתוחות (סעיף 21)
| החלטה | ערך זמני | איפה משנים |
|---|---|---|
| משך ישיבה | 90 דקות | ממשק ניהול ← הגדרות |
| בקשות הבהרה לפני העברה | 2 | `backend/src/lib/agent/prompt.ts` |
| תוקף קוד איפוס / ניסיונות | 15 דקות / 5 | `backend/src/lib/auth.ts` |
| נעילת התחברות | 5 כישלונות / 15 דקות (בזיכרון) | `backend/src/lib/auth.ts` |
| מדיניות ביטולים (פיילוט) | עד שעתיים לפני ההגעה | ממשק ניהול ← הגדרות |
| ניתוק באמצע שיחה | הסשן נסגר (sendBeacon), ומה שנשמר נשמר. אישור מוצג רק לפי מסד הנתונים | `frontend/src/components/VoiceCall.tsx` |
| הקלטות ותמלול פנימי | אין הקלטת קול. היסטוריית הטקסט של השיחה נשמרת ב-`CallSession`, ונדרשת מדיניות שמירה | — |

## מחוץ ל-MVP
הצטרפות מסעדות (15), ממשק צוות Aura Dine (16), יומן בקרה (17), חיפוש וסינון מרובה מסעדות (3.1), שפות נוספות, תזכורות, רשימת המתנה. מבנה הנתונים כבר תומך בריבוי מסעדות.

---

## English summary
Hebrew voice table-booking MVP for a single pilot restaurant.
- **Stack:** Next.js 16 + TypeScript + Tailwind; Prisma 7 + Neon Postgres, Object Storage and Realtime; Claude (`claude-opus-5-5`) with tool use for the conversation; browser Web Speech API for STT and TTS; SMS is mocked.
- **Setup:** copy `backend/.env.example` to `backend/.env`, then `npm run setup` and `npm run dev`. Use Chrome or Edge with a microphone. Run the tests with `npm test`.

## Structure / מבנה

`backend/` (API, database, voice agent; port 3001) and `frontend/` (pages; port 3000) are separate apps and separate Railway services. The frontend reaches the backend through `BACKEND_URL`.
