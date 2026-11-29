import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "הצהרת נגישות | Aura Dine",
};

// Placeholders in [brackets] must be filled in by the site operator before publishing.
export default function AccessibilityStatement() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-extrabold">הצהרת נגישות</h1>
      <p className="mt-4">
        אנחנו רוצים שכל אחד ואחת יוכלו להזמין שולחן באתר, כולל אנשים עם מוגבלות. ההנגשה נעשית בהתאם לחוק שוויון זכויות לאנשים עם
        מוגבלות ולתקנות הנגישות לשירות, ובשאיפה לעמוד בתקן הישראלי 5568 (המבוסס על הנחיות WCAG הבינלאומיות), ברמה AA.
      </p>

      <Section title="מה הונגש באתר">
        <ul className="list-disc space-y-1 pr-5">
          <li>האתר בעברית ובכיוון קריאה מימין לשמאל.</li>
          <li>אפשר לנווט באמצעות המקלדת, והרכיב הנבחר מסומן במסגרת.</li>
          <li>קישור &quot;דילוג לתוכן&quot; בתחילת כל עמוד.</li>
          <li>תיאור טקסטואלי לתמונות המסעדות.</li>
          <li>אנימציות רקע נעצרות כשמוגדרת במכשיר העדפה להפחתת תנועה.</li>
        </ul>
      </Section>

      <Section title="איך מפעילים את אפשרויות הנגישות">
        <p>
          לוחצים על כפתור הנגישות העגול בפינה השמאלית התחתונה. בתפריט אפשר להגדיל טקסט, להפעיל ניגודיות גבוהה, להדגיש קישורים,
          לעבור לגופן קריא ולעצור אנימציות. ההגדרות נשמרות בדפדפן שלכם. סגירה: כפתור ה-✕ או מקש Escape.
        </p>
        <p className="mt-2">ניווט במקלדת: Tab למעבר קדימה, Shift+Tab אחורה, Enter או רווח להפעלה.</p>
      </Section>

      <Section title="מה עדיין לא נגיש, ודרכים חלופיות">
        <ul className="list-disc space-y-1 pr-5">
          <li>
            ההזמנה נעשית כרגע בשיחה קולית בלבד, ולכן היא עלולה שלא להתאים לאנשים עם מוגבלות בשמיעה או בדיבור. אפשר לפנות לרכז
            הנגישות (פרטים בהמשך) ולבצע הזמנה בדרך אחרת.
          </li>
          <li>השיחה הקולית תלויה בתמיכה של הדפדפן ובקול עברי המותקן במכשיר.</li>
          <li>האתר טרם עבר בדיקה של מורשה נגישות שירות.</li>
        </ul>
      </Section>

      <Section title="פנייה בנושא נגישות">
        <p>נתקלתם בבעיה, או שאתם צריכים את המידע בדרך אחרת? אפשר לפנות אלינו:</p>
        <ul className="mt-2 space-y-1">
          <li>שם רכז הנגישות: [שם מלא]</li>
          <li>טלפון: [מספר טלפון]</li>
          <li>דוא&quot;ל: [כתובת דוא&quot;ל]</li>
        </ul>
      </Section>

      <p className="mt-8 text-sm text-muted">ההצהרה עודכנה לאחרונה: [תאריך]</p>
      <p className="mt-2 text-sm">
        מידע על חובת הנגשת אתרים:{" "}
        <a
          href="https://www.kolzchut.org.il/he/%D7%94%D7%A0%D7%92%D7%A9%D7%AA_%D7%90%D7%AA%D7%A8%D7%99_%D7%90%D7%99%D7%A0%D7%98%D7%A8%D7%A0%D7%98_%D7%95%D7%90%D7%A4%D7%9C%D7%99%D7%A7%D7%A6%D7%99%D7%95%D7%AA_%D7%9C%D7%90%D7%A0%D7%A9%D7%99%D7%9D_%D7%A2%D7%9D_%D7%9E%D7%95%D7%92%D7%91%D7%9C%D7%95%D7%AA"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-brand underline"
        >
          כל-זכות (נפתח בלשונית חדשה)
        </a>
      </p>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-2 text-xl font-bold text-brand">{title}</h2>
      {children}
    </section>
  );
}
