import { useState, useEffect } from 'react';
import { 
  Flame, 
  Dumbbell, 
  Calendar, 
  Plus, 
  Utensils, 
  Sparkles, 
  Info, 
  Activity,
  SlidersHorizontal,
  Trash2,
  User as UserIcon,
  LogOut,
  RefreshCw,
  Scale,
  Download,
  SlidersVertical,
  Sun,
  Moon,
  HelpCircle
} from 'lucide-react';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { nutritionService } from './services/nutritionService';
import { workoutService } from './services/workoutService';
import { DailyDashboardData, WeeklyDashboardData, MealSectionData, WorkoutPlan } from './types';
import { FoodSearchModal } from './components/nutrition/FoodSearchModal';
import { FastLogModal } from './components/ai/FastLogModal';
import { TargetOverrideModal } from './components/nutrition/TargetOverrideModal';
import { AICoachDrawer } from './components/ai/AICoachDrawer';
import { AuthModal } from './components/auth/AuthModal';
import { HelpDeskModal } from './components/helpdesk/HelpDeskModal';
import { WeightTrackerModal } from './components/profile/WeightTrackerModal';
import { NutrientReorderModal } from './components/nutrition/NutrientReorderModal';
import { WeeklyWorkoutPlanner } from './components/workout/WeeklyWorkoutPlanner';
import { AuthPage } from './pages/AuthPage';
import { AdminPage } from './pages/AdminPage';
import { LoginTransitionScreen } from './components/auth/LoginTransitionScreen';
import { useLocation } from 'react-router-dom';

