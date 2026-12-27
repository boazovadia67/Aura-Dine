/** Photos whose licence asks for a visible credit (CC BY). Keyed by the restaurant's imageUrl. Details also live in public/restaurants/CREDITS.md. */
export interface PhotoCredit {
  author: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

const CREDITS: Record<string, PhotoCredit> = {
  "/restaurants/taverna-thalassa.jpg": {
    author: "Geoff Peters",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Greek_salad_(5178297958).jpg",
  },
  "/restaurants/supra-tbilisi.jpg": {
    author: "Vyacheslav Argenberg",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Old_Tbilisi,_Georgian_khachapuri,_Georgia.jpg",
  },
};

export function photoCreditFor(imageUrl: string): PhotoCredit | null {
  return CREDITS[imageUrl] ?? null;
}
