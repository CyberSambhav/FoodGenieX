const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "of",
  "and",
  "or",
  "with",
  "for",
  "to",
  "in",
  "on",
  "at",
  "by",
  "from",
  "is",
  "it",
  "as",
  "be",
  "some",
  "any",
  "few",
  "fresh",
  "small",
  "large",
  "medium",
]);

export function sanitize(text: string): string {
  return text.replace(/<[^>]*>/g, "").trim();
}

export function tokenizeIngredients(raw: string): string[] {
  const cleaned = sanitize(raw)
    .toLowerCase()
    .replace(/[^a-z0-9,\n\s-]/g, " ");

  const parts = cleaned
    .split(/[,\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return parts.map((part) =>
    part
      .split(/\s+/)
      .filter((tok) => !STOP_WORDS.has(tok))
      .join(" ")
      .trim(),
  ).filter(Boolean);
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

export function similarityScore(a: string, b: string): number {
  if (!a.length && !b.length) return 100;
  const dist = levenshtein(a, b);
  const longest = Math.max(a.length, b.length);
  return Math.round((1 - dist / longest) * 100);
}

export function partialRatio(needle: string, haystack: string): number {
  if (!needle.length) return 0;
  if (haystack.includes(needle)) return 100;
  if (needle.includes(haystack) && haystack.length > 2) return 95;
  return similarityScore(needle, haystack);
}