export default function App() {
  const location = useLocation();
  const { user, isAuthenticated, isLoading, isTransitioning, setTransitioning, initAuth, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  const [activeTab, setActiveTab] = useState<'nutrition' | 'workouts'>('nutrition');
  const [sourceBarMode, setSourceBarMode] = useState<'meal' | 'macro'>('meal');
  
  // Date selection (default today)
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Telemetry data from backend
  const [dailyData, setDailyData] = useState<DailyDashboardData | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyDashboardData | null>(null);
  const [mealSections, setMealSections] = useState<MealSectionData[]>([]);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(false);

  // Modals state
  const [activeMealIdForSearch, setActiveMealIdForSearch] = useState<string | null>(null);
  const [activeMealNameForSearch, setActiveMealNameForSearch] = useState<string>('Breakfast');
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [showFastLog, setShowFastLog] = useState(false);
  const [showTargetOverride, setShowTargetOverride] = useState(false);
  const [showAICoach, setShowAICoach] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showHelpDeskModal, setShowHelpDeskModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showNutrientReorderModal, setShowNutrientReorderModal] = useState(false);

  // Initialize auth
  useEffect(() => {
    initAuth();
  }, []);

  // Fetch telemetry whenever auth or date changes
  const fetchAllData = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [daily, weekly, mealLogsRes, planRes] = await Promise.all([
        nutritionService.getDailyDashboard(selectedDate).catch(() => null),
        nutritionService.getWeeklyDashboard().catch(() => null),
        nutritionService.getMealLogs(selectedDate).catch(() => ({ meals: [] })),
        workoutService.getActivePlan().catch(() => ({ plan: null })),
      ]);

      if (daily) setDailyData(daily);
      if (weekly) setWeeklyData(weekly);
      if (mealLogsRes?.meals) setMealSections(mealLogsRes.meals);
      setWorkoutPlan(planRes?.plan || null);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [isAuthenticated, selectedDate]);

  // Fallback defaults if loading
  const targetCalories = dailyData?.summary.targetCalories || 2450;
  const consumedCalories = dailyData?.summary.consumedCalories || 0;
  const remainingCalories = Math.max(0, targetCalories - consumedCalories);
  const progressPercent = Math.min(100, Math.round((consumedCalories / targetCalories) * 100));

  const macros = dailyData?.macros || {
    protein: { current: 0, target: 150, unit: 'g', calPercentage: 0 },
    carbs: { current: 0, target: 250, unit: 'g', calPercentage: 0 },
    fat: { current: 0, target: 65, unit: 'g', calPercentage: 0 },
  };

  const micronutrients = dailyData?.micronutrients || [
    { code: 'FIBER', name: 'Dietary Fiber', current: 0, target: 38, unit: 'g', percentage: 0, source: 'DRI RDA' },
    { code: 'SODIUM', name: 'Sodium', current: 0, target: 2000, unit: 'mg', percentage: 0, source: 'WHO Limit' },
    { code: 'POTASSIUM', name: 'Potassium', current: 0, target: 3500, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
    { code: 'IRON', name: 'Iron', current: 0, target: 19, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
    { code: 'CALCIUM', name: 'Calcium', current: 0, target: 1000, unit: 'mg', percentage: 0, source: 'ICMR-NIN' },
    { code: 'VIT_D', name: 'Vitamin D', current: 0, target: 600, unit: 'IU', percentage: 0, source: 'DRI RDA' },
    { code: 'VIT_B12', name: 'Vitamin B12', current: 0, target: 2.5, unit: 'mcg', percentage: 0, source: 'ICMR-NIN' },
  ];

  // SVG Circular Gauge Calculations
  const radius = 86;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const handleDeleteItem = async (itemId: string) => {
    try {
      await nutritionService.deleteMealItem(itemId);
      fetchAllData();
    } catch (err) {
      console.error(err);
    }
  };

  const openFoodSearchFor = (mealId: string, mealName: string) => {
    setActiveMealIdForSearch(mealId);
    setActiveMealNameForSearch(mealName);
    setShowFoodSearch(true);
  };

  const openFastLogFor = (mealId?: string, mealName?: string) => {
    setActiveMealIdForSearch(mealId || mealSections[0]?.mealId || '');
    setActiveMealNameForSearch(mealName || mealSections[0]?.name || 'Breakfast');
    setShowFastLog(true);
  };

  // Dedicated Admin Route
  if (location.pathname === '/admin') {
    return <AdminPage />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#090D16] flex flex-col items-center justify-center text-slate-400 px-4 select-none">
        <div className="relative mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-xl shadow-blue-500/20 border border-white/20 animate-pulse">
            <Flame className="w-6 h-6 text-white" />
          </div>
        </div>
        <div className="text-center space-y-1">
          <div className="text-xl font-black text-white tracking-tight">NutriFit</div>
          <div className="text-xs font-semibold bg-gradient-to-r from-emerald-400 via-blue-400 to-indigo-300 bg-clip-text text-transparent">
            Food meets fitness
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="mt-6 text-[11px] text-slate-500 hover:text-slate-300 underline underline-offset-4 transition-colors cursor-pointer"
        >
          Return to Sign In
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  if (isTransitioning) {
    return <LoginTransitionScreen onFinish={() => setTransitioning(false)} />;
  }

  return (
    <div className="min-h-screen bg-app-bg text-content-primary flex flex-col selection:bg-energy selection:text-white font-sans antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-app-surface/90 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-energy to-cyan-400 flex items-center justify-center shadow-md shadow-energy/20">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600 dark:from-white dark:via-slate-100 dark:to-slate-400 bg-clip-text text-transparent leading-none">
                  NutriFit
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-energy/10 text-energy border border-energy/20">
                  PRO
                </span>
              </div>
              <span className="text-[10px] font-medium text-content-tertiary block leading-none mt-1">
                Food meets fitness
              </span>
            </div>
          </div>

          {/* Module Switcher Tabs */}
          <div className="flex items-center p-1 bg-app-bg rounded-xl border border-border-subtle">
            <button
              onClick={() => setActiveTab('nutrition')}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'nutrition'
                  ? 'bg-app-surface text-content-primary shadow-sm border border-border-active'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <Utensils className="w-4 h-4 text-energy" />
              <span>Nutrition</span>
            </button>
            <button
              onClick={() => setActiveTab('workouts')}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'workouts'
                  ? 'bg-app-surface text-content-primary shadow-sm border border-border-active'
                  : 'text-content-secondary hover:text-content-primary'
              }`}
            >
              <Dumbbell className="w-4 h-4 text-protein" />
              <span>Workout Planner</span>
            </button>
          </div>

          {/* AI Coach Trigger, Theme Toggle & User Menu */}
          <div className="flex items-center space-x-2.5">
            <button 
              onClick={() => setShowAICoach(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-energy/20 to-purple-500/20 border border-energy/30 text-xs font-bold text-energy hover:brightness-110 transition-all shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Coach</span>
            </button>

            <button 
              onClick={() => setShowWeightModal(true)}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-emerald-500/50 text-xs font-semibold text-content-secondary hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors"
              title="Log Weight Entry"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span className="hidden sm:inline">Weigh In</span>
            </button>

            <button 
              onClick={async () => {
                try {
                  const data = await nutritionService.exportUserData();
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `nutrifit_export_${Date.now()}.json`;
                  a.click();
                } catch (e) {
                  console.error(e);
                }
              }}
              className="p-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-colors"
              title="Export GDPR Data (JSON)"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {/* Light / Dark Mode Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-all duration-200 group"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle Light / Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-600 group-hover:-rotate-12 transition-transform duration-300" />
              )}
            </button>

            <button 
              onClick={() => setShowHelpDeskModal(true)}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-energy/50 text-xs font-semibold text-content-secondary hover:text-energy transition-colors"
              title="User Help Desk & Inquiries"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Help Desk</span>
            </button>

            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <div 
                  onClick={() => setShowAuthModal(true)}
                  className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-xs text-white ring-2 ring-border-subtle cursor-pointer hover:ring-energy transition-all"
                  title={user?.email}
                >
                  {user?.email?.slice(0, 2).toUpperCase() || 'NF'}
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 text-content-tertiary hover:text-floorAlert rounded-lg hover:bg-app-surface transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Log In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Date & Quick Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-bold tracking-tight">
                {selectedDate === new Date().toISOString().split('T')[0] ? 'Today' : selectedDate}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                {dailyData?.summary.goal || 'Maintenance'} • {targetCalories.toLocaleString()} kcal
              </span>
            </div>
            <p className="text-xs text-content-secondary mt-0.5">
              Live scientific calculation via Mifflin–St Jeor & DRI/ICMR-NIN standards
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button 
              onClick={() => fetchAllData()}
              className="p-2 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-all"
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button 
              onClick={() => setShowTargetOverride(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-xs font-semibold text-content-secondary hover:text-content-primary transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Set Target</span>
            </button>
            <button 
              onClick={() => openFastLogFor()}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all shadow-sm shadow-energy/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Fast Log</span>
            </button>
          </div>
        </div>

        {/* 7-Day Adherence Timeline (FR-3.9 - FR-3.11) */}
        <section className="bg-app-surface rounded-2xl p-4 border border-border-subtle">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-energy" />
              <span className="text-xs font-bold uppercase tracking-wider text-content-secondary">Weekly Adherence Timeline</span>
            </div>
            <span className="text-xs text-content-secondary font-medium">
              Week of {weeklyData?.weekStart || 'Current Week'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {(weeklyData?.days || []).map((item) => {
              const isSelected = selectedDate === item.date;
              const isToday = item.status === 'today';
              const dayPct = item.target > 0 ? Math.min(100, Math.round((item.kcal / item.target) * 100)) : 0;
              return (
                <button
                  key={item.date}
                  onClick={() => setSelectedDate(item.date)}
                  className={`flex flex-col items-center p-2.5 rounded-xl transition-all border text-left ${
                    isSelected 
                      ? 'bg-app-surface-elev border-energy ring-1 ring-energy/50 shadow-sm' 
                      : 'bg-app-bg/50 border-border-subtle hover:border-border-active'
                  }`}
                >
                  <span className={`text-[11px] font-semibold ${isToday ? 'text-energy' : 'text-content-secondary'}`}>
                    {item.day}
                  </span>
                  <span className="text-xs font-bold tabular-nums mt-0.5">
                    {item.kcal > 0 ? item.kcal : '—'}
                  </span>
                  <div className="w-full bg-border-subtle h-1.5 rounded-full mt-2 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        item.kcal > item.target ? 'bg-floorAlert' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${dayPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {activeTab === 'nutrition' ? (
          <>
            {/* Section A: Segmented Calorie Source Bar (FR-3.1 - FR-3.3) */}
            <section className="bg-app-surface rounded-2xl p-5 border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Flame className="w-4 h-4 text-energy" />
                  <span className="text-xs font-bold uppercase tracking-wider text-content-secondary">Calorie Source Distribution</span>
                </div>
                <div className="flex items-center p-0.5 bg-app-bg rounded-lg border border-border-subtle text-xs">
                  <button 
                    onClick={() => setSourceBarMode('meal')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      sourceBarMode === 'meal' ? 'bg-app-surface text-content-primary shadow-xs' : 'text-content-tertiary'
                    }`}
                  >
                    By Meal
                  </button>
                  <button 
                    onClick={() => setSourceBarMode('macro')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      sourceBarMode === 'macro' ? 'bg-app-surface text-content-primary shadow-xs' : 'text-content-tertiary'
                    }`}
                  >
                    By Macro
                  </button>
                </div>
              </div>

              {/* Segmented Bar */}
              <div className="w-full h-4 bg-app-bg rounded-full overflow-hidden flex border border-border-subtle p-0.5 gap-0.5">
                {consumedCalories === 0 ? (
                  <div className="w-full h-full bg-border-subtle rounded-full" />
                ) : sourceBarMode === 'meal' ? (
                  (dailyData?.mealDistribution || []).map((m, i) => {
                    const colors = ['bg-amber-400', 'bg-energy', 'bg-teal-400', 'bg-purple-500', 'bg-indigo-400'];
                    return (
                      <div 
                        key={m.name} 
                        style={{ width: `${m.percentage}%` }} 
                        className={`${colors[i % colors.length]} hover:brightness-110 transition-all rounded-sm`} 
                        title={`${m.name}: ${m.calories} kcal (${m.percentage}%)`} 
                      />
                    );
                  })
                ) : (
                  <>
                    <div style={{ width: `${macros.protein.calPercentage}%` }} className="bg-protein rounded-l-full hover:brightness-110 transition-all" title={`Protein: ${macros.protein.current}g`} />
                    <div style={{ width: `${macros.carbs.calPercentage}%` }} className="bg-amber-400 hover:brightness-110 transition-all" title={`Carbohydrates: ${macros.carbs.current}g`} />
                    <div style={{ width: `${macros.fat.calPercentage}%` }} className="bg-purple-400 rounded-r-full hover:brightness-110 transition-all" title={`Fats: ${macros.fat.current}g`} />
                  </>
                )}
              </div>

              {/* Legend Items */}
              <div className="flex flex-wrap items-center justify-between text-xs text-content-secondary pt-1">
                <div className="flex items-center space-x-4">
                  {sourceBarMode === 'meal' ? (
                    (dailyData?.mealDistribution || []).map((m, i) => {
                      const dotColors = ['bg-amber-400', 'bg-energy', 'bg-teal-400', 'bg-purple-500'];
                      return (
                        <span key={m.name} className="flex items-center space-x-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${dotColors[i % dotColors.length]}`} />
                          <span>{m.name} ({m.calories} kcal)</span>
                        </span>
                      );
                    })
                  ) : (
                    <>
                      <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-protein" /><span>Protein ({macros.protein.calPercentage}%)</span></span>
                      <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span>Carbs ({macros.carbs.calPercentage}%)</span></span>
                      <span className="flex items-center space-x-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-400" /><span>Fats ({macros.fat.calPercentage}%)</span></span>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Section B: Target Ring & Macro Lines (FR-3.4 - FR-3.5) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Circular Gauge */}
              <div className="bg-app-surface rounded-2xl p-6 border border-border-subtle flex flex-col items-center justify-center relative shadow-sm">
                <div className="relative w-52 h-52 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r={radius} fill="transparent" stroke="currentColor" strokeWidth="14" className="text-border-subtle" />
                    <circle 
                      cx="100" 
                      cy="100" 
                      r={radius} 
                      fill="transparent" 
                      stroke="currentColor" 
                      strokeWidth="14" 
                      strokeDasharray={circumference} 
                      strokeDashoffset={strokeDashoffset} 
                      strokeLinecap="round" 
                      className={`transition-all duration-700 ease-out ${
                        dailyData?.summary.isOverLimit ? 'text-floorAlert' : 'text-energy'
                      }`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-extrabold tracking-tight tabular-nums">{consumedCalories.toLocaleString()}</span>
                    <span className="text-xs uppercase font-bold tracking-wider text-content-secondary mt-0.5">kcal consumed</span>
                    <span className="text-[11px] text-content-tertiary mt-1">of {targetCalories.toLocaleString()} target</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center space-x-6 text-xs text-content-secondary">
                  <div className="text-center">
                    <div className="font-bold text-content-primary text-sm tabular-nums">{remainingCalories.toLocaleString()}</div>
                    <div className="text-[10px]">Remaining</div>
                  </div>
                  <div className="h-6 w-px bg-border-subtle" />
                  <div className="text-center">
                    <div className="font-bold text-energy text-sm tabular-nums">{progressPercent}%</div>
                    <div className="text-[10px]">Adherence</div>
                  </div>
                </div>
              </div>

              {/* Macro Indicators */}
              <div className="md:col-span-2 bg-app-surface rounded-2xl p-6 border border-border-subtle flex flex-col justify-between space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-content-secondary">Macronutrient Targets (AMDR Split)</span>
                  <span className="text-[11px] text-content-tertiary">Scientific 4-4-9 calorie ratios</span>
                </div>

                {/* Protein Line */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-protein flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-protein" />
                      <span>Protein</span>
                    </span>
                    <span className="text-content-secondary tabular-nums font-semibold">
                      <strong className="text-content-primary">{macros.protein.current}g</strong> / {macros.protein.target}g
                    </span>
                  </div>
                  <div className="w-full bg-app-bg h-2.5 rounded-full overflow-hidden border border-border-subtle">
                    <div 
                      className="bg-protein h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, Math.round((macros.protein.current / (macros.protein.target || 1)) * 100))}%` }} 
                    />
                  </div>
                </div>

                {/* Carbs Line */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-amber-400 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span>Carbohydrates</span>
                    </span>
                    <span className="text-content-secondary tabular-nums font-semibold">
                      <strong className="text-content-primary">{macros.carbs.current}g</strong> / {macros.carbs.target}g
                    </span>
                  </div>
                  <div className="w-full bg-app-bg h-2.5 rounded-full overflow-hidden border border-border-subtle">
                    <div 
                      className="bg-amber-400 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, Math.round((macros.carbs.current / (macros.carbs.target || 1)) * 100))}%` }} 
                    />
                  </div>
                </div>

                {/* Fats Line */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-purple-400 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-400" />
                      <span>Fats</span>
                    </span>
                    <span className="text-content-secondary tabular-nums font-semibold">
                      <strong className="text-content-primary">{macros.fat.current}g</strong> / {macros.fat.target}g
                    </span>
                  </div>
                  <div className="w-full bg-app-bg h-2.5 rounded-full overflow-hidden border border-border-subtle">
                    <div 
                      className="bg-purple-400 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, Math.round((macros.fat.current / (macros.fat.target || 1)) * 100))}%` }} 
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section C: Selected Micronutrients Row (FR-3.6 - FR-3.8) */}
            <section className="bg-app-surface rounded-2xl p-5 border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Info className="w-4 h-4 text-energy" />
                  <span className="text-xs font-bold uppercase tracking-wider text-content-secondary">
                    Essential Vitamins & Minerals (ICMR-NIN & DRI Verified)
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => setShowNutrientReorderModal(true)}
                    className="flex items-center space-x-1 text-xs text-content-secondary hover:text-content-primary font-semibold hover:underline"
                  >
                    <SlidersVertical className="w-3 h-3" />
                    <span>Reorder</span>
                  </button>
                  <button 
                    onClick={() => setShowAICoach(true)}
                    className="text-xs text-energy hover:underline font-semibold"
                  >
                    View Nutrient Advice →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                {micronutrients.map((m) => (
                  <div key={m.code} className="bg-app-bg p-3 rounded-xl border border-border-subtle flex flex-col justify-between space-y-2">
                    <div>
                      <div className="text-[11px] font-semibold text-content-primary truncate">{m.name}</div>
                      <div className="text-[10px] text-content-tertiary">{m.source}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-content-primary tabular-nums">
                        {m.current} <span className="text-[10px] text-content-secondary font-normal">/ {m.target}{m.unit}</span>
                      </div>
                      <div className="w-full bg-border-subtle h-1 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-emerald-500 h-full rounded-full" 
                          style={{ width: `${Math.min(100, m.percentage)}%` }} 
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section D: Meals Logging Engine (FR-4.1 - FR-4.9) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Meal Logging & Food Diary</h3>
                <button 
                  onClick={() => openFastLogFor()}
                  className="flex items-center space-x-1 text-xs text-energy font-bold hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Log via AI text prompt</span>
                </button>
              </div>

              {mealSections.length === 0 ? (
                <div className="bg-app-surface rounded-2xl p-8 text-center text-content-secondary border border-border-subtle">
                  No meal sections found. Click refresh or register to seed default sections.
                </div>
              ) : (
                mealSections.map((meal) => (
                  <div key={meal.mealId} className="bg-app-surface rounded-2xl p-5 border border-border-subtle space-y-4 shadow-sm">
                    <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-base text-content-primary">{meal.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-app-bg text-energy font-bold border border-border-subtle tabular-nums">
                            {meal.calories} kcal
                          </span>
                        </div>
                        <div className="text-[11px] text-content-secondary mt-0.5 space-x-2">
                          <span>{meal.protein}g Protein</span>
                          <span>•</span>
                          <span>{meal.carbs}g Carbs</span>
                          <span>•</span>
                          <span>{meal.fat}g Fat</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openFastLogFor(meal.mealId, meal.name)}
                          className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-energy/10 text-energy border border-energy/20 text-xs font-bold hover:bg-energy/20 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">AI Log</span>
                        </button>
                        <button
                          onClick={() => openFoodSearchFor(meal.mealId, meal.name)}
                          className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Food</span>
                        </button>
                      </div>
                    </div>

                    {/* Meal Items List */}
                    {meal.items.length === 0 ? (
                      <div className="text-xs text-content-tertiary text-center py-4 bg-app-bg/50 rounded-xl border border-dashed border-border-subtle">
                        No food items logged in {meal.name} yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {meal.items.map((item) => (
                          <div 
                            key={item.id} 
                            className="p-3 rounded-xl bg-app-bg/60 border border-border-subtle flex items-center justify-between text-xs hover:border-border-active transition-all"
                          >
                            <div>
                              <div className="font-semibold text-content-primary">{item.name}</div>
                              <div className="text-[10px] text-content-secondary mt-0.5">
                                {item.quantity} {item.unit} • {item.protein}g P • {item.carbs}g C • {item.fat}g F
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              <span className="font-bold text-energy tabular-nums">{item.calories} kcal</span>
                              <button
                                onClick={() => handleDeleteItem(item.id)}
                                className="text-content-tertiary hover:text-floorAlert p-1 rounded transition-colors"
                                title="Delete item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          /* Workouts Section */
          <div className="space-y-6">
            <WeeklyWorkoutPlanner
              workoutPlan={workoutPlan}
              onPlanUpdated={fetchAllData}
            />
          </div>
        )}
      </main>

      {/* Interactive Modals */}
      <FoodSearchModal
        isOpen={showFoodSearch}
        onClose={() => setShowFoodSearch(false)}
        mealId={activeMealIdForSearch || ''}
        mealName={activeMealNameForSearch}
        selectedDate={selectedDate}
        onSuccess={fetchAllData}
      />

      <FastLogModal
        isOpen={showFastLog}
        onClose={() => setShowFastLog(false)}
        mealId={activeMealIdForSearch || ''}
        mealName={activeMealNameForSearch}
        selectedDate={selectedDate}
        onSuccess={fetchAllData}
      />

      <TargetOverrideModal
        isOpen={showTargetOverride}
        onClose={() => setShowTargetOverride(false)}
        currentTargets={{
          calories: targetCalories,
          protein: macros.protein.target,
          carbs: macros.carbs.target,
          fat: macros.fat.target,
        }}
        onSuccess={fetchAllData}
      />

      <AICoachDrawer
        isOpen={showAICoach}
        onClose={() => setShowAICoach(false)}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />

      <HelpDeskModal
        isOpen={showHelpDeskModal}
        onClose={() => setShowHelpDeskModal(false)}
      />

      <WeightTrackerModal
        isOpen={showWeightModal}
        onClose={() => setShowWeightModal(false)}
        onSuccess={fetchAllData}
      />

      <NutrientReorderModal
        isOpen={showNutrientReorderModal}
        onClose={() => setShowNutrientReorderModal(false)}
        nutrients={micronutrients}
        onSaveOrder={() => fetchAllData()}
      />
    </div>
  );
}
