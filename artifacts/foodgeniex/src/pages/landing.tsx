import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  useGetFeaturedRecipes, 
  useGetTrendingIngredients, 
  useGetRecipeStats, 
  useRecommendRecipes,
  useSearchIngredients,
  getSearchIngredientsQueryKey
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import type { Region, Dietary, RecommendFiltersDifficulty } from "@workspace/api-client-react";
import { X, Settings, ChefHat, Star, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { setCurrentRecommendations } from "./results";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function Landing() {
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [region, setRegion] = useState<Region | "">("");
  const [cuisine, setCuisine] = useState("");
  const [maxPrepTime, setMaxPrepTime] = useState([30]);
  const [dietary, setDietary] = useState<Dietary | "">("");
  const [difficulty, setDifficulty] = useState<RecommendFiltersDifficulty | "">("");
  const [popoverOpen, setPopoverOpen] = useState(false);
  
  const debouncedSearch = useDebounce(inputVal, 300);

  const { data: searchResults } = useSearchIngredients(
    { q: debouncedSearch },
    { query: { enabled: debouncedSearch.length > 1, queryKey: getSearchIngredientsQueryKey({ q: debouncedSearch }) } }
  );

  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const recommend = useRecommendRecipes();
  const { data: featured } = useGetFeaturedRecipes();
  const { data: trending } = useGetTrendingIngredients();
  const { data: stats } = useGetRecipeStats();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputVal.trim()) {
      addIngredient(inputVal.trim());
      setPopoverOpen(false);
    }
  };

  const removeIngredient = (ing: string) => {
    setIngredients(ingredients.filter(i => i !== ing));
  };

  const addIngredient = (ing: string) => {
    if (!ingredients.includes(ing)) {
      setIngredients([...ingredients, ing]);
    }
    setInputVal("");
    setPopoverOpen(false);
  };

  const handleSubmit = () => {
    if (ingredients.length === 0) return;
    recommend.mutate({
      data: {
        ingredients,
        region: region || undefined,
        cuisinePreference: cuisine || undefined,
        filters: {
          maxPrepTime: maxPrepTime[0],
          dietary: dietary || undefined,
          difficulty: difficulty || undefined
        }
      }
    }, {
      onSuccess: (data) => {
        if (data.correctedIngredients?.length > 0) {
          toast({
            title: "Ingredients corrected",
            description: `We corrected: ${data.correctedIngredients.map(c => `${c.raw} → ${c.corrected}`).join(", ")}`,
          });
        }
        setCurrentRecommendations(data);
        setLocation("/results");
      },
      onError: (err) => {
        toast({
          title: "Error",
          description: "Could not fetch recipes. Please try again.",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#FFFDF5]">
      {/* Top Nav */}
      <div className="flex justify-end p-4">
        <Link href="/profile">
          <Button variant="ghost" size="icon" className="rounded-full text-[#4A3FA0]">
            <Settings className="w-6 h-6" />
          </Button>
        </Link>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 md:py-16">
        <h1 className="text-5xl md:text-7xl font-bold text-center text-[#4A3FA0] mb-8 leading-tight">
          What's in your <span className="text-[#E8402A]">kitchen?</span>
        </h1>
        
        <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-xl border border-[#E8E0D0] relative overflow-hidden">
          <div className="flex flex-wrap gap-2 mb-4">
            {ingredients.map((ing, i) => {
              const colors = ["bg-[#E8402A]", "bg-[#3D8B37]", "bg-[#F5A623]"];
              const color = colors[i % colors.length];
              return (
                <Badge key={ing} className={`${color} text-white px-4 py-2 rounded-full text-lg flex items-center gap-2 animate-in zoom-in duration-200`}>
                  {ing}
                  <X className="w-4 h-4 cursor-pointer hover:bg-white/20 rounded-full transition-colors" onClick={() => removeIngredient(ing)} />
                </Badge>
              );
            })}
          </div>

          <Popover open={popoverOpen && debouncedSearch.length > 1} onOpenChange={setPopoverOpen}>
            <PopoverTrigger asChild>
              <div className="relative">
                <Input 
                  value={inputVal}
                  onChange={(e) => {
                    setInputVal(e.target.value);
                    if (e.target.value.length > 1) setPopoverOpen(true);
                    else setPopoverOpen(false);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={ingredients.length === 0 ? "Type 'tomatoes', 'chicken', 'rice'..." : "Add another ingredient..."}
                  className="text-xl md:text-2xl py-8 px-6 rounded-2xl border-2 border-[#E8E0D0] focus-visible:ring-[#F5A623] mb-6 placeholder:text-[#5A5A5A]/50 w-full"
                />
                <Search className="absolute right-6 top-1/2 -translate-y-1/2 text-[#E8E0D0] w-6 h-6" />
              </div>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start" sideOffset={8}>
              {searchResults?.suggestions && searchResults.suggestions.length > 0 ? (
                <div className="flex flex-col py-2">
                  {searchResults.suggestions.map((sugg) => (
                    <button
                      key={sugg.name}
                      className="px-4 py-3 text-left hover:bg-[#FFFDF5] hover:text-[#4A3FA0] transition-colors"
                      onClick={() => addIngredient(sugg.name)}
                    >
                      <span className="font-semibold">{sugg.name}</span>
                      {sugg.category && <span className="ml-2 text-xs text-[#5A5A5A] uppercase">{sugg.category}</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-3 text-[#5A5A5A]">No suggestions found. Press Enter to add anyway.</div>
              )}
            </PopoverContent>
          </Popover>

          <Accordion type="single" collapsible className="w-full mb-8">
            <AccordionItem value="filters" className="border-none">
              <AccordionTrigger className="text-[#5A5A5A] hover:text-[#4A3FA0] justify-center gap-2 text-lg">
                Tune your preferences
              </AccordionTrigger>
              <AccordionContent className="p-4 bg-[#FFFDF5] rounded-2xl border border-[#E8E0D0] mt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label className="text-[#1A1A1A] font-bold">Region</Label>
                    <Select value={region} onValueChange={(val) => setRegion(val as Region)}>
                      <SelectTrigger className="w-full border-[#E8E0D0] bg-white">
                        <SelectValue placeholder="Any Region" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Global">Any Region</SelectItem>
                        <SelectItem value="North India">North India</SelectItem>
                        <SelectItem value="South India">South India</SelectItem>
                        <SelectItem value="Mediterranean">Mediterranean</SelectItem>
                        <SelectItem value="Mexican">Mexican</SelectItem>
                        <SelectItem value="Italian">Italian</SelectItem>
                        <SelectItem value="Thai">Thai</SelectItem>
                        <SelectItem value="Chinese">Chinese</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-[#1A1A1A] font-bold">Max Prep Time: {maxPrepTime[0]}m</Label>
                    <Slider 
                      value={maxPrepTime} 
                      onValueChange={setMaxPrepTime} 
                      max={120} 
                      step={5} 
                      className="py-4"
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <Label className="text-[#1A1A1A] font-bold">Dietary</Label>
                    <Select value={dietary} onValueChange={(val) => setDietary(val as Dietary)}>
                      <SelectTrigger className="w-full border-[#E8E0D0] bg-white">
                        <SelectValue placeholder="No restriction" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">No restriction</SelectItem>
                        <SelectItem value="vegetarian">Vegetarian</SelectItem>
                        <SelectItem value="vegan">Vegan</SelectItem>
                        <SelectItem value="non-veg">Non-veg</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[#1A1A1A] font-bold">Difficulty</Label>
                    <Select value={difficulty} onValueChange={(val) => setDifficulty(val as RecommendFiltersDifficulty)}>
                      <SelectTrigger className="w-full border-[#E8E0D0] bg-white">
                        <SelectValue placeholder="Any difficulty" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Any difficulty</SelectItem>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <div className="flex justify-center">
            <Button 
              size="lg" 
              className="bg-[#E8402A] hover:bg-[#E8402A]/90 text-white px-12 py-8 text-2xl font-bold rounded-full shadow-[0_8px_30px_rgb(232,64,42,0.3)] transition-all hover:-translate-y-1 w-full md:w-auto relative overflow-hidden group"
              onClick={handleSubmit}
              disabled={ingredients.length === 0 || recommend.isPending}
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
              {recommend.isPending ? "Cooking up ideas..." : "Find Recipes 🔍"}
            </Button>
          </div>
        </div>

        {/* Below the fold content */}
        <div className="mt-16 space-y-12">
          
          {/* Trending Ingredients */}
          {trending?.ingredients && trending.ingredients.length > 0 && (
            <div className="text-center">
              <h3 className="text-xl font-bold text-[#1A1A1A] mb-4">Trending in pantries right now</h3>
              <div className="flex flex-wrap justify-center gap-3">
                {trending.ingredients.slice(0, 10).map((ing) => (
                  <button 
                    key={ing.name}
                    onClick={() => addIngredient(ing.name)}
                    className="bg-white border border-[#E8E0D0] hover:border-[#F5A623] hover:text-[#F5A623] text-[#5A5A5A] px-4 py-2 rounded-full text-sm transition-colors shadow-sm"
                  >
                    + {ing.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stats Bar */}
          {stats && (
            <div className="bg-[#4A3FA0] text-white rounded-3xl p-8 shadow-lg text-center transform rotate-1 hover:rotate-0 transition-transform">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-4xl font-bold text-[#FFD93D]">{stats.totalRecipes}+</div>
                  <div className="text-sm font-semibold opacity-80 uppercase tracking-widest mt-1">Recipes</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-[#3D8B37]">{stats.totalIngredients}+</div>
                  <div className="text-sm font-semibold opacity-80 uppercase tracking-widest mt-1">Ingredients</div>
                </div>
                <div className="col-span-2 flex justify-center items-center gap-4 flex-wrap">
                  {stats.byCuisine.slice(0,3).map(c => (
                    <div key={c.cuisine} className="bg-white/10 px-4 py-2 rounded-xl flex flex-col items-center">
                      <span className="text-2xl">{c.emoji}</span>
                      <span className="text-xs font-bold mt-1">{c.count} {c.cuisine}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Featured Recipes */}
          {featured?.recipes && featured.recipes.length > 0 && (
            <div>
              <h3 className="text-2xl font-bold text-[#4A3FA0] mb-6 flex items-center gap-2">
                <Star className="text-[#F5A623]" fill="currentColor" /> Chef's Picks
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featured.recipes.slice(0, 3).map(recipe => (
                  <div key={recipe.id} className="bg-white rounded-2xl p-6 border border-[#E8E0D0] shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-5xl mb-4 text-center bg-[#FFFDF5] rounded-xl py-4">{recipe.imageEmoji}</div>
                    <h4 className="font-bold text-lg text-[#1A1A1A] mb-2 line-clamp-1">{recipe.title}</h4>
                    <div className="flex justify-between items-center text-sm text-[#5A5A5A]">
                      <span className="flex items-center"><ChefHat className="w-4 h-4 mr-1" /> {recipe.difficulty}</span>
                      <span>{recipe.prepTime}m</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}