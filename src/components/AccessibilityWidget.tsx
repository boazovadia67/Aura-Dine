"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "aura-a11y";

type Toggle = "contrast" | "gray" | "links" | "font" | "motion" | "cursor";
interface Settings {
  text: number; // 0..3
  toggles: Toggle[];
}
const DEFAULTS: Settings = { text: 0, toggles: [] };

const TOGGLES: { id: Toggle; label: string }[] = [
  { id: "contrast", label: "ניגודיות גבוהה" },
  { id: "gray", label: "גווני אפור" },
  { id: "links", label: "הדגשת קישורים" },
  { id: "font", label: "גופן קריא" },
  { id: "motion", label: "עצירת אנימציות" },
  { id: "cursor", label: "סמן עכבר גדול" },
];

function apply(s: Settings) {
  const el = document.documentElement;
  [1, 2, 3].forEach((n) => el.classList.toggle(`a11y-text-${n}`, s.text === n));
  TOGGLES.forEach((t) => el.classList.toggle(`a11y-${t.id}`, s.toggles.includes(t.id)));
}

/** Floating accessibility button on the side of the site, with display adjustments and the statement link. */
export function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const loaded = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Settings | null;
      if (saved) setSettings({ text: saved.text ?? 0, toggles: saved.toggles ?? [] });
    } catch {}
    loaded.current = true;
  }, []);

  useEffect(() => {
    apply(settings);
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = (id: Toggle) =>
    setSettings((s) => ({ ...s, toggles: s.toggles.includes(id) ? s.toggles.filter((t) => t !== id) : [...s.toggles, id] }));

  return (
    <div className="a11y-widget">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="תפריט נגישות"
        title="נגישות"
        className="fixed bottom-4 left-3 z-[60] flex h-12 w-12 items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-xl ring-2 ring-white hover:bg-[#1e40af] sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="4" r="2" />
          <path d="M3.5 7.5a1 1 0 0 1 1.2-.7l3.6.9a16 16 0 0 0 7.4 0l3.6-.9a1 1 0 1 1 .5 1.9l-4.3 1.1v3.5l1.9 6.4a1 1 0 0 1-1.9.6L13.6 15h-3.2l-1.9 5.3a1 1 0 0 1-1.9-.6l1.9-6.4V9.8L4.2 8.7a1 1 0 0 1-.7-1.2z" />
        </svg>
      </button>

      {open && (
        <div
          id="a11y-panel"
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-labelledby="a11y-title"
          className="fixed bottom-20 left-3 z-[60] max-h-[75vh] w-72 overflow-y-auto rounded-2xl bg-white p-4 text-ink shadow-2xl ring-1 ring-sand sm:bottom-auto sm:left-[4.5rem] sm:top-1/2 sm:-translate-y-1/2"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 id="a11y-title" className="text-lg font-bold">
              אפשרויות נגישות
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label="סגירת תפריט הנגישות"
              className="flex h-8 w-8 items-center justify-center rounded-full text-xl hover:bg-sand"
            >
              ×
            </button>
          </div>

          <div className="mb-3 rounded-xl border border-sand p-3">
            <p className="mb-2 text-sm font-semibold">גודל טקסט</p>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, text: Math.max(0, s.text - 1) }))}
                disabled={settings.text === 0}
                aria-label="הקטנת טקסט"
                className="h-9 w-12 rounded-lg border border-sand font-bold hover:bg-sand disabled:opacity-40"
              >
                א−
              </button>
              <span aria-live="polite" className="text-sm">
                {[100, 112, 125, 150][settings.text]}%
              </span>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, text: Math.min(3, s.text + 1) }))}
                disabled={settings.text === 3}
                aria-label="הגדלת טקסט"
                className="h-9 w-12 rounded-lg border border-sand font-bold hover:bg-sand disabled:opacity-40"
              >
                א+
              </button>
            </div>
          </div>

          <ul className="space-y-1.5">
            {TOGGLES.map((t) => {
              const on = settings.toggles.includes(t.id);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(t.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm font-medium ${on ? "border-brand bg-brand text-white" : "border-sand hover:bg-sand"}`}
                  >
                    <span>{t.label}</span>
                    <span aria-hidden>{on ? "✓" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => setSettings(DEFAULTS)}
            className="mt-3 w-full rounded-xl border border-sand px-3 py-2 text-sm hover:bg-sand"
          >
            איפוס הגדרות
          </button>
          <Link href="/accessibility" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm font-semibold underline">
            הצהרת נגישות
          </Link>
        </div>
      )}
    </div>
  );
}
