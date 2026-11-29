"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Accessibility toolbar (Israeli Standard 5568 / WCAG 2.0 AA helpers).
// Preferences are applied as classes / a font-size on <html> and remembered in localStorage.

type Prefs = {
  size: number; // 0 = default, each step = +/-10%
  contrast: boolean;
  grayscale: boolean;
  underline: boolean;
  readable: boolean;
  noMotion: boolean;
  bigCursor: boolean;
};

const DEFAULTS: Prefs = { size: 0, contrast: false, grayscale: false, underline: false, readable: false, noMotion: false, bigCursor: false };
const STORAGE_KEY = "aura-a11y";
const MIN_SIZE = -1;
const MAX_SIZE = 4;

const TOGGLES: { key: Exclude<keyof Prefs, "size">; label: string }[] = [
  { key: "contrast", label: "ניגודיות גבוהה" },
  { key: "grayscale", label: "גווני אפור" },
  { key: "underline", label: "הדגשת קישורים" },
  { key: "readable", label: "גופן קריא" },
  { key: "noMotion", label: "עצירת אנימציות" },
  { key: "bigCursor", label: "סמן עכבר גדול" },
];

function load(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    // storage unavailable: fall back to defaults
  }
  return DEFAULTS;
}

function apply(p: Prefs) {
  const root = document.documentElement;
  root.style.fontSize = p.size === 0 ? "" : `${100 + p.size * 10}%`;
  root.classList.toggle("a11y-contrast", p.contrast);
  root.classList.toggle("a11y-grayscale", p.grayscale);
  root.classList.toggle("a11y-underline", p.underline);
  root.classList.toggle("a11y-readable", p.readable);
  root.classList.toggle("a11y-no-motion", p.noMotion);
  root.classList.toggle("a11y-big-cursor", p.bigCursor);
}

export function AccessibilityWidget() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = load();
    setPrefs(saved);
    apply(saved);
  }, []);

  const update = useCallback((next: Prefs) => {
    setPrefs(next);
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  // Escape closes the panel; focus moves into it when it opens.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  const btn =
    "rounded-lg border border-brand-deep/30 bg-white px-3 py-2 text-sm font-medium text-ink transition hover:bg-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

  return (
    <div className="a11y-widget fixed bottom-4 right-4 z-50" data-a11y-widget>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="תפריט נגישות"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-deep text-white shadow-lg ring-2 ring-white transition hover:bg-brand focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="4.2" r="2.2" />
          <path d="M5 8.2c0-.5.4-.9.9-.9h12.2c.5 0 .9.4.9.9s-.4.9-.9.9H14v3.1l2.3 7.6a.9.9 0 1 1-1.7.5L12.7 14h-1.4l-1.9 6.3a.9.9 0 1 1-1.7-.5L10 12.2V9.1H5.9c-.5 0-.9-.4-.9-.9Z" />
        </svg>
      </button>

      {open && (
        <div
          ref={panelRef}
          id="a11y-panel"
          role="dialog"
          aria-label="הגדרות נגישות"
          className="absolute bottom-16 right-0 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-sand bg-white p-4 text-ink shadow-2xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold">נגישות</h2>
            <button type="button" onClick={close} className={btn} aria-label="סגירת תפריט הנגישות">
              סגירה
            </button>
          </div>

          <div className="mb-3 flex items-center gap-2" role="group" aria-label="גודל טקסט">
            <button type="button" className={btn} disabled={prefs.size <= MIN_SIZE} onClick={() => update({ ...prefs, size: prefs.size - 1 })} aria-label="הקטנת טקסט">
              א-
            </button>
            <span className="flex-1 text-center text-sm" aria-live="polite">
              גודל טקסט: {100 + prefs.size * 10}%
            </span>
            <button type="button" className={btn} disabled={prefs.size >= MAX_SIZE} onClick={() => update({ ...prefs, size: prefs.size + 1 })} aria-label="הגדלת טקסט">
              א+
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {TOGGLES.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={prefs[t.key]}
                onClick={() => update({ ...prefs, [t.key]: !prefs[t.key] })}
                className={`${btn} ${prefs[t.key] ? "!bg-brand-deep !text-white" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 text-sm">
            <button type="button" className={btn} onClick={() => update(DEFAULTS)}>
              איפוס הגדרות
            </button>
            <Link href="/accessibility" className="font-medium text-brand-deep underline" onClick={() => setOpen(false)}>
              הצהרת נגישות
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
