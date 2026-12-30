"use client";
// What the call screen shows during a call: the phone number window and the booking details to approve.
import { useState } from "react";
import type { BookingDetails } from "@/lib/voice/realtime";

const AREA = { INSIDE: "בפנים", OUTSIDE: "בחוץ", ANY: "לא משנה" };

export function PhoneWindow({ onSubmit, onSkip }: { onSubmit: (phone: string) => Promise<string | null>; onSkip: () => void }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    const problem = await onSubmit(phone);
    if (problem === null) return; // the window is already closed
    setError(problem);
    setSending(false);
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-6 text-right text-ink shadow-2xl">
      <label htmlFor="call-phone" className="block text-xl font-bold">
        מה מספר הטלפון שלכם?
      </label>
      <input
        id="call-phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        autoFocus
        required
        maxLength={20}
        placeholder="050-0000000"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        aria-invalid={error !== null}
        aria-describedby={error ? "call-phone-error" : undefined}
        className="mt-4 w-full rounded-xl border border-sand px-4 py-3 text-center text-2xl tracking-wide outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
      />
      {error && (
        <p id="call-phone-error" role="alert" className="mt-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={sending} className="mt-4 w-full rounded-xl bg-accent px-6 py-3 text-lg font-bold text-white transition hover:bg-accent-dark disabled:opacity-60">
        {sending ? "שומרים…" : "המשך"}
      </button>
      <button type="button" onClick={onSkip} className="mt-2 w-full rounded-xl px-6 py-2 text-sm text-muted hover:text-ink">
        אני מעדיף לומר בקול
      </button>
    </form>
  );
}

export function DetailsCard({ details, onApprove, onChangePhone }: { details: BookingDetails; onApprove: () => void; onChangePhone: () => void }) {
  const rows: [string, string, boolean?][] = [
    ["שם", details.customerName],
    ["תאריך", details.dateHebrew],
    ["שעה", details.time, true],
    ["סועדים", String(details.partySize)],
    ["ישיבה", AREA[details.area]],
    ["טלפון", details.phone, true],
  ];
  const [approved, setApproved] = useState<BookingDetails | null>(null); // a corrected card needs a new approval
  return (
    <section aria-label="פרטי ההזמנה לאישור" className="w-full max-w-sm rounded-3xl bg-white p-6 text-right text-ink shadow-2xl">
      <h3 className="text-xl font-bold">כל הפרטים נכונים?</h3>
      <dl className="mt-3">
        {rows.map(([label, value, ltr]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-sand py-1.5 last:border-0">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold">
              <span dir={ltr ? "ltr" : undefined}>{value}</span>
              {label === "טלפון" && (
                <button type="button" onClick={onChangePhone} className="mr-2 text-sm font-medium text-brand underline">
                  שינוי
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        disabled={approved === details}
        onClick={() => {
          setApproved(details);
          onApprove();
        }}
        className="mt-4 w-full rounded-xl bg-accent px-6 py-3 text-lg font-bold text-white transition hover:bg-accent-dark disabled:opacity-60"
      >
        {approved === details ? "שומרים…" : "מאשר"}
      </button>
      <p className="mt-2 text-center text-sm text-muted">אפשר גם לומר &quot;מאשר&quot;, או לומר מה לתקן. ההזמנה עדיין לא נשמרה.</p>
    </section>
  );
}
