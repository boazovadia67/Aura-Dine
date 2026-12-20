export type MascotVariant = "italian" | "asian" | "russian" | "bavarian" | "yemenite" | "mexican" | "indian" | "greek" | "georgian" | "default";

const BY_SLUG: Record<string, MascotVariant> = {
  "aura-trattoria": "italian",
  "lotus-asian-kitchen": "asian",
  "aura-moskva": "russian",
  "bavaria-san-mia": "bavarian",
  "mataamei-hakerem": "yemenite",
};

/** Which chef to show on a restaurant page: by slug first, then by cuisine text. */
export function mascotFor(restaurant: { slug: string; cuisine: string }): MascotVariant {
  const bySlug = BY_SLUG[restaurant.slug];
  if (bySlug) return bySlug;
  const c = restaurant.cuisine;
  if (c.includes("איטלק")) return "italian";
  if (c.includes("אסיי") || c.includes("סיני") || c.includes("יפני") || c.includes("תאילנד")) return "asian";
  if (c.includes("רוס")) return "russian";
  if (c.includes("בוואר") || c.includes("גרמנ")) return "bavarian";
  if (c.includes("תימנ")) return "yemenite";
  if (c.includes("מקסיק")) return "mexican";
  if (c.includes("הוד")) return "indian";
  if (c.includes("יוונ")) return "greek";
  if (c.includes("גאורג") || c.includes("גיאורג") || c.includes("גרוז")) return "georgian";
  return "default";
}

export const MASCOT_TEXT: Record<MascotVariant, { greeting: string; label: string }> = {
  italian: { greeting: "Buongiorno!", label: "שף איטלקי מחייך" },
  asian: { greeting: "你好!", label: "שף סיני מחייך" },
  russian: { greeting: "Привет!", label: "שף רוסי מחייך" },
  bavarian: { greeting: "Servus!", label: "שף בווארי מחייך" },
  yemenite: { greeting: "מנחגנה", label: "שף תימני דתי מחייך, עם כיפת נחמן, פאות ועלי גת בפה" },
  mexican: { greeting: "¡Hola!", label: "שף מקסיקני מחייך" },
  indian: { greeting: "नमस्ते", label: "שף הודי מחייך" },
  greek: { greeting: "Γεια σας!", label: "שף יווני מחייך" },
  georgian: { greeting: "გამარჯობა!", label: "שף גאורגי מחייך" },
  default: { greeting: "ברוכים הבאים!", label: "שף מחייך" },
};
