import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "הצהרת נגישות | Aura Dine",
  description: "הצהרת הנגישות של אתר Aura Dine",
};

// Accessibility statement required by the Israeli accessibility regulations (Standard 5568).
// TODO before launch: replace the contact placeholders below with the real accessibility coordinator.
export default function AccessibilityStatementPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">הצהרת נגישות</h1>

      <section className="mb-6 space-y-2">
        <p>
          Aura Dine רואה חשיבות רבה במתן שירות שוויוני לכלל האוכלוסייה, ובכלל זה אנשים עם מוגבלות, ופועלת להנגשת האתר בהתאם לתקן הישראלי ת&quot;י 5568
          (חלק 1) ברמה AA, המבוסס על הנחיות WCAG 2.0, ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע&quot;ג-2013.
        </p>
      </section>

      <section className="mb-6 space-y-2">
        <h2 className="text-xl font-semibold">התאמות שבוצעו באתר</h2>
        <ul className="list-disc space-y-1 pe-6">
          <li>תפריט נגישות זמין בכל עמוד (הכפתור בפינה הימנית התחתונה): הגדלה והקטנה של הטקסט, ניגודיות גבוהה, גווני אפור, הדגשת קישורים, גופן קריא, עצירת אנימציות וסמן עכבר גדול.</li>
          <li>ניווט מלא באמצעות המקלדת, כולל קישור &quot;דלג לתוכן הראשי&quot; ומסגרת מיקוד בולטת.</li>
          <li>מבנה כותרות סמנטי, שפת העמוד (עברית) וכיוון קריאה מימין לשמאל מוגדרים בקוד.</li>
          <li>טקסט חלופי לתמונות והתאמה לקוראי מסך.</li>
          <li>האתר מותאם לתצוגה במחשב, בטאבלט ובטלפון הנייד.</li>
          <li>שמירת בחירות הנגישות של המשתמש בדפדפן לביקורים הבאים.</li>
        </ul>
      </section>

      <section className="mb-6 space-y-2">
        <h2 className="text-xl font-semibold">חלקים שאינם נגישים במלואם</h2>
        <p>
          ההזמנה בשיחה קולית מבוססת על זיהוי דיבור ועל דיבור בדפדפן, ועשויה שלא להתאים לכל משתמש. למי שאינו יכול להשתמש בה, אפשר להתקשר ישירות למסעדה
          במספר המופיע בעמוד המסעדה ולהזמין שולחן בטלפון.
        </p>
        <p>אנו ממשיכים לשפר את נגישות האתר. אם נתקלתם בקושי, נשמח שתפנו אלינו.</p>
      </section>

      <section className="mb-6 space-y-2">
        <h2 className="text-xl font-semibold">פנייה בנושא נגישות</h2>
        <p>לבקשות, שאלות והצעות לשיפור אפשר לפנות לרכז הנגישות:</p>
        <ul className="list-disc space-y-1 pe-6">
          <li>שם: [יש להשלים]</li>
          <li>דוא&quot;ל: [יש להשלים]</li>
          <li>טלפון: [יש להשלים]</li>
        </ul>
        <p>בפנייה אנא ציינו את כתובת העמוד, את תיאור הבעיה ואת אמצעי הקשר המועדף עליכם.</p>
      </section>

      <p className="text-sm text-muted">הצהרה זו עודכנה לאחרונה בנובמבר 2026.</p>
    </main>
  );
}
