"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** Display adjustments for visitors. Each one is a data attribute on <html>, styled in globals.css. */
interface Prefs {
  text: number; // 0 = default, 1-3 = larger
  contrast: boolean;
  links: boolean;
  font: boolean;
  motion: boolean;
}

const DEFAULTS: Prefs = { text: 0, contrast: false, links: false, font: false, motion: false };
const STORAGE_KEY = "aura-a11y";
const TEXT_LABEL = ["100%", "112%", "125%", "150%"];

const TOGGLES: { key: "contrast" | "links" | "font" | "motion"; label: string }[] = [
  { key: "contrast", label: "ניגודיות גבוהה" },
  { key: "links", label: "הדגשת קישורים" },
  { key: "font", label: "גופן קריא" },
  { key: "motion", label: "עצירת אנימציות" },
];

function load(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      text: [0, 1, 2, 3].includes(saved.text) ? saved.text : 0,
      contrast: saved.contrast === true,
      links: saved.links === true,
      font: saved.font === true,
      motion: saved.motion === true,
    };
  } catch {
    return DEFAULTS;
  }
}

function apply(p: Prefs) {
  const root = document.documentElement;
  if (p.text) root.dataset.a11yText = String(p.text);
  else delete root.dataset.a11yText;
  root.toggleAttribute("data-a11y-contrast", p.contrast);
  root.toggleAttribute("data-a11y-links", p.links);
  root.toggleAttribute("data-a11y-font", p.font);
  root.toggleAttribute("data-a11y-motion", p.motion);
}

export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = load();
    setPrefs(saved);
    apply(saved);
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const update = (next: Prefs) => {
    setPrefs(next);
    apply(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const stepButton = "h-10 w-10 rounded-full bg-brand-soft text-lg font-bold text-brand disabled:opacity-40";

  return (
    <div className="fixed bottom-20 left-4 z-40">
      {open && (
        <div
          ref={panel}
          id="a11y-panel"
          role="dialog"
          aria-labelledby="a11y-title"
          tabIndex={-1}
          className="absolute bottom-16 left-0 max-h-[calc(100vh-11rem)] w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl bg-white p-4 text-ink shadow-2xl ring-1 ring-sand"
        >
          <div className="flex items-center justify-between">
            <h2 id="a11y-title" className="text-lg font-bold text-brand">
              נגישות
            </h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
              aria-label="סגירת תפריט הנגישות"
              className="h-9 w-9 rounded-full text-xl hover:bg-brand-soft"
            >
              ✕
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2" role="group" aria-label="גודל טקסט">
            <span className="font-medium">גודל טקסט</span>
            <span className="flex items-center gap-2">
              <button type="button" className={stepButton} aria-label="הקטנת טקסט" disabled={prefs.text === 0} onClick={() => update({ ...prefs, text: prefs.text - 1 })}>
                −
              </button>
              <span className="w-12 text-center text-sm" aria-live="polite">
                {TEXT_LABEL[prefs.text]}
              </span>
              <button type="button" className={stepButton} aria-label="הגדלת טקסט" disabled={prefs.text === 3} onClick={() => update({ ...prefs, text: prefs.text + 1 })}>
                +
              </button>
            </span>
          </div>

          <ul className="mt-3 space-y-2">
            {TOGGLES.map((t) => (
              <li key={t.key}>
                <button
                  type="button"
                  aria-pressed={prefs[t.key]}
                  onClick={() => update({ ...prefs, [t.key]: !prefs[t.key] })}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 font-medium ring-1 ${prefs[t.key] ? "bg-brand text-white ring-brand" : "bg-cream ring-sand"}`}
                >
                  {t.label}
                  <span className="text-sm">{prefs[t.key] ? "פעיל" : "כבוי"}</span>
                </button>
              </li>
            ))}
          </ul>

          <button type="button" onClick={() => update(DEFAULTS)} className="mt-3 w-full rounded-xl py-2 font-semibold text-brand ring-1 ring-brand/30">
            איפוס הגדרות
          </button>
          <Link href="/accessibility" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm font-semibold text-brand underline">
            הצהרת נגישות
          </Link>
        </div>
      )}

      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label="תפריט נגישות"
        title="תפריט נגישות"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-deep text-white shadow-xl ring-2 ring-white"
      >
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="4" r="1.5" />
          <path d="M4 8l8 1.5L20 8M12 9.5V14M12 14l-3.5 7M12 14l3.5 7" />
        </svg>
      </button>
    </div>
  );
}
