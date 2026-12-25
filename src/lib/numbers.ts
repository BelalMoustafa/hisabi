const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(text: string): string {
  let out = '';
  for (const ch of text) {
    const idx = ARABIC_INDIC.indexOf(ch);
    out += idx >= 0 ? String(idx) : ch;
  }
  return out;
}

const ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  hundred: 100,
  مية: 100,
  ميه: 100,
  ميتين: 200,
  تلاتمية: 300,
  ربعمية: 400,
  خمسمية: 500,
  ستمية: 600,
  سبعمية: 700,
  تمنمية: 800,
  تسعمية: 900,
};

const THOUSAND = /(?:الف|ألف|الاف|alf|thousand|k\b)/i;

function hasThousandMarker(text: string): boolean {
  return THOUSAND.test(text);
}

export function extractAmount(text: string): number | null {
  const normalized = normalizeDigits(text.toLowerCase());

  if (/\bنص\s*(الف|ألف)\b/i.test(normalized) || /نص\s*الف/i.test(normalized)) {
    return 500;
  }
  if (/\bألفين\b|\bالفين\b|\btwo\s*thousand\b/i.test(normalized)) return 2000;

  const compact = normalized.match(/(\d+(?:[.,]\d+)?)\s*k\b/i);
  if (compact) {
    return parseFloat(compact[1].replace(',', '.')) * 1000;
  }

  const withThousand = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:الف|ألف|الاف)/i);
  if (withThousand) {
    return parseFloat(withThousand[1].replace(',', '.')) * 1000;
  }

  const numMatch = normalized.match(/(\d+(?:[.,]\d+)?)/);
  if (numMatch) {
    const val = parseFloat(numMatch[1].replace(',', '.'));
    if (hasThousandMarker(normalized) && val < 1000) {
      return val * 1000;
    }
    return val;
  }

  if (hasThousandMarker(normalized)) return 1000;

  for (const [word, val] of Object.entries(ONES)) {
    if (normalized.includes(word)) return val;
  }

  return null;
}