import { useState } from "react";
import { Link } from "wouter";
import type { RecommendResponse, RecipeMatch } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, ChefHat, MapPin, X, ArrowDownAZ } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// We'll use a simple module-level store to pass the POST result to the results page
export let currentRecommendations: RecommendResponse | null = null;
export const setCurrentRecommendations = (rec: RecommendResponse | null) => {
  currentRecommendations = rec;
};

export default function ResultsPage() {
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeMatch | null>(null);
  const [sortOption, setSortOption] = useState<"match" | "prep" | "diff">("match");

  if (!currentRecommendations) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl text-[#4A3FA0] font-bold mb-4">No results found yet.</h2>
        <Link href="/">
          <Button className="bg-[#E8402A] hover:bg-[#E8402A]/90 text-white rounded-full">
            Go back to Kitchen
          </Button>
        </Link>
      </div>
    );
  }

  const { recipes, cacheHit, correctedIngredients } = currentRecommendations;

  const sortedRecipes = [...recipes].sort((a, b) => {
    if (sortOption === "prep") return a.prepTime - b.prepTime;
    if (sortOption === "diff") {
      const diffScore = { easy: 1, medium: 2, hard: 3 };
      return (diffScore[a.difficulty] || 0) - (diffScore[b.difficulty] || 0);
    }
    return b.matchScore - a.matchScore; // default match
  });

  return (
    <div className="min-h-screen bg-[#FFFDF5] p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
          <Link href="/">
            <Button variant="outline" className="rounded-full border-[#E8E0D0] text-[#1A1A1A] bg-white">
              <ArrowLeft className="w-4 h-4 mr-2" /> Search again
            </Button>
          </Link>
          
          <h1 className="text-2xl md:text-3xl font-bold text-[#4A3FA0]">
            {recipes.length} recipes found for your kitchen
          </h1>

          <Badge variant="outline" className={`px-4 py-2 rounded-full text-sm ${cacheHit ? 'bg-[#FFD93D]/20 text-[#F5A623] border-[#FFD93D]' : 'bg-[#4A3FA0]/10 text-[#4A3FA0] border-[#4A3FA0]/20'}`}>
            {cacheHit ? "⚡ Instant result" : "🧠 AI computed"}
          </Badge>
        </div>

        {correctedIngredients && correctedIngredients.length > 0 && (
          <div className="bg-[#FFD93D]/20 text-[#5A5A5A] p-4 rounded-xl mb-6 border border-[#FFD93D]/50">
            <strong>Did you mean?</strong> We corrected: {correctedIngredients.map(c => `${c.raw} → ${c.corrected}`).join(", ")}
          </div>
        )}

        <div className="flex justify-end mb-6">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#5A5A5A]">Sort by:</span>
            <Select value={sortOption} onValueChange={(val: any) => setSortOption(val)}>
              <SelectTrigger className="w-[180px] bg-white border-[#E8E0D0] rounded-full">
                <SelectValue placeholder="Best Match" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="match">Best Match</SelectItem>
                <SelectItem value="prep">Prep Time</SelectItem>
                <SelectItem value="diff">Difficulty</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sortedRecipes.map(recipe => (
            <div key={recipe.id} className="bg-white rounded-2xl shadow-sm border border-[#E8E0D0] overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="p-6 flex-1">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-[#FFD93D]/30 flex items-center justify-center text-3xl shrink-0">
                    {recipe.imageEmoji || "🍳"}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-[#4A3FA0] mb-2">{recipe.title}</h2>
                    <div className="flex flex-wrap gap-2 text-sm">
                      <Badge variant="secondary" className="bg-gray-100 text-[#5A5A5A]"><Clock className="w-3 h-3 mr-1" /> {recipe.prepTime}m</Badge>
                      <Badge variant="secondary" className="bg-gray-100 text-[#5A5A5A]"><ChefHat className="w-3 h-3 mr-1" /> {recipe.difficulty}</Badge>
                      <Badge variant="secondary" className="bg-gray-100 text-[#5A5A5A]">{recipe.cuisineType}</Badge>
                    </div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex justify-between text-sm mb-1 font-bold">
                    <span className="text-[#3D8B37]">{recipe.confidenceLabel}</span>
                    <span className="text-[#F5A623]">{Math.round(recipe.matchScore * 100)}% match</span>
                  </div>
                  <Progress value={recipe.matchScore * 100} className="h-2 bg-[#F5A623]/20" indicatorClassName="bg-[#F5A623]" />
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-[#5A5A5A] font-semibold mb-1 uppercase tracking-wider">You have</p>
                    <div className="flex flex-wrap gap-1">
                      {recipe.matchedIngredients.map(ing => (
                        <span key={ing} className="text-xs bg-[#3D8B37]/10 text-[#3D8B37] px-2 py-1 rounded-md">{ing}</span>
                      ))}
                    </div>
                  </div>
                  {recipe.missingIngredients.length > 0 && (
                    <div>
                      <p className="text-xs text-[#5A5A5A] font-semibold mb-1 uppercase tracking-wider">You need</p>
                      <div className="flex flex-wrap gap-1">
                        {recipe.missingIngredients.map(ing => (
                          <span key={ing} className="text-xs bg-[#F5A623]/10 text-[#F5A623] px-2 py-1 rounded-md">{ing}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-4 border-t border-[#E8E0D0] bg-gray-50">
                <Button 
                  onClick={() => setSelectedRecipe(recipe)}
                  className="w-full bg-[#E8402A] hover:bg-[#E8402A]/90 text-white rounded-full"
                >
                  View Full Recipe →
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedRecipe && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col animate-in slide-in-from-bottom-full duration-300">
          <div className="bg-[#4A3FA0] text-white p-6 pb-12 relative">
            <button 
              onClick={() => setSelectedRecipe(null)}
              className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/30 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="max-w-4xl mx-auto pt-8 flex items-center gap-6">
              <div className="text-7xl">{selectedRecipe.imageEmoji}</div>
              <div>
                <h2 className="text-3xl md:text-5xl font-bold mb-4">{selectedRecipe.title}</h2>
                <div className="flex flex-wrap gap-3">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm flex items-center"><Clock className="w-4 h-4 mr-1" /> {selectedRecipe.prepTime} mins</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm flex items-center"><ChefHat className="w-4 h-4 mr-1" /> {selectedRecipe.difficulty}</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm flex items-center"><MapPin className="w-4 h-4 mr-1" /> {selectedRecipe.regionTag}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 -mt-8 relative z-10">
              <div className="md:col-span-1 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#E8E0D0]">
                  <div className="flex items-center justify-center mb-4">
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#E8E0D0" strokeWidth="10" />
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#3D8B37" strokeWidth="10" strokeDasharray={`${selectedRecipe.matchScore * 283} 283`} />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-bold text-[#1A1A1A]">{Math.round(selectedRecipe.matchScore * 100)}%</span>
                        <span className="text-[10px] text-[#5A5A5A] uppercase font-bold">Match</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <h3 className="font-bold text-[#1A1A1A] mb-3 border-b border-[#E8E0D0] pb-2">You have ✅</h3>
                    <ul className="space-y-2">
                      {selectedRecipe.matchedIngredients.map(ing => (
                        <li key={ing} className="flex items-center text-sm text-[#3D8B37]">
                          <div className="w-2 h-2 rounded-full bg-[#3D8B37] mr-2" /> {ing}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#1A1A1A] mb-3 border-b border-[#E8E0D0] pb-2">You need ⚠️</h3>
                    <ul className="space-y-2">
                      {selectedRecipe.missingIngredients.map(ing => (
                        <li key={ing} className="flex items-center text-sm text-[#F5A623]">
                          <div className="w-2 h-2 rounded-full bg-[#F5A623] mr-2" /> {ing}
                        </li>
                      ))}
                      {selectedRecipe.missingIngredients.length === 0 && (
                        <li className="text-sm text-[#5A5A5A] italic">Nothing! Ready to cook.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-[#E8E0D0]">
                  <h3 className="text-2xl font-bold text-[#4A3FA0] mb-6">Instructions</h3>
                  <div className="space-y-6">
                    {selectedRecipe.instructions.map((step, idx) => (
                      <div key={idx} className="flex gap-4">
                        <div className="w-8 h-8 shrink-0 rounded-full bg-[#F5A623] text-white flex items-center justify-center font-bold">
                          {idx + 1}
                        </div>
                        <p className="text-[#1A1A1A] leading-relaxed pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}