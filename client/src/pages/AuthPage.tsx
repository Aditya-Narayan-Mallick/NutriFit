import React, { useState, useMemo } from 'react';
import { 
  Flame, 
  Dumbbell, 
  Sparkles, 
  Check, 
  X, 
  Lock, 
  Eye, 
  EyeOff, 
  LogIn, 
  UserPlus, 
  ArrowRight, 
  Zap, 
  ShieldCheck, 
  TrendingUp, 
  Utensils, 
  Activity
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

// Interactive Preview Mock Data
interface MealPreset {
  id: string;
  name: string;
  query: string;
  tag: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

const PRESET_MEALS: MealPreset[] = [
  {
    id: 'breakfast',
    name: 'Avocado Toast & Eggs',
    query: '2 slices sourdough, 1 avocado, 2 poached eggs',
    tag: 'Breakfast',
    calories: 480,
    protein: 22,
    carbs: 44,
    fats: 24,
  },
  {
    id: 'lunch',
    name: 'Salmon & Jasmine Rice',
    query: '180g grilled salmon, 1 cup rice, steamed broccoli',
    tag: 'High Protein',
    calories: 610,
    protein: 44,
    carbs: 52,
    fats: 22,
  },
  {
    id: 'shake',
    name: 'Protein Shake & Banana',
    query: '1 scoop whey protein, 1 banana, 300ml oat milk',
    tag: 'Post-Workout',
    calories: 360,
    protein: 34,
    carbs: 46,
    fats: 6,
  },
];

export const AuthPage: React.FC = () => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Interactive Live Preview State
  const [previewTab, setPreviewTab] = useState<'meal' | 'workout' | 'targets'>('meal');
  const [selectedMeal, setSelectedMeal] = useState<MealPreset>(PRESET_MEALS[0]);
  const [customInput, setCustomInput] = useState(PRESET_MEALS[0].query);
  
  // Interactive Workout Tracker State
  const [workoutSets, setWorkoutSets] = useState([
    { id: 1, set: 1, weight: 80, reps: 10, done: true },
    { id: 2, set: 2, weight: 85, reps: 8, done: true },
    { id: 3, set: 3, weight: 87.5, reps: 6, done: false },
  ]);

  // Interactive Targets State
  const [targetMode, setTargetMode] = useState<'training' | 'rest'>('training');

  const { login, register, demoLogin } = useAuthStore();

  // Password criteria check
  const passwordCriteria = useMemo(() => {
    return {
      length: password.length >= 8 && password.length <= 128,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const entropyScore = useMemo(() => {
    let score = 0;
    if (passwordCriteria.length) score++;
    if (passwordCriteria.uppercase) score++;
    if (passwordCriteria.lowercase) score++;
    if (passwordCriteria.number) score++;
    if (passwordCriteria.special) score++;
    return score;
  }, [passwordCriteria]);

  const entropyLabel = useMemo(() => {
    if (password.length === 0) return { label: 'Enter password', color: 'bg-slate-700', text: 'text-slate-400' };
    if (entropyScore <= 2) return { label: 'Too Weak', color: 'bg-rose-500', text: 'text-rose-400' };
    if (entropyScore <= 4) return { label: 'Almost There', color: 'bg-amber-500', text: 'text-amber-400' };
    return { label: 'Strong & Secure', color: 'bg-emerald-500', text: 'text-emerald-400' };
  }, [entropyScore, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      if (isLoginMode) {
        await login(email.trim(), password);
      } else {
        if (entropyScore < 5) {
          setErrorMessage('Password must satisfy all complexity criteria (8+ chars, upper, lower, number, special).');
          setLoading(false);
          return;
        }
        await register(email.trim(), password);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      await demoLogin();
    } catch (err: any) {
      setErrorMessage(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMeal = (meal: MealPreset) => {
    setSelectedMeal(meal);
    setCustomInput(meal.query);
  };

  const toggleWorkoutSet = (id: number) => {
    setWorkoutSets(prev => 
      prev.map(s => s.id === id ? { ...s, done: !s.done } : s)
    );
  };

  // Workout live volume computation
  const totalVolume = useMemo(() => {
    return workoutSets
      .filter(s => s.done)
      .reduce((sum, s) => sum + s.weight * s.reps, 0);
  }, [workoutSets]);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden font-sans">
      
      {/* Dynamic Ambient Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[38rem] h-[38rem] bg-blue-600/10 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute top-[40%] right-[-10%] w-[32rem] h-[32rem] bg-indigo-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-10%] left-[30%] w-[30rem] h-[30rem] bg-emerald-500/10 rounded-full blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(59,130,246,0.12),rgba(255,255,255,0))]" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-white/10">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white leading-none block">
              NutriFit
            </span>
            <span className="text-[11px] font-medium text-blue-400/90 tracking-wide block mt-0.5">
              Food meets fitness
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleQuickDemo}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-300 hover:text-white transition-all text-xs font-semibold cursor-pointer active:scale-95"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Try 1-Click Demo</span>
          </button>
        </div>
      </header>

      {/* Main Content Split */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 py-6 lg:py-10 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center w-full">
          
          {/* LEFT COLUMN: Clean Hero & Dynamic Interactive Playground */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Hero Copy */}
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                <span>Fitness & Nutrition, Simplified</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight leading-[1.12] text-white">
                Eat better. Train smarter. <br />
                <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400 bg-clip-text text-transparent">
                  Stay consistent.
                </span>
              </h1>

              <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-xl">
                Log meals in seconds with plain English, track your progressive overload effortlessly, and reach your body goals with clear, real-time insights.
              </p>
            </div>

            {/* Quick 3 Value Highlights */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-blue-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Instant Logging</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Type what you ate, get macros instantly.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-emerald-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Smart Overload</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Auto-tracks volume & tells you when to add weight.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-indigo-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>100% Private</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Encrypted logs. No ads or data sharing.
                </div>
              </div>
            </div>

            {/* DYNAMIC INTERACTIVE PLAYGROUND WIDGET */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
              
              {/* Interactive Tabs Header */}
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Try It Live</span>
                  </span>
                </div>

                <div className="flex p-0.5 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('meal')}
                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                      previewTab === 'meal'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Utensils className="w-3 h-3" />
                    <span>Fast Meal Log</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('workout')}
                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                      previewTab === 'workout'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Dumbbell className="w-3 h-3" />
                    <span>Workout Sets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('targets')}
                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer ${
                      previewTab === 'targets'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Activity className="w-3 h-3" />
                    <span>Daily Targets</span>
                  </button>
                </div>
              </div>

              {/* TAB 1: FAST MEAL LOG DEMO */}
              {previewTab === 'meal' && (
                <div className="space-y-3.5 animate-fadeIn">
                  {/* Preset Pills */}
                  <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
                    <span className="text-slate-500 text-[11px] whitespace-nowrap">Click sample:</span>
                    {PRESET_MEALS.map((meal) => (
                      <button
                        key={meal.id}
                        type="button"
                        onClick={() => handleSelectMeal(meal)}
                        className={`px-2.5 py-1 rounded-lg border text-xs whitespace-nowrap transition-all cursor-pointer ${
                          selectedMeal.id === meal.id
                            ? 'bg-blue-600/20 border-blue-500/50 text-blue-300 font-semibold'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {meal.name}
                      </button>
                    ))}
                  </div>

                  {/* Simulated Natural Language Input Bar */}
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={customInput}
                      className="w-full bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none pr-28 select-none"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                      <Check className="w-3 h-3" />
                      <span>Parsed in 0.1s</span>
                    </div>
                  </div>

                  {/* Dynamic Macro Cards */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Calories</div>
                      <div className="text-base font-extrabold text-blue-400 mt-0.5">
                        {selectedMeal.calories} <span className="text-[10px] font-normal text-slate-400">kcal</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-blue-500 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (selectedMeal.calories / 800) * 100)}%` }} 
                        />
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Protein</div>
                      <div className="text-base font-extrabold text-emerald-400 mt-0.5">
                        {selectedMeal.protein} <span className="text-[10px] font-normal text-slate-400">g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (selectedMeal.protein / 60) * 100)}%` }} 
                        />
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Carbs</div>
                      <div className="text-base font-extrabold text-amber-400 mt-0.5">
                        {selectedMeal.carbs} <span className="text-[10px] font-normal text-slate-400">g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (selectedMeal.carbs / 70) * 100)}%` }} 
                        />
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center">
                      <div className="text-[10px] uppercase font-bold text-slate-500">Fats</div>
                      <div className="text-base font-extrabold text-purple-400 mt-0.5">
                        {selectedMeal.fats} <span className="text-[10px] font-normal text-slate-400">g</span>
                      </div>
                      <div className="w-full bg-slate-800 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-purple-500 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (selectedMeal.fats / 35) * 100)}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: WORKOUT SETS DEMO */}
              {previewTab === 'workout' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white">Barbell Bench Press</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">Chest & Triceps</span>
                    </div>
                    <div className="text-[11px] font-mono text-emerald-400 font-bold">
                      Session Volume: {totalVolume.toLocaleString()} kg
                    </div>
                  </div>

                  {/* Interactive Set Rows */}
                  <div className="space-y-1.5">
                    {workoutSets.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => toggleWorkoutSet(s.id)}
                        className={`flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                          s.done
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-200'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="w-5 h-5 rounded-md bg-slate-800 flex items-center justify-center font-bold text-[10px]">
                            {s.set}
                          </span>
                          <span className="font-semibold">{s.weight} kg × {s.reps} reps</span>
                          {s.id === 3 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                              PR Attempt
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-2">
                          <span className="text-[10px] text-slate-500 font-mono">{s.weight * s.reps} kg</span>
                          <div className={`w-5 h-5 rounded-md flex items-center justify-center transition-all ${
                            s.done ? 'bg-emerald-500 text-white' : 'border border-slate-700 bg-slate-900'
                          }`}>
                            {s.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Click any set above to toggle completion</span>
                    <span className="text-emerald-400 font-semibold flex items-center space-x-1">
                      <TrendingUp className="w-3 h-3" />
                      <span>+5% volume vs last week</span>
                    </span>
                  </div>
                </div>
              )}

              {/* TAB 3: DAILY TARGETS DEMO */}
              {previewTab === 'targets' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Target Mode:</span>
                    <div className="flex p-0.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setTargetMode('training')}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          targetMode === 'training'
                            ? 'bg-blue-600 text-white font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Training Day
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetMode('rest')}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          targetMode === 'rest'
                            ? 'bg-blue-600 text-white font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Rest Day
                      </button>
                    </div>
                  </div>

                  {/* Target Values */}
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-300 font-semibold">Daily Calorie Target</span>
                      <span className="text-sm font-extrabold text-blue-400 font-mono">
                        {targetMode === 'training' ? '2,450 kcal' : '2,100 kcal'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                          <span>Protein ({targetMode === 'training' ? '170g' : '155g'})</span>
                          <span className="text-emerald-400 font-semibold">94%</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full transition-all duration-500 w-[94%]" />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                          <span>Carbohydrates ({targetMode === 'training' ? '280g' : '190g'})</span>
                          <span className="text-amber-400 font-semibold">88%</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full transition-all duration-500 w-[88%]" />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                          <span>Fats ({targetMode === 'training' ? '65g' : '65g'})</span>
                          <span className="text-purple-400 font-semibold">90%</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-purple-500 h-full rounded-full transition-all duration-500 w-[90%]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* RIGHT COLUMN: Sleek, Clean Auth Card */}
          <div className="lg:col-span-5 w-full">
            <div className="bg-slate-900/85 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl relative space-y-5">
              
              {/* Segmented Mode Switcher */}
              <div className="grid grid-cols-2 p-1 bg-slate-950/80 rounded-2xl border border-slate-800/80 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => { setIsLoginMode(true); setErrorMessage(''); }}
                  className={`py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    isLoginMode 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setIsLoginMode(false); setErrorMessage(''); }}
                  className={`py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                    !isLoginMode 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </button>
              </div>

              {/* Title Header */}
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">
                  {isLoginMode ? 'Welcome Back' : 'Create Your Account'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isLoginMode 
                    ? 'Enter your credentials to access your dashboard.' 
                    : 'Start tracking meals and workouts in seconds.'}
                </p>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start space-x-2">
                  <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {/* Authentication Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-300">
                      Password
                    </label>
                    {isLoginMode && (
                      <span className="text-[11px] text-slate-400 hover:text-blue-400 cursor-pointer transition-colors">
                        Forgot password?
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Strength Checklist (Sign Up Mode) */}
                {!isLoginMode && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Password Strength:</span>
                      <span className={`font-bold ${entropyLabel.text}`}>{entropyLabel.label}</span>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 h-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-full rounded-full transition-all duration-300 ${
                            entropyScore >= level ? entropyLabel.color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-1 text-[10px]">
                      <div className={`flex items-center space-x-1 ${passwordCriteria.length ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.length ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>8+ characters</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.uppercase ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.uppercase ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Uppercase letter</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.number ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.number ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Number (0–9)</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.special ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.special ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Special character</span>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-all shadow-lg shadow-blue-600/25 disabled:opacity-50 mt-1 cursor-pointer active:scale-[0.98]"
                >
                  <span>{loading ? 'Signing in...' : isLoginMode ? 'Sign In to Dashboard' : 'Create My Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Instant One-Click Demo Access Box */}
              <div className="pt-3 border-t border-slate-800/80">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-indigo-950/30 border border-blue-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-blue-300 uppercase tracking-wider flex items-center space-x-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Instant 1-Click Session</span>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      No sign up needed
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-tight">
                    Want to explore first? Jump right into an athlete account with preloaded meals & workouts.
                  </p>

                  <button
                    type="button"
                    onClick={handleQuickDemo}
                    disabled={loading}
                    className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-bold text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    <span>Explore Live Athlete Demo</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                </div>
              </div>

              {/* Security & Privacy badge */}
              <div className="flex items-center justify-center space-x-2 text-[11px] text-slate-500">
                <Lock className="w-3 h-3 text-emerald-400" />
                <span>Private & Encrypted · Zero trackers or third-party ads</span>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Clean Modern Footer */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <div className="flex items-center space-x-2">
          <span>© {new Date().getFullYear()} NutriFit.</span>
          <span>Simple, smart fitness tracking.</span>
        </div>
        <div className="flex items-center space-x-4">
          <span className="hover:text-slate-300 cursor-pointer transition-colors">Privacy</span>
          <span>•</span>
          <span className="hover:text-slate-300 cursor-pointer transition-colors">Terms</span>
          <span>•</span>
          <span className="hover:text-slate-300 cursor-pointer transition-colors">Support</span>
        </div>
      </footer>
    </div>
  );
};
