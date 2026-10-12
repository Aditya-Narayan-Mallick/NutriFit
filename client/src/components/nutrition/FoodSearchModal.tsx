import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Plus, 
  X, 
  Flame, 
  PenTool, 
  ChevronDown, 
  ChevronUp, 
  Calculator, 
  AlertCircle, 
  Bookmark, 
  Trash2, 
  Check
} from 'lucide-react';
import { nutritionService } from '../../services/nutritionService';
import { Food } from '../../types';

interface FoodSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealId: string;
  mealName: string;
  selectedDate: string;
  onSuccess: () => void;
}

interface ManualNutrientsState {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  sugar: string;
  sodium: string;
  potassium: string;
  calcium: string;
  iron: string;
  vitD: string;
  vitB12: string;
}

const initialManualNutrients: ManualNutrientsState = {
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  fiber: '',
  sugar: '',
  sodium: '',
  potassium: '',
  calcium: '',
  iron: '',
  vitD: '',
  vitB12: '',
};

export const FoodSearchModal: React.FC<FoodSearchModalProps> = ({
  isOpen,
  onClose,
  mealId,
  mealName,
  selectedDate,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'custom' | 'saved'>('search');

  // Search tab state
  const [searchTerm, setSearchTerm] = useState('');
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState<number>(100);
  const [unit, setUnit] = useState<string>('g');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingCatalogId, setSavingCatalogId] = useState<string | null>(null);
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  // Custom meal / manual entry tab state
  const [manualName, setManualName] = useState('');
  const [manualServingSize, setManualServingSize] = useState<number>(100);
  const [manualServingUnit, setManualServingUnit] = useState<string>('g');
  const [manualServingLabel, setManualServingLabel] = useState<string>('');
  const [manualNutrients, setManualNutrients] = useState<ManualNutrientsState>(initialManualNutrients);
  const [showMicros, setShowMicros] = useState(false);
  const [logPortionQuantity, setLogPortionQuantity] = useState<number>(100);
  const [manualError, setManualError] = useState<string | null>(null);

  // Saved meals tab state
  const [savedFoods, setSavedFoods] = useState<Food[]>([]);
  const [savedSearchTerm, setSavedSearchTerm] = useState('');
  const [selectedSavedFood, setSelectedSavedFood] = useState<Food | null>(null);
  const [savedQuantity, setSavedQuantity] = useState<number>(100);
  const [savedUnit, setSavedUnit] = useState<string>('g');
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [deletingSavedId, setDeletingSavedId] = useState<string | null>(null);

  const fetchSavedMeals = useCallback(async (query = '') => {
    setLoadingSaved(true);
    try {
      const res = await nutritionService.getSavedFoods(query);
      setSavedFoods(res.data || []);
      if (res.data && res.data.length > 0 && !selectedSavedFood) {
        setSelectedSavedFood(res.data[0]);
        setSavedQuantity(res.data[0].servingSizeG || 100);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSaved(false);
    }
  }, [selectedSavedFood]);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setFoods([]);
      setSelectedFood(null);
      setActiveTab('search');
      setManualName('');
      setManualNutrients(initialManualNutrients);
      setManualError(null);
      setSelectedSavedFood(null);
      setSavedSuccessMsg(null);
      return;
    }

    if (activeTab === 'search') {
      const fetchFoods = async () => {
        setLoading(true);
        try {
          const res = await nutritionService.searchFoods(searchTerm);
          setFoods(res.data);
          if (res.data.length > 0 && !selectedFood) {
            setSelectedFood(res.data[0]);
            setQuantity(res.data[0].servingSizeG || 100);
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      };

      const debounceTimer = setTimeout(fetchFoods, 200);
      return () => clearTimeout(debounceTimer);
    }

    if (activeTab === 'saved') {
      const timer = setTimeout(() => {
        fetchSavedMeals(savedSearchTerm);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [searchTerm, isOpen, activeTab, savedSearchTerm, fetchSavedMeals]);

  if (!isOpen) return null;

  const handleSelectFood = (food: Food) => {
    setSelectedFood(food);
    setQuantity(food.servingSizeG || 100);
  };

  const handleSelectSavedFood = (food: Food) => {
    setSelectedSavedFood(food);
    setSavedQuantity(food.servingSizeG || 100);
  };

  const handleLogSearchFood = async () => {
    if (!selectedFood || !mealId) return;
    setSubmitting(true);
    try {
      await nutritionService.logMealItem(selectedDate, mealId, selectedFood.id, quantity, unit);
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogSavedFood = async () => {
    if (!selectedSavedFood || !mealId) return;
    setSubmitting(true);
    try {
      await nutritionService.logMealItem(selectedDate, mealId, selectedSavedFood.id, savedQuantity, savedUnit);
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveToSavedMeals = async (e: React.MouseEvent, food: Food) => {
    e.stopPropagation();
    setSavingCatalogId(food.id);
    setSavedSuccessMsg(null);
    try {
      await nutritionService.saveCatalogFood(food.id);
      setSavedSuccessMsg(`"${food.name}" saved to your Saved Meals!`);
      setTimeout(() => setSavedSuccessMsg(null), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCatalogId(null);
    }
  };

  const handleDeleteSavedMeal = async (e: React.MouseEvent, foodId: string) => {
    e.stopPropagation();
    setDeletingSavedId(foodId);
    try {
      await nutritionService.deleteSavedFood(foodId);
      setSavedFoods(prev => prev.filter(f => f.id !== foodId));
      if (selectedSavedFood?.id === foodId) {
        setSelectedSavedFood(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingSavedId(null);
    }
  };

  const handleSwitchToCustom = (prefillName?: string) => {
    if (prefillName) {
      setManualName(prefillName);
    }
    setActiveTab('custom');
    setManualError(null);
  };

  const handleAutoCalcCalories = () => {
    const p = parseFloat(manualNutrients.protein) || 0;
    const c = parseFloat(manualNutrients.carbs) || 0;
    const f = parseFloat(manualNutrients.fat) || 0;
    const computedKcal = Math.round(p * 4 + c * 4 + f * 9);
    setManualNutrients(prev => ({
      ...prev,
      calories: computedKcal > 0 ? computedKcal.toString() : prev.calories,
    }));
  };

  const handleManualNutrientChange = (field: keyof ManualNutrientsState, value: string) => {
    setManualNutrients(prev => ({ ...prev, [field]: value }));
  };

  const handleCreateAndLogManualFood = async () => {
    if (!manualName.trim()) {
      setManualError('Please provide a food name (at least 2 characters).');
      return;
    }
    if (manualName.trim().length < 2) {
      setManualError('Food name must be at least 2 characters long.');
      return;
    }

    const calVal = parseFloat(manualNutrients.calories);
    if (isNaN(calVal) || calVal < 0) {
      setManualError('Please provide a valid calorie value (e.g., 150).');
      return;
    }

    setSubmitting(true);
    setManualError(null);

    try {
      const nutrientList: Array<{ nutrientCode: string; amount: number }> = [
        { nutrientCode: 'CALORIES', amount: calVal },
      ];

      const pVal = parseFloat(manualNutrients.protein);
      if (!isNaN(pVal) && pVal >= 0) nutrientList.push({ nutrientCode: 'PROTEIN', amount: pVal });

      const cVal = parseFloat(manualNutrients.carbs);
      if (!isNaN(cVal) && cVal >= 0) nutrientList.push({ nutrientCode: 'CARBS', amount: cVal });

      const fVal = parseFloat(manualNutrients.fat);
      if (!isNaN(fVal) && fVal >= 0) nutrientList.push({ nutrientCode: 'FAT', amount: fVal });

      const fibVal = parseFloat(manualNutrients.fiber);
      if (!isNaN(fibVal) && fibVal >= 0) nutrientList.push({ nutrientCode: 'FIBER', amount: fibVal });

      const sugVal = parseFloat(manualNutrients.sugar);
      if (!isNaN(sugVal) && sugVal >= 0) nutrientList.push({ nutrientCode: 'SUGAR', amount: sugVal });

      const sodVal = parseFloat(manualNutrients.sodium);
      if (!isNaN(sodVal) && sodVal >= 0) nutrientList.push({ nutrientCode: 'SODIUM', amount: sodVal });

      const potVal = parseFloat(manualNutrients.potassium);
      if (!isNaN(potVal) && potVal >= 0) nutrientList.push({ nutrientCode: 'POTASSIUM', amount: potVal });

      const calcmVal = parseFloat(manualNutrients.calcium);
      if (!isNaN(calcmVal) && calcmVal >= 0) nutrientList.push({ nutrientCode: 'CALCIUM', amount: calcmVal });

      const ironVal = parseFloat(manualNutrients.iron);
      if (!isNaN(ironVal) && ironVal >= 0) nutrientList.push({ nutrientCode: 'IRON', amount: ironVal });

      const vitDVal = parseFloat(manualNutrients.vitD);
      if (!isNaN(vitDVal) && vitDVal >= 0) nutrientList.push({ nutrientCode: 'VIT_D', amount: vitDVal });

      const vitB12Val = parseFloat(manualNutrients.vitB12);
      if (!isNaN(vitB12Val) && vitB12Val >= 0) nutrientList.push({ nutrientCode: 'VIT_B12', amount: vitB12Val });

      const servingLabel = manualServingLabel.trim() || `${manualServingSize}${manualServingUnit}`;

      const createRes = await nutritionService.createCustomFood({
        name: manualName.trim(),
        type: 'FOOD',
        servingSizeG: manualServingSize || 100,
        servingLabel,
        nutrients: nutrientList,
      });

      const newFoodId = createRes?.food?.id;
      if (!newFoodId) {
        throw new Error('Failed to retrieve created food ID');
      }

      const portionToLog = logPortionQuantity > 0 ? logPortionQuantity : (manualServingSize || 100);
      await nutritionService.logMealItem(selectedDate, mealId, newFoodId, portionToLog, manualServingUnit);

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setManualError(err?.response?.data?.error || err?.message || 'Failed to save and log custom meal.');
    } finally {
      setSubmitting(false);
    }
  };

  // Preview macros for Search tab
  const searchRatio = selectedFood ? quantity / (selectedFood.servingSizeG || 100) : 1;
  const searchCal = Math.round((selectedFood?.nutrients.find(n => n.code === 'CALORIES')?.amount || 0) * searchRatio);
  const searchProt = Math.round((selectedFood?.nutrients.find(n => n.code === 'PROTEIN')?.amount || 0) * searchRatio * 10) / 10;
  const searchCarbs = Math.round((selectedFood?.nutrients.find(n => n.code === 'CARBS')?.amount || 0) * searchRatio * 10) / 10;
  const searchFat = Math.round((selectedFood?.nutrients.find(n => n.code === 'FAT')?.amount || 0) * searchRatio * 10) / 10;

  // Preview macros for Custom Meal tab
  const manualBaseCal = parseFloat(manualNutrients.calories) || 0;
  const manualBaseProt = parseFloat(manualNutrients.protein) || 0;
  const manualBaseCarbs = parseFloat(manualNutrients.carbs) || 0;
  const manualBaseFat = parseFloat(manualNutrients.fat) || 0;
  const manualRatio = (manualServingSize > 0 && logPortionQuantity > 0) ? (logPortionQuantity / manualServingSize) : 1;
  const manualLoggedCal = Math.round(manualBaseCal * manualRatio);
  const manualLoggedProt = Math.round(manualBaseProt * manualRatio * 10) / 10;
  const manualLoggedCarbs = Math.round(manualBaseCarbs * manualRatio * 10) / 10;
  const manualLoggedFat = Math.round(manualBaseFat * manualRatio * 10) / 10;

  // Preview macros for Saved Meal tab
  const savedRatio = selectedSavedFood ? savedQuantity / (selectedSavedFood.servingSizeG || 100) : 1;
  const savedCal = Math.round((selectedSavedFood?.nutrients.find(n => n.code === 'CALORIES')?.amount || 0) * savedRatio);
  const savedProt = Math.round((selectedSavedFood?.nutrients.find(n => n.code === 'PROTEIN')?.amount || 0) * savedRatio * 10) / 10;
  const savedCarbs = Math.round((selectedSavedFood?.nutrients.find(n => n.code === 'CARBS')?.amount || 0) * savedRatio * 10) / 10;
  const savedFat = Math.round((selectedSavedFood?.nutrients.find(n => n.code === 'FAT')?.amount || 0) * savedRatio * 10) / 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 text-content-primary relative max-h-[92vh] flex flex-col">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pr-8">
          <div className="flex items-center space-x-2">
            <Flame className="w-5 h-5 text-energy" />
            <h2 className="text-xl font-bold">Add Food to {mealName}</h2>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            Search verified catalog, create a custom meal, or pick from your saved meals.
          </p>
        </div>

        {/* 3 Section Tabs: Search, Custom Meal, Saved Meal */}
        <div className="grid grid-cols-3 p-1 bg-app-bg rounded-xl border border-border-subtle text-xs font-semibold">
          <button
            onClick={() => setActiveTab('search')}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'search'
                ? 'bg-app-surface text-energy shadow-sm border border-border-active'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="capitalize font-bold">Search</span>
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'custom'
                ? 'bg-app-surface text-energy shadow-sm border border-border-active'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="capitalize font-bold">Custom Meal</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('saved');
              fetchSavedMeals();
            }}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'saved'
                ? 'bg-app-surface text-energy shadow-sm border border-border-active'
                : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span className="capitalize font-bold">Saved Meal</span>
          </button>
        </div>

        {/* Success Alert Toast */}
        {savedSuccessMsg && (
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center space-x-2 text-xs text-emerald-400 animate-in fade-in">
            <Check className="w-4 h-4 flex-shrink-0" />
            <span>{savedSuccessMsg}</span>
          </div>
        )}

        {/* ---------------- SECTION 1: SEARCH ---------------- */}
        {activeTab === 'search' && (
          <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-content-tertiary absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search whole eggs, chicken breast, oats, whey..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-app-bg border border-border-subtle rounded-xl pl-10 pr-4 py-2.5 text-sm text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/50"
                autoFocus
              />
            </div>

            {/* Quick custom meal shortcut banner */}
            <div className="bg-app-bg/80 border border-dashed border-border-subtle rounded-xl px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-content-secondary text-[11px]">
                Not in the database? Create a custom meal with exact nutrients:
              </span>
              <button
                onClick={() => handleSwitchToCustom(searchTerm.trim())}
                className="flex items-center space-x-1 font-bold text-energy hover:underline ml-2 whitespace-nowrap text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Meal</span>
              </button>
            </div>

            {/* Two-column layout: Search Results & Serving Calculator */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 overflow-hidden">
              {/* Results List */}
              <div className="space-y-2 overflow-y-auto max-h-[300px] pr-1">
                {loading ? (
                  <div className="text-xs text-content-tertiary text-center py-8">Searching database...</div>
                ) : foods.length === 0 ? (
                  <div className="p-6 bg-app-bg rounded-xl border border-dashed border-border-subtle text-center space-y-2">
                    <div className="text-xs text-content-secondary">
                      {searchTerm ? `No database results for "${searchTerm}"` : 'Type in a food to search'}
                    </div>
                    {searchTerm && (
                      <button
                        onClick={() => handleSwitchToCustom(searchTerm.trim())}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-energy/10 text-energy border border-energy/20 text-xs font-bold hover:bg-energy/20 transition-colors"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Create "{searchTerm}" as Custom Meal</span>
                      </button>
                    )}
                  </div>
                ) : (
                  foods.map((food) => {
                    const isSel = selectedFood?.id === food.id;
                    const calNut = food.nutrients.find(n => n.code === 'CALORIES')?.amount || 0;
                    const pNut = food.nutrients.find(n => n.code === 'PROTEIN')?.amount || 0;
                    const isSaving = savingCatalogId === food.id;

                    return (
                      <div
                        key={food.id}
                        onClick={() => handleSelectFood(food)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                          isSel 
                            ? 'bg-app-surface-elev border-energy ring-1 ring-energy/30' 
                            : 'bg-app-bg/50 border-border-subtle hover:border-border-active'
                        }`}
                      >
                        <div className="pr-2 min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <span className="text-xs font-bold text-content-primary truncate">{food.name}</span>
                            {food.isCustom && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-energy/10 text-energy font-semibold border border-energy/20">
                                Custom
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-content-secondary mt-0.5 truncate">
                            {food.servingLabel || `${food.servingSizeG}g`} • {food.source || 'Verified'}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <div className="text-right">
                            <div className="text-xs font-bold text-energy tabular-nums">{calNut} kcal</div>
                            <div className="text-[10px] text-protein tabular-nums">{pNut}g P</div>
                          </div>
                          <button
                            type="button"
                            title="Save to Saved Meals for quick 1-click access"
                            onClick={(e) => handleSaveToSavedMeals(e, food)}
                            disabled={isSaving}
                            className="p-1.5 rounded-lg bg-app-surface border border-border-subtle text-content-tertiary hover:text-energy hover:border-energy/40 transition-colors"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Details & Portion Adjuster */}
              {selectedFood ? (
                <div className="bg-app-bg rounded-xl p-4 border border-border-subtle flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-content-secondary">Portion Size</span>
                      <span className="text-[10px] text-content-tertiary">{selectedFood.name}</span>
                    </div>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="number"
                        min="1"
                        max="2000"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                        className="w-24 bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-sm font-bold text-content-primary focus:outline-none focus:border-energy"
                      />
                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-xs text-content-secondary focus:outline-none"
                      >
                        <option value="g">grams (g)</option>
                        <option value="ml">milliliters (ml)</option>
                        <option value="serving">serving</option>
                        <option value="scoop">scoop</option>
                        <option value="piece">piece</option>
                      </select>
                    </div>

                    {/* Macro Summary Preview */}
                    <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Calories</div>
                        <div className="text-sm font-bold text-energy mt-0.5 tabular-nums">{searchCal}</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Protein</div>
                        <div className="text-sm font-bold text-protein mt-0.5 tabular-nums">{searchProt}g</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Carbs</div>
                        <div className="text-sm font-bold text-amber-400 mt-0.5 tabular-nums">{searchCarbs}g</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Fat</div>
                        <div className="text-sm font-bold text-purple-400 mt-0.5 tabular-nums">{searchFat}g</div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleLogSearchFood}
                    disabled={submitting}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{submitting ? 'Logging...' : `Add to ${mealName}`}</span>
                  </button>
                </div>
              ) : (
                <div className="bg-app-bg rounded-xl p-4 border border-border-subtle flex items-center justify-center text-xs text-content-tertiary">
                  Select an item to adjust portion and view macros
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------- SECTION 2: CUSTOM MEAL ---------------- */}
        {activeTab === 'custom' && (
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {manualError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center space-x-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{manualError}</span>
              </div>
            )}

            {/* Food Name & Base Serving */}
            <div className="bg-app-bg p-4 rounded-xl border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-content-primary">Custom Meal Name <span className="text-red-400">*</span></label>
                <span className="text-[10px] text-content-tertiary">e.g., Homemade Almond Shake, Paneer Bhurji Wrap</span>
              </div>
              <input
                type="text"
                placeholder="Enter meal or food name..."
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="w-full bg-app-surface border border-border-subtle rounded-xl px-3 py-2 text-sm text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/50"
                autoFocus
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] font-semibold text-content-secondary">Base Serving Size</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <input
                      type="number"
                      min="1"
                      value={manualServingSize}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value));
                        setManualServingSize(val);
                        setLogPortionQuantity(val);
                      }}
                      className="w-24 bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                    />
                    <select
                      value={manualServingUnit}
                      onChange={(e) => setManualServingUnit(e.target.value)}
                      className="bg-app-surface border border-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-content-secondary focus:outline-none"
                    >
                      <option value="g">grams (g)</option>
                      <option value="ml">milliliters (ml)</option>
                      <option value="serving">serving</option>
                      <option value="scoop">scoop</option>
                      <option value="piece">piece</option>
                      <option value="oz">oz</option>
                      <option value="cup">cup</option>
                      <option value="tbsp">tbsp</option>
                      <option value="bowl">bowl</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-content-secondary">Serving Description (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 bowl (150g) or 2 scoops"
                    value={manualServingLabel}
                    onChange={(e) => setManualServingLabel(e.target.value)}
                    className="w-full bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-xs text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Core Macronutrients (Per Base Serving) */}
            <div className="bg-app-bg p-4 rounded-xl border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-content-primary">Nutrition Breakdown</span>
                  <span className="text-[10px] text-content-secondary">(Per Base Serving)</span>
                </div>
                <button
                  type="button"
                  onClick={handleAutoCalcCalories}
                  className="flex items-center space-x-1 text-[11px] font-semibold text-energy hover:underline"
                  title="Compute calories based on 4kcal/g protein, 4kcal/g carb, 9kcal/g fat"
                >
                  <Calculator className="w-3 h-3" />
                  <span>Auto-calc Calories</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Calories */}
                <div className="bg-app-surface p-2.5 rounded-xl border border-border-subtle focus-within:border-energy">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-energy">Calories <span className="text-red-400">*</span></span>
                    <span className="text-[10px] text-content-tertiary">kcal</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={manualNutrients.calories}
                    onChange={(e) => handleManualNutrientChange('calories', e.target.value)}
                    className="w-full bg-transparent text-base font-bold text-energy outline-none mt-1 tabular-nums"
                  />
                </div>

                {/* Protein */}
                <div className="bg-app-surface p-2.5 rounded-xl border border-border-subtle focus-within:border-protein">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-protein">Protein</span>
                    <span className="text-[10px] text-content-tertiary">g</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="0"
                    value={manualNutrients.protein}
                    onChange={(e) => handleManualNutrientChange('protein', e.target.value)}
                    className="w-full bg-transparent text-base font-bold text-protein outline-none mt-1 tabular-nums"
                  />
                </div>

                {/* Carbs */}
                <div className="bg-app-surface p-2.5 rounded-xl border border-border-subtle focus-within:border-amber-400">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-400">Carbs</span>
                    <span className="text-[10px] text-content-tertiary">g</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="0"
                    value={manualNutrients.carbs}
                    onChange={(e) => handleManualNutrientChange('carbs', e.target.value)}
                    className="w-full bg-transparent text-base font-bold text-amber-400 outline-none mt-1 tabular-nums"
                  />
                </div>

                {/* Fat */}
                <div className="bg-app-surface p-2.5 rounded-xl border border-border-subtle focus-within:border-purple-400">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-purple-400">Fat</span>
                    <span className="text-[10px] text-content-tertiary">g</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="0"
                    value={manualNutrients.fat}
                    onChange={(e) => handleManualNutrientChange('fat', e.target.value)}
                    className="w-full bg-transparent text-base font-bold text-purple-400 outline-none mt-1 tabular-nums"
                  />
                </div>
              </div>

              {/* Optional Micronutrients Section */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowMicros(!showMicros)}
                  className="flex items-center space-x-1.5 text-xs text-content-secondary hover:text-content-primary font-semibold transition-colors"
                >
                  {showMicros ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{showMicros ? 'Hide Micronutrients & Minerals' : '+ Add Fiber, Sugar, Minerals & Vitamins (Optional)'}</span>
                </button>

                {showMicros && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 pt-3 border-t border-border-subtle">
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Dietary Fiber (g)</div>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={manualNutrients.fiber}
                        onChange={(e) => handleManualNutrientChange('fiber', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Total Sugars (g)</div>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={manualNutrients.sugar}
                        onChange={(e) => handleManualNutrientChange('sugar', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Sodium (mg)</div>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={manualNutrients.sodium}
                        onChange={(e) => handleManualNutrientChange('sodium', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Potassium (mg)</div>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={manualNutrients.potassium}
                        onChange={(e) => handleManualNutrientChange('potassium', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Calcium (mg)</div>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={manualNutrients.calcium}
                        onChange={(e) => handleManualNutrientChange('calcium', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Iron (mg)</div>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={manualNutrients.iron}
                        onChange={(e) => handleManualNutrientChange('iron', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Vitamin D (IU)</div>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={manualNutrients.vitD}
                        onChange={(e) => handleManualNutrientChange('vitD', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                    <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                      <div className="text-[10px] text-content-secondary">Vitamin B12 (mcg)</div>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        placeholder="0"
                        value={manualNutrients.vitB12}
                        onChange={(e) => handleManualNutrientChange('vitB12', e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-content-primary outline-none mt-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Log Portion & Instant Calculation Card */}
            <div className="bg-app-bg p-4 rounded-xl border border-border-subtle space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-content-primary">Portion to Log in {mealName}</span>
                  <div className="text-[10px] text-content-secondary">Adjust quantity if eating more/less than base serving</div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min="1"
                    value={logPortionQuantity}
                    onChange={(e) => setLogPortionQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-24 bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                  />
                  <span className="text-xs text-content-secondary font-semibold">{manualServingUnit}</span>
                </div>
              </div>

              {/* Live Logged Summary Preview */}
              <div className="grid grid-cols-4 gap-2 text-center pt-1">
                <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                  <div className="text-[10px] text-content-secondary">Log Calories</div>
                  <div className="text-sm font-bold text-energy mt-0.5 tabular-nums">{manualLoggedCal} kcal</div>
                </div>
                <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                  <div className="text-[10px] text-content-secondary">Log Protein</div>
                  <div className="text-sm font-bold text-protein mt-0.5 tabular-nums">{manualLoggedProt}g</div>
                </div>
                <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                  <div className="text-[10px] text-content-secondary">Log Carbs</div>
                  <div className="text-sm font-bold text-amber-400 mt-0.5 tabular-nums">{manualLoggedCarbs}g</div>
                </div>
                <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                  <div className="text-[10px] text-content-secondary">Log Fat</div>
                  <div className="text-sm font-bold text-purple-400 mt-0.5 tabular-nums">{manualLoggedFat}g</div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className="px-4 py-2.5 rounded-xl bg-app-bg border border-border-subtle text-xs font-semibold text-content-secondary hover:text-content-primary hover:border-border-active transition-all"
              >
                Back to Search
              </button>
              <button
                type="button"
                onClick={handleCreateAndLogManualFood}
                disabled={submitting || !manualName.trim() || !manualNutrients.calories}
                className="flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Saving Custom Meal...' : `Save & Add to ${mealName}`}</span>
              </button>
            </div>
          </div>
        )}

        {/* ---------------- SECTION 3: SAVED MEAL ---------------- */}
        {activeTab === 'saved' && (
          <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
            {/* Search within Saved Meals */}
            <div className="relative">
              <Search className="w-4 h-4 text-content-tertiary absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search your saved meals and custom foods..."
                value={savedSearchTerm}
                onChange={(e) => setSavedSearchTerm(e.target.value)}
                className="w-full bg-app-bg border border-border-subtle rounded-xl pl-10 pr-4 py-2.5 text-sm text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/50"
              />
            </div>

            {/* Two-column layout: Saved Foods List & Portion Adjuster */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 overflow-hidden">
              {/* Saved Foods List */}
              <div className="space-y-2 overflow-y-auto max-h-[300px] pr-1">
                {loadingSaved ? (
                  <div className="text-xs text-content-tertiary text-center py-8">Loading saved meals...</div>
                ) : savedFoods.length === 0 ? (
                  <div className="p-6 bg-app-bg rounded-xl border border-dashed border-border-subtle text-center space-y-3">
                    <div className="w-10 h-10 rounded-full bg-energy/10 text-energy flex items-center justify-center mx-auto">
                      <Bookmark className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-content-primary">No saved meals yet</div>
                      <p className="text-[11px] text-content-secondary mt-1">
                        Create custom meals or bookmark any item in "Search" to access them here instantly.
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab('custom')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create a Custom Meal</span>
                    </button>
                  </div>
                ) : (
                  savedFoods.map((food) => {
                    const isSel = selectedSavedFood?.id === food.id;
                    const calNut = food.nutrients.find(n => n.code === 'CALORIES')?.amount || 0;
                    const pNut = food.nutrients.find(n => n.code === 'PROTEIN')?.amount || 0;
                    const isDeleting = deletingSavedId === food.id;

                    return (
                      <div
                        key={food.id}
                        onClick={() => handleSelectSavedFood(food)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                          isSel 
                            ? 'bg-app-surface-elev border-energy ring-1 ring-energy/30' 
                            : 'bg-app-bg/50 border-border-subtle hover:border-border-active'
                        }`}
                      >
                        <div className="pr-2 min-w-0">
                          <div className="flex items-center space-x-1.5">
                            <span className="text-xs font-bold text-content-primary truncate">{food.name}</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-energy/10 text-energy font-semibold border border-energy/20">
                              {food.source?.includes('Saved') ? 'Saved' : 'Custom'}
                            </span>
                          </div>
                          <div className="text-[10px] text-content-secondary mt-0.5 truncate">
                            {food.servingLabel || `${food.servingSizeG}g`}
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <div className="text-right">
                            <div className="text-xs font-bold text-energy tabular-nums">{calNut} kcal</div>
                            <div className="text-[10px] text-protein tabular-nums">{pNut}g P</div>
                          </div>
                          <button
                            type="button"
                            title="Remove from Saved Meals"
                            onClick={(e) => handleDeleteSavedMeal(e, food.id)}
                            disabled={isDeleting}
                            className="p-1.5 rounded-lg bg-app-surface border border-border-subtle text-content-tertiary hover:text-red-400 hover:border-red-500/40 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Details & Portion Adjuster for Saved Meals */}
              {selectedSavedFood ? (
                <div className="bg-app-bg rounded-xl p-4 border border-border-subtle flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-content-secondary">Portion Size</span>
                      <span className="text-[10px] text-content-tertiary truncate max-w-[140px]">{selectedSavedFood.name}</span>
                    </div>
                    <div className="flex items-center space-x-2 mt-2">
                      <input
                        type="number"
                        min="1"
                        max="2000"
                        value={savedQuantity}
                        onChange={(e) => setSavedQuantity(Math.max(1, Number(e.target.value)))}
                        className="w-24 bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-sm font-bold text-content-primary focus:outline-none focus:border-energy"
                      />
                      <select
                        value={savedUnit}
                        onChange={(e) => setSavedUnit(e.target.value)}
                        className="bg-app-surface border border-border-subtle rounded-lg px-3 py-1.5 text-xs text-content-secondary focus:outline-none"
                      >
                        <option value="g">grams (g)</option>
                        <option value="ml">milliliters (ml)</option>
                        <option value="serving">serving</option>
                        <option value="scoop">scoop</option>
                        <option value="piece">piece</option>
                      </select>
                    </div>

                    {/* Macro Summary Preview */}
                    <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Calories</div>
                        <div className="text-sm font-bold text-energy mt-0.5 tabular-nums">{savedCal}</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Protein</div>
                        <div className="text-sm font-bold text-protein mt-0.5 tabular-nums">{savedProt}g</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Carbs</div>
                        <div className="text-sm font-bold text-amber-400 mt-0.5 tabular-nums">{savedCarbs}g</div>
                      </div>
                      <div className="bg-app-surface p-2 rounded-lg border border-border-subtle">
                        <div className="text-[10px] text-content-secondary">Fat</div>
                        <div className="text-sm font-bold text-purple-400 mt-0.5 tabular-nums">{savedFat}g</div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleLogSavedFood}
                    disabled={submitting}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{submitting ? 'Logging...' : `Add to ${mealName}`}</span>
                  </button>
                </div>
              ) : (
                <div className="bg-app-bg rounded-xl p-4 border border-border-subtle flex items-center justify-center text-xs text-content-tertiary text-center p-4">
                  Select a saved meal from the list to adjust portion and log
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


