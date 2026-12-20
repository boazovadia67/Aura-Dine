import { describe, expect, it } from "vitest";
import { MASCOT_TEXT, mascotFor } from "@/lib/mascot";

describe("mascotFor", () => {
  it("picks the chef by slug for the three demo restaurants", () => {
    expect(mascotFor({ slug: "aura-trattoria", cuisine: "איטלקי" })).toBe("italian");
    expect(mascotFor({ slug: "lotus-asian-kitchen", cuisine: "אסייתי" })).toBe("asian");
    expect(mascotFor({ slug: "aura-moskva", cuisine: "רוסי" })).toBe("russian");
    expect(mascotFor({ slug: "bavaria-san-mia", cuisine: "בווארי" })).toBe("bavarian");
    expect(mascotFor({ slug: "mataamei-hakerem", cuisine: "תימני עממי" })).toBe("yemenite");
  });
  it("falls back to cuisine for new restaurants, then to a generic chef", () => {
    expect(mascotFor({ slug: "new-place", cuisine: "פיצה איטלקית" })).toBe("italian");
    expect(mascotFor({ slug: "new-place", cuisine: "סיני" })).toBe("asian");
    expect(mascotFor({ slug: "new-place", cuisine: "בשרים" })).toBe("default");
  });
  it("picks a chef for the newer cuisines", () => {
    expect(mascotFor({ slug: "casa-luna", cuisine: "מקסיקני" })).toBe("mexican");
    expect(mascotFor({ slug: "saffron-house", cuisine: "הודי" })).toBe("indian");
    expect(mascotFor({ slug: "taverna-thalassa", cuisine: "יווני" })).toBe("greek");
    expect(mascotFor({ slug: "supra-tbilisi", cuisine: "גאורגי" })).toBe("georgian");
  });
  it("has text for every variant", () => {
    for (const v of Object.keys(MASCOT_TEXT) as (keyof typeof MASCOT_TEXT)[]) expect(MASCOT_TEXT[v].label).toBeTruthy();
  });
});
