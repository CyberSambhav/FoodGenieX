import type { SimilarityResult } from "./similarity";

export interface RecipeMeta {
  id: number;
  cuisineType: string;
  regionTag: string;
}

const REGION_BOOST = 0.15;
const CUISINE_BOOST = 0.1;

export function applyCulinaryBoost(
  candidates: SimilarityResult[],
  recipeMeta: Map<number, RecipeMeta>,
  region?: string,
  cuisinePreference?: string,
): SimilarityResult[] {
  const boosted = candidates.map((c) => {
    const meta = recipeMeta.get(c.recipeId);
    if (!meta) return c;
    let score = c.finalScore;
    if (region && meta.regionTag === region) score += REGION_BOOST;
    if (
      cuisinePreference &&
      meta.cuisineType.toLowerCase().includes(cuisinePreference.toLowerCase())
    ) {
      score += CUISINE_BOOST;
    }
    return { ...c, finalScore: Math.min(1, score) };
  });

  boosted.sort((a, b) => b.finalScore - a.finalScore);
  return boosted;
}

export function confidenceLabel(
  score: number,
): "Strong match" | "Good match" | "Partial match" | "Weak match" {
  if (score >= 0.75) return "Strong match";
  if (score >= 0.5) return "Good match";
  if (score >= 0.25) return "Partial match";
  return "Weak match";
}
