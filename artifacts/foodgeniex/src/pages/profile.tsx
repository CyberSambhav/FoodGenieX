import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  useGetProfile, 
  useUpdateProfile 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Region, Dietary } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { X, ArrowLeft, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const { data: profile, isLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  
  const [region, setRegion] = useState<Region | "">("");
  const [dietary, setDietary] = useState<Dietary | "">("");
  const [cuisinePreference, setCuisinePreference] = useState("");
  const [savedIngredients, setSavedIngredients] = useState<string[]>([]);
  const [ingInput, setIngInput] = useState("");

  useEffect(() => {
    if (profile) {
      setRegion(profile.region || "");
      setDietary(profile.dietary || "");
      setCuisinePreference(profile.cuisinePreference || "");
      setSavedIngredients(profile.savedIngredients || []);
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate({
      data: {
        region: region || undefined,
        dietary: dietary || undefined,
        cuisinePreference: cuisinePreference || undefined,
        savedIngredients
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Profile Saved",
          description: "Your kitchen preferences have been updated.",
        });
      }
    });
  };

  const handleAddIngredient = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && ingInput.trim()) {
      if (!savedIngredients.includes(ingInput.trim())) {
        setSavedIngredients([...savedIngredients, ingInput.trim()]);
      }
      setIngInput("");
    }
  };

  const removeIngredient = (ing: string) => {
    setSavedIngredients(savedIngredients.filter(i => i !== ing));
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-[#FFFDF5] p-6">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-[#E8E0D0]">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-[#4A3FA0]">Your Kitchen Profile</h1>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <Label className="text-lg text-[#1A1A1A]">Preferred Region</Label>
            <Select value={region} onValueChange={(val) => setRegion(val as Region)}>
              <SelectTrigger className="w-full text-lg py-6 border-[#E8E0D0]">
                <SelectValue placeholder="Select a region..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="North India">North India</SelectItem>
                <SelectItem value="South India">South India</SelectItem>
                <SelectItem value="Mediterranean">Mediterranean</SelectItem>
                <SelectItem value="Mexican">Mexican</SelectItem>
                <SelectItem value="Chinese">Chinese</SelectItem>
                <SelectItem value="Italian">Italian</SelectItem>
                <SelectItem value="Thai">Thai</SelectItem>
                <SelectItem value="Global">Global</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-lg text-[#1A1A1A]">Dietary Preference</Label>
            <Select value={dietary} onValueChange={(val) => setDietary(val as Dietary)}>
              <SelectTrigger className="w-full text-lg py-6 border-[#E8E0D0]">
                <SelectValue placeholder="Select dietary preference..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">No preference</SelectItem>
                <SelectItem value="vegetarian">Vegetarian</SelectItem>
                <SelectItem value="vegan">Vegan</SelectItem>
                <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-lg text-[#1A1A1A]">Pantry Staples (Saved Ingredients)</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {savedIngredients.map(ing => (
                <Badge key={ing} className="bg-[#3D8B37] text-white px-3 py-1 rounded-full text-md">
                  {ing}
                  <X className="w-4 h-4 ml-2 cursor-pointer" onClick={() => removeIngredient(ing)} />
                </Badge>
              ))}
            </div>
            <Input 
              value={ingInput}
              onChange={(e) => setIngInput(e.target.value)}
              onKeyDown={handleAddIngredient}
              placeholder="Type staple ingredient and press Enter..."
              className="text-lg py-6 border-[#E8E0D0]"
            />
          </div>

          <Button 
            onClick={handleSave} 
            disabled={updateProfile.isPending}
            className="w-full bg-[#E8402A] hover:bg-[#E8402A]/90 text-white text-xl py-6 rounded-full mt-4"
          >
            {updateProfile.isPending ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </div>
    </div>
  );
}