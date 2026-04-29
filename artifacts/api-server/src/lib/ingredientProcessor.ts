import { partialRatio, sanitize } from "./text";

export interface CanonicalIngredient {
  name: string;
  category: string;
}

export interface ProcessedIngredient {
  raw: string;
  corrected: string;
  confidence: number;
  wasAliasResolved: boolean;
}

const FUZZY_THRESHOLD = 80;

export function processIngredients(
  rawInputs: string[],
  catalog: CanonicalIngredient[],
  aliases: Map<string, string>,
): ProcessedIngredient[] {
  const seen = new Set<string>();
  const results: ProcessedIngredient[] = [];

  for (const raw of rawInputs) {
    const cleaned = sanitize(raw).toLowerCase().trim();
    if (!cleaned) continue;

    let corrected = cleaned;
    let confidence = 100;
    let wasAliasResolved = false;

    // 1. Direct catalog match
    const direct = catalog.find((c) => c.name === cleaned);
    if (direct) {
      corrected = direct.name;
      confidence = 100;
    } else if (aliases.has(cleaned)) {
      // 2. Alias resolution
      corrected = aliases.get(cleaned)!;
      confidence = 100;
      wasAliasResolved = true;
    } else {
      // 3. Fuzzy match against catalog (and aliases)
      let bestName = cleaned;
      let bestScore = 0;
      let bestIsAlias = false;

      for (const c of catalog) {
        const score = partialRatio(cleaned, c.name);
        if (score > bestScore) {
          bestScore = score;
          bestName = c.name;
          bestIsAlias = false;
        }
      }
      for (const [aliasKey, canonical] of aliases.entries()) {
        const score = partialRatio(cleaned, aliasKey);
        if (score > bestScore) {
          bestScore = score;
          bestName = canonical;
          bestIsAlias = true;
        }
      }

      if (bestScore >= FUZZY_THRESHOLD) {
        corrected = bestName;
        confidence = bestScore;
        wasAliasResolved = bestIsAlias;
      } else {
        // Keep the user's input as-is but with low confidence — won't match
        // any recipe but we don't lose the data.
        corrected = cleaned;
        confidence = bestScore;
      }
    }

    if (seen.has(corrected)) continue;
    seen.add(corrected);
    results.push({ raw, corrected, confidence, wasAliasResolved });
  }

  return results;
}
