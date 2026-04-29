export interface RecipeForScoring {
  id: number;
  ingredientNames: string[]; // canonical lowercase
}

export interface SimilarityResult {
  recipeId: number;
  jaccard: number;
  cosine: number;
  finalScore: number; // 0..1
  matched: string[];
  missing: string[];
}

const JACCARD_WEIGHT = 0.45;
const COSINE_WEIGHT = 0.55;

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersect = 0;
  for (const x of a) if (b.has(x)) intersect++;
  const union = a.size + b.size - intersect;
  return union === 0 ? 0 : intersect / union;
}

interface DocVector {
  vec: Map<string, number>;
  norm: number;
}

function tf(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tokens) counts.set(t, (counts.get(t) ?? 0) + 1);
  return counts;
}

function buildIdf(docs: string[][]): Map<string, number> {
  const df = new Map<string, number>();
  for (const doc of docs) {
    const seen = new Set<string>();
    for (const t of doc) {
      if (!seen.has(t)) {
        seen.add(t);
        df.set(t, (df.get(t) ?? 0) + 1);
      }
    }
  }
  const N = docs.length || 1;
  const idf = new Map<string, number>();
  for (const [t, count] of df.entries()) {
    idf.set(t, Math.log((N + 1) / (count + 1)) + 1);
  }
  return idf;
}

function vectorize(tokens: string[], idf: Map<string, number>): DocVector {
  const tfMap = tf(tokens);
  const vec = new Map<string, number>();
  let norm = 0;
  for (const [t, freq] of tfMap.entries()) {
    const w = freq * (idf.get(t) ?? 0);
    if (w !== 0) {
      vec.set(t, w);
      norm += w * w;
    }
  }
  return { vec, norm: Math.sqrt(norm) };
}

function cosineSim(a: DocVector, b: DocVector): number {
  if (a.norm === 0 || b.norm === 0) return 0;
  let dot = 0;
  const [smaller, larger] = a.vec.size <= b.vec.size ? [a.vec, b.vec] : [b.vec, a.vec];
  for (const [t, w] of smaller.entries()) {
    const wb = larger.get(t);
    if (wb !== undefined) dot += w * wb;
  }
  return dot / (a.norm * b.norm);
}

export function computeSimilarities(
  userIngredients: string[],
  recipes: RecipeForScoring[],
): SimilarityResult[] {
  const userSet = new Set(userIngredients);

  // Build TF-IDF over the recipe corpus + user query
  const docs: string[][] = [userIngredients, ...recipes.map((r) => r.ingredientNames)];
  const idf = buildIdf(docs);
  const userVec = vectorize(userIngredients, idf);

  const results: SimilarityResult[] = [];

  for (const recipe of recipes) {
    const recipeSet = new Set(recipe.ingredientNames);
    const j = jaccard(userSet, recipeSet);
    const recipeVec = vectorize(recipe.ingredientNames, idf);
    const c = cosineSim(userVec, recipeVec);

    const matched: string[] = [];
    const missing: string[] = [];
    for (const ing of recipe.ingredientNames) {
      if (userSet.has(ing)) matched.push(ing);
      else missing.push(ing);
    }

    const finalScore = JACCARD_WEIGHT * j + COSINE_WEIGHT * c;
    results.push({
      recipeId: recipe.id,
      jaccard: j,
      cosine: c,
      finalScore,
      matched,
      missing,
    });
  }

  results.sort((a, b) => b.finalScore - a.finalScore);
  return results;
}
