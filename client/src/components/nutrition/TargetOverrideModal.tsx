import React, { useState, useEffect, useMemo } from 'react';
import { 
  SlidersHorizontal, 
  X, 
  RotateCcw, 
  Check, 
  Sparkles, 
  Calculator, 
  Activity, 
  Target, 
  TrendingUp, 
  Flame, 
  Zap 
} from 'lucide-react';
import { nutritionService } from '../../services/nutritionService';
import { useAuthStore } from '../../store/authStore';

interface TargetOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTargets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  onSuccess: () => void;
}

type GoalOption = 'NOT_SET' | 'LEAN_MUSCLE' | 'BULK' | 'FAT_LOSS' | 'MAINTAIN';
type SexOption = 'MALE' | 'FEMALE' | 'OTHER';
type ActivityOption = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'VERY_ACTIVE' | 'ATHLETE';

export const TargetOverrideModal: React.FC<TargetOverrideModalProps> = ({
  isOpen,
  onClose,
  currentTargets,
  onSuccess,
}) => {
  const profile = useAuthStore((s) => s.profile);
  const saveProfile = useAuthStore((s) => s.saveProfile);

  // Targets state
  const [calories, setCalories] = useState(currentTargets.calories);
  const [protein, setProtein] = useState(currentTargets.protein);
  const [carbs, setCarbs] = useState(currentTargets.carbs);
  const [fat, setFat] = useState(currentTargets.fat);

  // Goal & international standard parameters
  const [goal, setGoal] = useState<GoalOption>('NOT_SET');
  const [sex, setSex] = useState<SexOption>('MALE');
  const [ageInput, setAgeInput] = useState<string>('25');
  
  // Height unit & raw inputs (supports cm and ft/in)
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm');
  const [rawHeightCm, setRawHeightCm] = useState<string>('175');
  const [rawHeightFt, setRawHeightFt] = useState<string>('5');
  const [rawHeightIn, setRawHeightIn] = useState<string>('9');

  // Weight unit & raw inputs (supports kg and lb)
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [rawWeightKg, setRawWeightKg] = useState<string>('70');
  const [rawWeightLb, setRawWeightLb] = useState<string>('154.3');

  const [activity, setActivity] = useState<ActivityOption>('MODERATE');
  const [submitting, setSubmitting] = useState(false);
  const [highlightInputs, setHighlightInputs] = useState(false);
  const [macroSplitOption, setMacroSplitOption] = useState<'BALANCED' | 'HIGH_PROTEIN' | 'LOW_CARB'>('BALANCED');
  const [userAppliedMacros, setUserAppliedMacros] = useState(false);

  // Helper conversions
  const cmToFtIn = (cm: number) => {
    const totalInches = cm / 2.54;
    const ft = Math.floor(totalInches / 12);
    const inches = Math.round((totalInches % 12) * 10) / 10;
    return { ft: Math.max(0, ft), inches: Math.max(0, inches) };
  };

  const ftInToCm = (ft: number, inches: number) => {
    const totalInches = (Number(ft) || 0) * 12 + (Number(inches) || 0);
    return Math.round(totalInches * 2.54 * 10) / 10;
  };

  const kgToLb = (kg: number) => {
    return Math.round(kg * 2.20462 * 10) / 10;
  };

  const lbToKg = (lb: number) => {
    return Math.round((lb / 2.20462) * 10) / 10;
  };

  // Sync state from profile
  const syncFromValues = (cm: number, kg: number, ageVal: number) => {
    setRawHeightCm(String(cm));
    const { ft, inches } = cmToFtIn(cm);
    setRawHeightFt(String(ft));
    setRawHeightIn(String(inches));

    setRawWeightKg(String(kg));
    setRawWeightLb(String(kgToLb(kg)));
    setAgeInput(String(ageVal));
  };

  // Derived effective values for scientific calculation (with minimum safety thresholds)
  const effectiveAge = useMemo(() => {
    const parsed = Number(ageInput);
    if (isNaN(parsed) || parsed <= 0) return 25;
    return Math.min(120, Math.max(5, parsed));
  }, [ageInput]);

  const effectiveHeightCm = useMemo(() => {
    if (heightUnit === 'cm') {
      const parsed = Number(rawHeightCm);
      if (isNaN(parsed) || parsed <= 0) return 175;
      return Math.min(280, Math.max(50, parsed));
    } else {
      const ft = Number(rawHeightFt) || 0;
      const inch = Number(rawHeightIn) || 0;
      const cm = ftInToCm(ft, inch);
      if (cm <= 0) return 175;
      return Math.min(280, Math.max(50, cm));
    }
  }, [heightUnit, rawHeightCm, rawHeightFt, rawHeightIn]);

  const effectiveWeightKg = useMemo(() => {
    if (weightUnit === 'kg') {
      const parsed = Number(rawWeightKg);
      if (isNaN(parsed) || parsed <= 0) return 70;
      return Math.min(400, Math.max(20, parsed));
    } else {
      const parsed = Number(rawWeightLb);
      if (isNaN(parsed) || parsed <= 0) return 70;
      const kg = lbToKg(parsed);
      return Math.min(400, Math.max(20, kg));
    }
  }, [weightUnit, rawWeightKg, rawWeightLb]);

  // Handlers for switching height & weight units
  const handleHeightUnitChange = (unit: 'cm' | 'ft') => {
    if (unit === heightUnit) return;
    if (unit === 'ft') {
      const cm = Number(rawHeightCm) || 175;
      const { ft, inches } = cmToFtIn(cm);
      setRawHeightFt(String(ft));
      setRawHeightIn(String(inches));
    } else {
      const ft = Number(rawHeightFt) || 5;
      const inch = Number(rawHeightIn) || 9;
      const cm = ftInToCm(ft, inch);
      setRawHeightCm(String(cm));
    }
    setHeightUnit(unit);
  };

  const handleWeightUnitChange = (unit: 'kg' | 'lb') => {
    if (unit === weightUnit) return;
    if (unit === 'lb') {
      const kg = Number(rawWeightKg) || 70;
      setRawWeightLb(String(kgToLb(kg)));
    } else {
      const lb = Number(rawWeightLb) || 154;
      setRawWeightKg(String(lbToKg(lb)));
    }
    setWeightUnit(unit);
  };

  // Initialize from user profile if available
  useEffect(() => {
    if (isOpen) {
      setCalories(currentTargets.calories);
      setProtein(currentTargets.protein);
      setCarbs(currentTargets.carbs);
      setFat(currentTargets.fat);
      setUserAppliedMacros(false);

      let initialHeight = 175;
      let initialWeight = 70;
      let initialAge = 25;

      if (profile) {
        if (profile.sex) setSex(profile.sex as SexOption);
        if (profile.heightCm) initialHeight = profile.heightCm;
        if (profile.weightKg) initialWeight = profile.weightKg;
        if (profile.activity) setActivity(profile.activity as ActivityOption);
        if (profile.goal) {
          const validGoals: GoalOption[] = ['LEAN_MUSCLE', 'BULK', 'FAT_LOSS', 'MAINTAIN'];
          if (validGoals.includes(profile.goal as GoalOption)) {
            setGoal(profile.goal as GoalOption);
          }
        }
        if (profile.dob) {
          const dob = new Date(profile.dob);
          const diff = Date.now() - dob.getTime();
          const ageDate = new Date(diff);
          const computedAge = Math.abs(ageDate.getUTCFullYear() - 1970);
          if (computedAge > 0 && computedAge < 120) {
            initialAge = computedAge;
          }
        }
      }
      syncFromValues(initialHeight, initialWeight, initialAge);
    }
  }, [isOpen, currentTargets, profile]);

  // Scientific calculation engine (Mifflin-St Jeor + WHO / ACSM / AMDR)
  const scientificCalculations = useMemo(() => {
    // 1. Basal Metabolic Rate (BMR)
    let bmr = 10 * effectiveWeightKg + 6.25 * effectiveHeightCm - 5 * effectiveAge;
    if (sex === 'FEMALE') {
      bmr -= 161;
    } else if (sex === 'OTHER') {
      bmr -= 78;
    } else {
      bmr += 5;
    }
    bmr = Math.round(bmr);

    // 2. Total Daily Energy Expenditure (TDEE)
    const activityMultipliers: Record<ActivityOption, number> = {
      SEDENTARY: 1.2,
      LIGHT: 1.375,
      MODERATE: 1.55,
      VERY_ACTIVE: 1.725,
      ATHLETE: 1.9,
    };
    const multiplier = activityMultipliers[activity] || 1.2;
    const tdee = Math.round(bmr * multiplier);

    // 3. Goal Adjustment
    let goalAdjustmentPct = 0;
    let goalLabel = 'Maintenance Baseline';
    let proteinPerKg = 1.2;

    switch (goal) {
      case 'FAT_LOSS':
        goalAdjustmentPct = -0.20; // -20% deficit
        goalLabel = '-20% Calorie Deficit (Fat Loss)';
        proteinPerKg = 2.0; // High protein to preserve lean tissue
        break;
      case 'LEAN_MUSCLE':
        goalAdjustmentPct = 0.08; // +8% clean surplus
        goalLabel = '+8% Clean Surplus (Lean Muscle Growth)';
        proteinPerKg = 2.0;
        break;
      case 'BULK':
        goalAdjustmentPct = 0.15; // +15% surplus
        goalLabel = '+15% Energy Surplus (Bulking)';
        proteinPerKg = 2.0;
        break;
      case 'MAINTAIN':
        goalAdjustmentPct = 0.0;
        goalLabel = '0% (Weight Maintenance)';
        proteinPerKg = 1.2;
        break;
      case 'NOT_SET':
      default:
        goalAdjustmentPct = 0.0;
        goalLabel = 'Normal Baseline';
        proteinPerKg = 1.2;
        break;
    }

    let calculatedKcal = Math.round(tdee * (1 + goalAdjustmentPct));
    // Enforce safety floor
    const minFloor = sex === 'FEMALE' ? 1200 : 1500;
    if (calculatedKcal < minFloor) {
      calculatedKcal = minFloor;
    }

    // 4. Macro targets
    const calcProteinG = Math.round(effectiveWeightKg * proteinPerKg);
    const calcProteinKcal = calcProteinG * 4;

    // Fat: 25% of calories
    const calcFatKcal = Math.round(calculatedKcal * 0.25);
    const calcFatG = Math.round(calcFatKcal / 9);

    // Carbs: Remainder of calories
    const remainingCarbKcal = Math.max(0, calculatedKcal - (calcProteinKcal + calcFatKcal));
    const calcCarbsG = Math.round(remainingCarbKcal / 4);

    return {
      bmr,
      tdee,
      goalLabel,
      calculatedKcal,
      proteinG: calcProteinG,
      carbsG: calcCarbsG,
      fatG: calcFatG,
    };
  }, [sex, effectiveAge, effectiveHeightCm, effectiveWeightKg, activity, goal]);

  // Suggest macros directly from calorie input based on chosen split option
  const suggestMacrosFromCalories = (targetKcal: number, split: 'BALANCED' | 'HIGH_PROTEIN' | 'LOW_CARB' = macroSplitOption) => {
    const kcal = Math.max(500, targetKcal);
    let pRatio = 0.25;
    let fRatio = 0.25;

    if (split === 'HIGH_PROTEIN') {
      pRatio = 0.35;
      fRatio = 0.25;
    } else if (split === 'LOW_CARB') {
      pRatio = 0.30;
      fRatio = 0.45;
    }

    const pG = Math.round((kcal * pRatio) / 4);
    const fG = Math.round((kcal * fRatio) / 9);
    const cG = Math.round((kcal - (pG * 4 + fG * 9)) / 4);

    setProtein(pG);
    setCarbs(cG);
    setFat(fG);
  };

  const handleCaloriesChange = (newKcal: number) => {
    setCalories(newKcal);
    setUserAppliedMacros(false);
  };

  const isScientificApplied = useMemo(() => {
    return (
      calories === scientificCalculations.calculatedKcal &&
      protein === scientificCalculations.proteinG &&
      carbs === scientificCalculations.carbsG &&
      fat === scientificCalculations.fatG
    );
  }, [calories, protein, carbs, fat, scientificCalculations]);

  const applyScientificTargets = () => {
    setCalories(scientificCalculations.calculatedKcal);
    setProtein(scientificCalculations.proteinG);
    setCarbs(scientificCalculations.carbsG);
    setFat(scientificCalculations.fatG);
    setUserAppliedMacros(false);
    setHighlightInputs(true);
    setTimeout(() => setHighlightInputs(false), 1500);
  };

  const handleSuggestMacros = (split: 'BALANCED' | 'HIGH_PROTEIN' | 'LOW_CARB' = macroSplitOption) => {
    suggestMacrosFromCalories(calories, split);
    setUserAppliedMacros(true);
    setHighlightInputs(true);
    setTimeout(() => setHighlightInputs(false), 1500);
  };

  if (!isOpen) return null;

  const handleSave = async () => {
    setSubmitting(true);
    try {
      // 1. Save target overrides in database
      await Promise.all([
        nutritionService.overrideTarget('CALORIES', calories),
        nutritionService.overrideTarget('PROTEIN', protein),
        nutritionService.overrideTarget('CARBS', carbs),
        nutritionService.overrideTarget('FAT', fat),
      ]);

      // 2. If goal or body parameters were provided, update user profile
      if (goal !== 'NOT_SET') {
        const goalMap: Record<GoalOption, any> = {
          NOT_SET: 'MAINTAIN',
          MAINTAIN: 'MAINTAIN',
          FAT_LOSS: 'FAT_LOSS',
          LEAN_MUSCLE: 'LEAN_MUSCLE',
          BULK: 'BULK',
        };
        const birthYear = new Date().getFullYear() - effectiveAge;
        await saveProfile({
          sex,
          heightCm: Math.round(effectiveHeightCm),
          weightKg: Math.round(effectiveWeightKg * 10) / 10,
          activity,
          goal: goalMap[goal],
          dob: `${birthYear}-01-01`,
        });
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    setSubmitting(true);
    try {
      await nutritionService.resetTargets();
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  // Compute live macro calorie check
  const totalMacroKcal = protein * 4 + carbs * 4 + fat * 9;
  const pPct = calories > 0 ? Math.round(((protein * 4) / calories) * 100) : 0;
  const cPct = calories > 0 ? Math.round(((carbs * 4) / calories) * 100) : 0;
  const fPct = calories > 0 ? Math.round(((fat * 9) / calories) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-content-primary relative max-h-[92vh] flex flex-col">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="pr-8">
          <div className="flex items-center space-x-2">
            <SlidersHorizontal className="w-5 h-5 text-energy" />
            <h2 className="text-xl font-bold">Set Target</h2>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            Customize daily calories & nutrient targets, or compute optimal standards based on Mifflin–St Jeor & WHO parameters.
          </p>
        </div>

        <div className="space-y-4 flex-1 overflow-y-auto pr-1">
          {/* Goal Selector */}
          <div className="bg-app-bg p-4 rounded-xl border border-border-subtle space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-content-primary flex items-center space-x-1.5">
                <Target className="w-3.5 h-3.5 text-energy" />
                <span>Fitness & Nutrition Goal</span>
              </label>
              <span className="text-[10px] text-content-tertiary">
                {goal === 'NOT_SET' ? 'Normal Standard Mode' : 'International Standard Mode'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setGoal('NOT_SET')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  goal === 'NOT_SET'
                    ? 'bg-app-surface-elev border-energy text-energy ring-1 ring-energy/30'
                    : 'bg-app-surface border-border-subtle text-content-secondary hover:text-content-primary hover:border-border-active'
                }`}
              >
                <div className="font-bold">Not Set</div>
                <div className="text-[10px] text-content-tertiary font-normal mt-0.5">Normal Standard Target</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGoal('LEAN_MUSCLE');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  goal === 'LEAN_MUSCLE'
                    ? 'bg-app-surface-elev border-energy text-energy ring-1 ring-energy/30'
                    : 'bg-app-surface border-border-subtle text-content-secondary hover:text-content-primary hover:border-border-active'
                }`}
              >
                <div className="font-bold flex items-center space-x-1">
                  <TrendingUp className="w-3 h-3 text-emerald-400" />
                  <span>Lean Muscle</span>
                </div>
                <div className="text-[10px] text-content-tertiary font-normal mt-0.5">+8% Lean Surplus</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGoal('BULK');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  goal === 'BULK'
                    ? 'bg-app-surface-elev border-energy text-energy ring-1 ring-energy/30'
                    : 'bg-app-surface border-border-subtle text-content-secondary hover:text-content-primary hover:border-border-active'
                }`}
              >
                <div className="font-bold flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span>Bulking</span>
                </div>
                <div className="text-[10px] text-content-tertiary font-normal mt-0.5">+15% Mass Surplus</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGoal('FAT_LOSS');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  goal === 'FAT_LOSS'
                    ? 'bg-app-surface-elev border-energy text-energy ring-1 ring-energy/30'
                    : 'bg-app-surface border-border-subtle text-content-secondary hover:text-content-primary hover:border-border-active'
                }`}
              >
                <div className="font-bold flex items-center space-x-1">
                  <Flame className="w-3 h-3 text-orange-400" />
                  <span>Fat Loss</span>
                </div>
                <div className="text-[10px] text-content-tertiary font-normal mt-0.5">-20% Safe Deficit</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGoal('MAINTAIN');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all col-span-2 sm:col-span-2 ${
                  goal === 'MAINTAIN'
                    ? 'bg-app-surface-elev border-energy text-energy ring-1 ring-energy/30'
                    : 'bg-app-surface border-border-subtle text-content-secondary hover:text-content-primary hover:border-border-active'
                }`}
              >
                <div className="font-bold flex items-center space-x-1">
                  <Activity className="w-3 h-3 text-cyan-400" />
                  <span>Maintain Weight</span>
                </div>
                <div className="text-[10px] text-content-tertiary font-normal mt-0.5">Energy Equilibrium (TDEE)</div>
              </button>
            </div>
          </div>

          {/* Goal-Specific Body Parameters Input (Expands when a specific goal is picked) */}
          {goal !== 'NOT_SET' && (
            <div className="bg-app-bg p-4 rounded-xl border border-energy/30 space-y-3.5 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-energy flex items-center space-x-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Body Profile Parameters (International Standard)</span>
                </span>
                <span className="text-[10px] text-content-tertiary">Mifflin–St Jeor & WHO Model</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Age & Sex */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-content-secondary block mb-1">
                      Age (Years)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ageInput}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setAgeInput(val);
                      }}
                      onBlur={() => {
                        const num = Number(ageInput);
                        if (!ageInput || isNaN(num) || num < 5) setAgeInput('5');
                        else if (num > 120) setAgeInput('120');
                      }}
                      placeholder="25"
                      className="w-full bg-app-surface border border-border-subtle rounded-lg px-3 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-secondary block mb-1">
                      Sex
                    </label>
                    <select
                      value={sex}
                      onChange={(e) => setSex(e.target.value as SexOption)}
                      className="w-full bg-app-surface border border-border-subtle rounded-lg px-2.5 py-2 text-xs font-semibold text-content-primary focus:outline-none focus:border-energy"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                {/* Height (ft / cm switchable) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-content-secondary">
                      Height
                    </label>
                    <div className="flex items-center bg-app-surface p-0.5 rounded-md border border-border-subtle text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('cm')}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          heightUnit === 'cm'
                            ? 'bg-energy text-white shadow-sm'
                            : 'text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        cm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('ft')}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          heightUnit === 'ft'
                            ? 'bg-energy text-white shadow-sm'
                            : 'text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        ft / in
                      </button>
                    </div>
                  </div>

                  {heightUnit === 'cm' ? (
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={rawHeightCm}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9.]/g, '');
                          setRawHeightCm(val);
                        }}
                        onBlur={() => {
                          const num = Number(rawHeightCm);
                          if (!rawHeightCm || isNaN(num) || num < 50) setRawHeightCm('50');
                          else if (num > 280) setRawHeightCm('280');
                        }}
                        placeholder="175"
                        className="w-full bg-app-surface border border-border-subtle rounded-lg pl-3 pr-8 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                      />
                      <span className="absolute right-2.5 top-2 text-[10px] text-content-tertiary font-bold">cm</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={rawHeightFt}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '');
                            setRawHeightFt(val);
                          }}
                          onBlur={() => {
                            const num = Number(rawHeightFt);
                            if (!rawHeightFt || isNaN(num) || num < 1) setRawHeightFt('1');
                            else if (num > 9) setRawHeightFt('9');
                          }}
                          placeholder="5"
                          className="w-full bg-app-surface border border-border-subtle rounded-lg pl-3 pr-7 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                        />
                        <span className="absolute right-2 top-2 text-[10px] text-content-tertiary font-bold">ft</span>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={rawHeightIn}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setRawHeightIn(val);
                          }}
                          onBlur={() => {
                            const num = Number(rawHeightIn);
                            if (!rawHeightIn || isNaN(num) || num < 0) setRawHeightIn('0');
                            else if (num >= 12) setRawHeightIn('11.9');
                          }}
                          placeholder="9"
                          className="w-full bg-app-surface border border-border-subtle rounded-lg pl-3 pr-7 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                        />
                        <span className="absolute right-2 top-2 text-[10px] text-content-tertiary font-bold">in</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Weight (kg / lb switchable) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold text-content-secondary">
                      Weight
                    </label>
                    <div className="flex items-center bg-app-surface p-0.5 rounded-md border border-border-subtle text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('kg')}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          weightUnit === 'kg'
                            ? 'bg-energy text-white shadow-sm'
                            : 'text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        kg
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('lb')}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          weightUnit === 'lb'
                            ? 'bg-energy text-white shadow-sm'
                            : 'text-content-secondary hover:text-content-primary'
                        }`}
                      >
                        lb
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    {weightUnit === 'kg' ? (
                      <>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={rawWeightKg}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setRawWeightKg(val);
                          }}
                          onBlur={() => {
                            const num = Number(rawWeightKg);
                            if (!rawWeightKg || isNaN(num) || num < 20) setRawWeightKg('20');
                            else if (num > 400) setRawWeightKg('400');
                          }}
                          placeholder="70"
                          className="w-full bg-app-surface border border-border-subtle rounded-lg pl-3 pr-8 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-content-tertiary font-bold">kg</span>
                      </>
                    ) : (
                      <>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={rawWeightLb}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setRawWeightLb(val);
                          }}
                          onBlur={() => {
                            const num = Number(rawWeightLb);
                            if (!rawWeightLb || isNaN(num) || num < 44) setRawWeightLb('44');
                            else if (num > 880) setRawWeightLb('880');
                          }}
                          placeholder="154"
                          className="w-full bg-app-surface border border-border-subtle rounded-lg pl-3 pr-8 py-2 text-xs font-bold text-content-primary focus:outline-none focus:border-energy"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-content-tertiary font-bold">lb</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Activity Level */}
                <div className="col-span-1 sm:col-span-2">
                  <label className="text-[11px] font-semibold text-content-secondary block mb-1">Activity Level</label>
                  <select
                    value={activity}
                    onChange={(e) => setActivity(e.target.value as ActivityOption)}
                    className="w-full bg-app-surface border border-border-subtle rounded-lg px-3 py-2 text-xs font-semibold text-content-primary focus:outline-none focus:border-energy"
                  >
                    <option value="SEDENTARY">Sedentary (desk job, little or no exercise × 1.2)</option>
                    <option value="LIGHT">Lightly Active (light exercise 1–3 days/week × 1.375)</option>
                    <option value="MODERATE">Moderately Active (moderate exercise 3–5 days/week × 1.55)</option>
                    <option value="VERY_ACTIVE">Very Active (hard exercise 6–7 days/week × 1.725)</option>
                    <option value="ATHLETE">Athlete (intense physical training or labor × 1.9)</option>
                  </select>
                </div>
              </div>

              {/* Live Scientific Suggestion Box */}
              <div className="bg-app-surface p-3.5 rounded-xl border border-border-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-energy" />
                    <span className="text-xs font-bold text-content-primary">Computed Scientific Standard</span>
                  </div>
                  {isScientificApplied ? (
                    <button
                      type="button"
                      disabled
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center space-x-1.5 cursor-default transition-all shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Applied</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={applyScientificTargets}
                      className="px-2.5 py-1 rounded-lg bg-energy/10 text-energy border border-energy/30 text-[11px] font-bold hover:bg-energy/20 transition-all flex items-center space-x-1 cursor-pointer active:scale-95 shadow-sm"
                    >
                      <span>Apply to Targets</span>
                      <span>↓</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-app-bg p-2 rounded-lg border border-border-subtle">
                    <div className="text-[10px] text-content-secondary">Basal BMR</div>
                    <div className="text-xs font-bold text-content-primary tabular-nums mt-0.5">{scientificCalculations.bmr} kcal</div>
                  </div>
                  <div className="bg-app-bg p-2 rounded-lg border border-border-subtle">
                    <div className="text-[10px] text-content-secondary">Daily TDEE</div>
                    <div className="text-xs font-bold text-content-primary tabular-nums mt-0.5">{scientificCalculations.tdee} kcal</div>
                  </div>
                  <div className="bg-app-bg p-2 rounded-lg border border-border-subtle">
                    <div className="text-[10px] text-energy font-semibold">Recommended</div>
                    <div className="text-xs font-bold text-energy tabular-nums mt-0.5">{scientificCalculations.calculatedKcal} kcal</div>
                  </div>
                </div>

                <div className="text-[11px] text-content-secondary flex items-center justify-between pt-1">
                  <span>Target Ratio: <strong className="text-content-primary">{scientificCalculations.goalLabel}</strong></span>
                  <span className="text-protein font-bold tabular-nums">{scientificCalculations.proteinG}g P</span>
                  <span className="text-amber-400 font-bold tabular-nums">{scientificCalculations.carbsG}g C</span>
                  <span className="text-purple-400 font-bold tabular-nums">{scientificCalculations.fatG}g F</span>
                </div>
              </div>
            </div>
          )}

          {/* Daily Calories & Standard Parameter Suggestion */}
          <div className={`bg-app-bg p-4 rounded-xl border transition-all duration-300 space-y-3 ${
            highlightInputs
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg shadow-emerald-500/10'
              : isScientificApplied
              ? 'border-emerald-500/30'
              : 'border-border-subtle'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center space-x-2">
                <label className="text-xs font-bold text-content-primary">Daily Calorie Target (kcal)</label>
                {isScientificApplied && (
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center space-x-1 animate-in fade-in duration-200">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                    <span>Scientific Standard In Sync</span>
                  </span>
                )}
              </div>

              {/* Macro Split Chooser */}
              <div className="flex items-center space-x-1.5 self-end sm:self-auto">
                <select
                  value={macroSplitOption}
                  onChange={(e) => {
                    setMacroSplitOption(e.target.value as 'BALANCED' | 'HIGH_PROTEIN' | 'LOW_CARB');
                    setUserAppliedMacros(false);
                  }}
                  className="bg-app-surface border border-border-subtle rounded-lg px-2 py-1 text-[11px] font-semibold text-content-secondary hover:text-content-primary focus:outline-none focus:border-energy transition-colors cursor-pointer"
                  title="Choose macro distribution split"
                >
                  <option value="BALANCED">Balanced (25P / 50C / 25F)</option>
                  <option value="HIGH_PROTEIN">High Protein (35P / 40C / 25F)</option>
                  <option value="LOW_CARB">Low Carb (30P / 25C / 45F)</option>
                </select>

                {userAppliedMacros ? (
                  <button
                    type="button"
                    disabled
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold flex items-center space-x-1.5 cursor-default transition-all shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Macros Applied</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSuggestMacros(macroSplitOption)}
                    className="px-2.5 py-1 rounded-lg bg-energy/10 text-energy border border-energy/30 text-[11px] font-bold hover:bg-energy/20 transition-all flex items-center space-x-1 cursor-pointer active:scale-95 shadow-sm"
                    title="Apply chosen macro split to your calorie target"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Apply Split</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative">
              <input
                type="number"
                min="500"
                max="10000"
                value={calories}
                onChange={(e) => handleCaloriesChange(Number(e.target.value))}
                className="w-full bg-app-surface border border-border-subtle rounded-xl px-4 py-2.5 text-base font-bold text-energy focus:outline-none focus:border-energy tabular-nums"
              />
              <span className="absolute right-4 top-3 text-xs text-content-tertiary font-semibold">kcal/day</span>
            </div>

            {/* Macro Inputs */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-protein">Protein</label>
                  <span className="text-[10px] text-protein font-semibold">{pPct}%</span>
                </div>
                <div className="relative mt-1">
                  <input
                    type="number"
                    min="10"
                    max="500"
                    value={protein}
                    onChange={(e) => {
                      setProtein(Number(e.target.value));
                      setUserAppliedMacros(false);
                    }}
                    className="w-full bg-app-surface border border-border-subtle rounded-xl px-3 py-2 text-sm font-bold text-content-primary focus:outline-none focus:border-protein tabular-nums"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-content-tertiary">g</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-400">Carbs</label>
                  <span className="text-[10px] text-amber-400 font-semibold">{cPct}%</span>
                </div>
                <div className="relative mt-1">
                  <input
                    type="number"
                    min="10"
                    max="1000"
                    value={carbs}
                    onChange={(e) => {
                      setCarbs(Number(e.target.value));
                      setUserAppliedMacros(false);
                    }}
                    className="w-full bg-app-surface border border-border-subtle rounded-xl px-3 py-2 text-sm font-bold text-content-primary focus:outline-none focus:border-amber-400 tabular-nums"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-content-tertiary">g</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-purple-400">Fats</label>
                  <span className="text-[10px] text-purple-400 font-semibold">{fPct}%</span>
                </div>
                <div className="relative mt-1">
                  <input
                    type="number"
                    min="5"
                    max="300"
                    value={fat}
                    onChange={(e) => {
                      setFat(Number(e.target.value));
                      setUserAppliedMacros(false);
                    }}
                    className="w-full bg-app-surface border border-border-subtle rounded-xl px-3 py-2 text-sm font-bold text-content-primary focus:outline-none focus:border-purple-400 tabular-nums"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-content-tertiary">g</span>
                </div>
              </div>
            </div>

            {/* Macro Proportions Progress Bar */}
            <div className="space-y-1 pt-1">
              <div className="w-full h-2 rounded-full bg-app-surface overflow-hidden flex border border-border-subtle">
                <div style={{ width: `${pPct}%` }} className="bg-protein h-full" title={`Protein: ${pPct}%`} />
                <div style={{ width: `${cPct}%` }} className="bg-amber-400 h-full" title={`Carbs: ${cPct}%`} />
                <div style={{ width: `${fPct}%` }} className="bg-purple-400 h-full" title={`Fat: ${fPct}%`} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-content-tertiary">
                <span>Sum: <strong className="text-content-primary tabular-nums">{totalMacroKcal} kcal</strong></span>
                <span>Calorie match: <strong className={Math.abs(totalMacroKcal - calories) <= 50 ? 'text-emerald-400' : 'text-amber-400'}>{totalMacroKcal} / {calories} kcal</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center space-x-3 pt-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={submitting}
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-app-bg border border-border-subtle text-content-secondary hover:text-content-primary text-xs font-bold hover:bg-app-surface-elev transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={submitting || calories <= 0}
            className="flex-1 flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{submitting ? 'Saving Targets...' : 'Save Targets'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

