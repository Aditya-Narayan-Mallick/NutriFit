import { useState, useEffect, useMemo } from 'react';
import { App as CapApp } from '@capacitor/app';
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
  RefreshCw,
  Scale,
  Download,
  SlidersVertical,
  Sun,
  Moon,
  HelpCircle,
  Check,
  CheckCircle2,
  X,
  Loader2,
  Target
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
// Temporarily hidden: import { AIChatWidget } from './components/ai/AIChatWidget';
import { AuthModal } from './components/auth/AuthModal';
import { HelpDeskModal } from './components/helpdesk/HelpDeskModal';
import { WeightTrackerModal } from './components/profile/WeightTrackerModal';
import { NutrientReorderModal } from './components/nutrition/NutrientReorderModal';
import { WorkoutBurnTargetModal } from './components/workout/WorkoutBurnTargetModal';
import { WeeklyWorkoutPlanner } from './components/workout/WeeklyWorkoutPlanner';
import { AuthPage } from './pages/AuthPage';
import { AdminPage } from './pages/AdminPage';
import { LoginTransitionScreen } from './components/auth/LoginTransitionScreen';
import { ActiveSessionsModal } from './components/auth/ActiveSessionsModal';
import { ProfileModal } from './components/profile/ProfileModal';
import { UserAvatar } from './components/profile/AvatarSelector';
import { useLocation, useNavigate } from 'react-router-dom';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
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
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showBurnTargetModal, setShowBurnTargetModal] = useState(false);
  const [workoutBurnTarget, setWorkoutBurnTarget] = useState<number>(() => {
    const saved = localStorage.getItem('nutrifit_workout_burn_target');
    return saved ? Number(saved) : 0;
  });

  // Add Custom Meal Section state
  const [showAddMealSection, setShowAddMealSection] = useState(false);
  const [newMealSectionName, setNewMealSectionName] = useState('');
  const [addingMealSection, setAddingMealSection] = useState(false);

  // Initialize auth
  useEffect(() => {
    initAuth();
  }, []);

  // Android hardware back button handler
  useEffect(() => {
    let removeListener: (() => void) | undefined;
    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        CapApp.exitApp();
      }
    })
      .then((handle) => {
        removeListener = () => handle.remove();
      })
      .catch(() => {
        // Safe fallback in standard browser environment
      });

    return () => {
      if (removeListener) removeListener();
    };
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

  // Workout Calorie Burn Calculations & Weekly Timeline
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const workoutDailyStats = useMemo(() => {
    const sessions = workoutPlan?.sessions || [];
    // Filter sessions for today
    const todaySessions = sessions.filter(s => {
      if (!s.date) return false;
      const d = typeof s.date === 'string' ? s.date.split('T')[0] : new Date(s.date).toISOString().split('T')[0];
      return d === todayStr;
    });

    const completedToday = todaySessions.filter(s => s.status === 'COMPLETED');
    const caloriesBurntToday = completedToday.reduce((sum, s) => sum + (s.caloriesEst || 350), 0);
    const plannedCaloriesToday = todaySessions.reduce((sum, s) => sum + (s.caloriesEst || 350), 0);

    return {
      caloriesBurntToday,
      plannedCaloriesToday,
      todaySessionsCount: todaySessions.length,
      completedTodayCount: completedToday.length,
    };
  }, [workoutPlan, todayStr]);

  const effectiveBurnTarget = useMemo(() => {
    if (workoutBurnTarget > 0) return workoutBurnTarget;
    if (workoutDailyStats.plannedCaloriesToday > 0) return workoutDailyStats.plannedCaloriesToday;
    return 350;
  }, [workoutBurnTarget, workoutDailyStats.plannedCaloriesToday]);

  const weeklyWorkoutDays = useMemo(() => {
    const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    let monday: Date;
    if (weeklyData?.weekStart) {
      monday = new Date(weeklyData.weekStart);
    } else {
      const today = new Date();
      const currentDay = today.getDay(); // 0 is Sun, 1 is Mon
      const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      monday = new Date(today);
      monday.setDate(today.getDate() + diffToMonday);
    }
    monday.setHours(0, 0, 0, 0);

    const sessions = workoutPlan?.sessions || [];

    return daysOfWeek.map((dayName, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const dateStr = d.toISOString().split('T')[0];
      const isToday = dateStr === todayStr;
      const isSelected = dateStr === selectedDate;

      // Find matching session for this date
      const session = sessions.find(s => {
        if (!s.date) return false;
        const sDate = typeof s.date === 'string' ? s.date.split('T')[0] : new Date(s.date).toISOString().split('T')[0];
        return sDate === dateStr;
      });

      const isCompleted = session?.status === 'COMPLETED';
      const isInProgress = session?.status === 'IN_PROGRESS';
      const isPlanned = session && !isCompleted && !isInProgress;
      const calories = session ? (session.caloriesEst || 350) : 0;

      return {
        day: dayName,
        date: dateStr,
        dayNumber: d.getDate(),
        isToday,
        isSelected,
        session,
        isCompleted,
        isInProgress,
        isPlanned,
        calories,
      };
    });
  }, [weeklyData?.weekStart, todayStr, selectedDate, workoutPlan]);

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

  const handleCreateMealSection = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMealSectionName.trim()) return;
    setAddingMealSection(true);
    try {
      await nutritionService.createMealSection(newMealSectionName.trim());
      setNewMealSectionName('');
      setShowAddMealSection(false);
      await fetchAllData();
    } catch (err) {
      console.error('Failed to create meal section:', err);
    } finally {
      setAddingMealSection(false);
    }
  };

  const handleDeleteMealSection = async (sectionId: string) => {
    if (window.confirm('Are you sure you want to remove this meal section? Any logged items in it will also be deleted.')) {
      try {
        await nutritionService.deleteMealSection(sectionId);
        await fetchAllData();
      } catch (err) {
        console.error('Failed to delete meal section:', err);
      }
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

  // Dedicated Auth Routes (/login, /register, /auth, /signin, /signup, /reset-password, /forgot-password, /verify-email)
  const isAuthRoute = ['/login', '/register', '/auth', '/signin', '/signup', '/reset-password', '/forgot-password', '/verify-email'].includes(location.pathname.toLowerCase());

  // When explicitly navigating to an auth route, reset any stale session so the user gets a 100% clean login
  useEffect(() => {
    if (isAuthRoute && isAuthenticated && !isTransitioning) {
      logout();
    }
  }, [isAuthRoute]);

  if (isAuthRoute) {
    return <AuthPage />;
  }

  if (isLoading && isAuthenticated) {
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

  if (isTransitioning) {
    return (
      <LoginTransitionScreen 
        onFinish={() => {
          setTransitioning(false);
          if (isAuthRoute) {
            navigate('/', { replace: true });
          }
        }} 
      />
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-app-bg text-content-primary flex flex-col selection:bg-energy selection:text-white font-sans antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-app-surface/90 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-energy to-cyan-400 flex items-center justify-center shadow-md shadow-energy/20">
              <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <span className="text-base sm:text-lg font-bold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600 dark:from-white dark:via-slate-100 dark:to-slate-400 bg-clip-text text-transparent leading-none">
                  NutriFit
                </span>
                <span className="text-[10px] sm:text-xs font-semibold px-1.5 py-0.5 rounded-full bg-energy/10 text-energy border border-energy/20">
                  PRO
                </span>
              </div>
              <span className="hidden sm:block text-[10px] font-medium text-content-tertiary leading-none mt-1">
                Food meets fitness
              </span>
            </div>
          </div>

          {/* Module Switcher Tabs (Desktop only - Mobile uses bottom nav) */}
          <div className="hidden lg:flex items-center p-1 bg-app-bg rounded-xl border border-border-subtle">
            <button
              onClick={() => setActiveTab('nutrition')}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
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
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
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
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button 
              onClick={() => setShowAICoach(true)}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-energy/20 to-purple-500/20 border border-energy/30 text-xs font-bold text-energy hover:brightness-110 transition-all shadow-sm cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Coach</span>
            </button>

            <button 
              onClick={() => setShowWeightModal(true)}
              className="flex items-center space-x-1 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-emerald-500/50 text-xs font-semibold text-content-secondary hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              title="Log Weight Entry"
            >
              <Scale className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span className="hidden md:inline">Weigh In</span>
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
              className="p-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-colors cursor-pointer"
              title="Export GDPR Data (JSON)"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {/* Light / Dark Mode Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-all duration-200 cursor-pointer group"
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
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-app-bg border border-border-subtle hover:border-energy/50 text-xs font-semibold text-content-secondary hover:text-energy transition-colors cursor-pointer"
              title="User Help Desk & Inquiries"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Help</span>
            </button>

            {isAuthenticated ? (
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center space-x-1.5 p-1 pl-1 pr-1.5 sm:pr-2.5 rounded-full bg-app-bg border border-border-subtle hover:border-energy/60 transition-all cursor-pointer group"
                title="View Profile & Settings"
              >
                <UserAvatar
                  avatarId={user?.profile?.avatar}
                  fallbackInitials={user?.email?.slice(0, 2).toUpperCase() || 'NF'}
                  size="sm"
                />
                <span className="hidden md:inline text-xs font-semibold text-content-primary group-hover:text-energy transition-colors">Profile</span>
              </button>
            ) : (
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all cursor-pointer shadow-sm"
                title="Profile & Sign In"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Profile</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6 pb-24 lg:pb-8">
        {activeTab === 'nutrition' ? (
          <>
            {/* Date & Quick Action Header (Nutrition) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl sm:text-2xl font-bold tracking-tight">
                    {selectedDate === todayStr ? 'Today' : selectedDate}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                    {dailyData?.summary.goal || 'Maintenance'} • {targetCalories.toLocaleString()} kcal
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-content-secondary mt-0.5">
                  Live scientific calculation via Mifflin–St Jeor & DRI/ICMR-NIN standards
                </p>
              </div>

              <div className="flex items-center space-x-2 overflow-x-auto py-1">
                <button 
                  onClick={() => fetchAllData()}
                  className="p-2 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-all shrink-0 cursor-pointer"
                  title="Refresh Telemetry"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button 
                  onClick={() => setShowTargetOverride(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-xs font-semibold text-content-secondary hover:text-content-primary transition-all shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Set Target</span>
                </button>
                <button 
                  onClick={() => openFastLogFor()}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all shadow-sm shadow-energy/20 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Fast Log</span>
                </button>
              </div>
            </div>

            {/* 7-Day Adherence Timeline (FR-3.9 - FR-3.11) */}
            <section className="bg-app-surface rounded-2xl p-3 sm:p-4 border border-border-subtle">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-energy" />
                  <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-content-secondary">Weekly Adherence Timeline</span>
                </div>
                <span className="text-[10px] sm:text-xs text-content-secondary font-medium">
                  Week of {weeklyData?.weekStart || 'Current Week'}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {(weeklyData?.days || []).map((item) => {
                  const isSelected = selectedDate === item.date;
                  const isToday = item.status === 'today';
                  const dayPct = item.target > 0 ? Math.min(100, Math.round((item.kcal / item.target) * 100)) : 0;
                  return (
                    <button
                      key={item.date}
                      onClick={() => setSelectedDate(item.date)}
                      className={`flex flex-col items-center p-1 sm:p-2.5 rounded-lg sm:rounded-xl transition-all border text-center cursor-pointer ${
                        isSelected 
                          ? 'bg-app-surface-elev border-energy ring-1 ring-energy/50 shadow-sm' 
                          : 'bg-app-bg/50 border-border-subtle hover:border-border-active'
                      }`}
                    >
                      <span className={`text-[9px] sm:text-[11px] font-semibold ${isToday ? 'text-energy' : 'text-content-secondary'}`}>
                        {item.day}
                      </span>
                      <span className="text-[10px] sm:text-xs font-bold tabular-nums mt-0.5 truncate max-w-full">
                        {item.kcal > 0 ? item.kcal : '—'}
                      </span>
                      <div className="w-full bg-border-subtle h-1 sm:h-1.5 rounded-full mt-1.5 overflow-hidden">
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

            {/* Section A: Segmented Calorie Source Bar (FR-3.1 - FR-3.3) */}
            <section className="bg-app-surface rounded-2xl p-4 sm:p-5 border border-border-subtle space-y-3">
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {/* Circular Gauge */}
              <div className="bg-app-surface rounded-2xl p-4 sm:p-6 border border-border-subtle flex flex-col items-center justify-center relative shadow-sm">
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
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
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">{consumedCalories.toLocaleString()}</span>
                    <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider text-content-secondary mt-0.5">kcal consumed</span>
                    <span className="text-[10px] sm:text-[11px] text-content-tertiary mt-0.5 sm:mt-1">of {targetCalories.toLocaleString()} target</span>
                  </div>
                </div>

                <div className="mt-3 sm:mt-4 flex items-center space-x-6 text-xs text-content-secondary">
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
              <div className="md:col-span-2 bg-app-surface rounded-2xl p-4 sm:p-6 border border-border-subtle flex flex-col justify-between space-y-4 shadow-sm">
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
                        {!meal.isDefault && (
                          <button
                            onClick={() => handleDeleteMealSection(meal.mealId)}
                            className="p-1.5 rounded-lg text-content-tertiary hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title={`Remove ${meal.name} section`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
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

              {/* Add Another Meal Section in last (Custom Meal Slots) */}
              {!showAddMealSection ? (
                <button
                  type="button"
                  onClick={() => setShowAddMealSection(true)}
                  className="w-full py-4 px-5 rounded-2xl border-2 border-dashed border-border-subtle hover:border-energy/60 hover:bg-energy/5 transition-all flex items-center justify-center space-x-2 text-content-secondary hover:text-energy group font-bold text-xs tracking-wide shadow-sm"
                >
                  <div className="w-6 h-6 rounded-lg bg-energy/10 text-energy flex items-center justify-center border border-energy/20 group-hover:scale-110 transition-transform">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <span>+ Add Another Meal Section</span>
                </button>
              ) : (
                <div className="bg-app-surface rounded-2xl p-5 border border-energy/40 space-y-4 shadow-xl animate-in fade-in duration-200">
                  <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
                        <Utensils className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm text-content-primary">Add New Meal Section</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setShowAddMealSection(false); setNewMealSectionName(''); }}
                      className="p-1 rounded-lg text-content-tertiary hover:text-content-primary hover:bg-app-bg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Preset quick suggestions */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-content-secondary">Popular suggestions:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {['Pre-Workout', 'Post-Workout', 'Late Night Snack', 'Brunch', 'Evening Tea & Snacks', 'Meal 5'].map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => setNewMealSectionName(suggestion)}
                          className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                            newMealSectionName === suggestion
                              ? 'bg-energy text-white border-energy font-bold shadow-sm'
                              : 'bg-app-bg border-border-subtle text-content-secondary hover:text-content-primary hover:border-energy/40'
                          }`}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Input form */}
                  <form onSubmit={handleCreateMealSection} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={newMealSectionName}
                      onChange={(e) => setNewMealSectionName(e.target.value)}
                      placeholder="Meal name (e.g. Pre-Workout, Late Night Snack)..."
                      autoFocus
                      maxLength={40}
                      className="flex-1 bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-xs text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/40"
                    />
                    <button
                      type="submit"
                      disabled={addingMealSection || !newMealSectionName.trim()}
                      className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50 shrink-0"
                    >
                      {addingMealSection ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Adding...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Add Meal</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddMealSection(false); setNewMealSectionName(''); }}
                      className="px-3.5 py-2.5 rounded-xl bg-app-bg border border-border-subtle text-xs text-content-secondary hover:text-content-primary font-semibold transition-colors"
                    >
                      Cancel
                    </button>
                  </form>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Workouts Section */
          <div className="space-y-4 sm:space-y-6">
            {/* Date & Workout Quick Header: Shows Total Calories Burnt Today & Target */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl sm:text-2xl font-bold tracking-tight">
                    {selectedDate === todayStr ? 'Today' : selectedDate}
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold flex items-center gap-1.5 shadow-sm">
                    <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
                    <span>Total Burnt Today: {workoutDailyStats.caloriesBurntToday.toLocaleString()} kcal</span>
                  </span>

                  {/* Interactive Target Badge */}
                  <button
                    type="button"
                    onClick={() => setShowBurnTargetModal(true)}
                    className="text-xs px-2.5 py-1 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-medium flex items-center gap-1.5 transition-all cursor-pointer group"
                    title="Click to set your daily calorie burn target"
                  >
                    <Target className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                    <span>Target: {effectiveBurnTarget.toLocaleString()} kcal</span>
                    <span className="text-[10px] text-cyan-400/80 bg-cyan-950/60 px-1.5 py-0.2 rounded border border-cyan-500/30 font-bold">Set</span>
                  </button>

                  {workoutDailyStats.completedTodayCount > 0 && (
                    <span className="text-xs px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{workoutDailyStats.completedTodayCount} session completed</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-content-secondary mt-0.5">
                  Scientifically calculated active metabolic burn via ACSM MET & kinetic load standards
                </p>
              </div>

              <div className="flex items-center space-x-2 overflow-x-auto py-1">
                <button 
                  onClick={() => fetchAllData()}
                  className="p-2 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-content-secondary hover:text-content-primary transition-all shrink-0 cursor-pointer"
                  title="Refresh Telemetry"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowBurnTargetModal(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-app-surface border border-border-subtle hover:border-border-active text-xs font-semibold text-content-secondary hover:text-content-primary transition-all shrink-0 cursor-pointer"
                  title="Set Daily Calorie Burn Target"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Set Burn Target</span>
                </button>
              </div>
            </div>

            {/* Weekly Workout Timeline */}
            <section className="bg-app-surface rounded-2xl p-3 sm:p-4 border border-border-subtle">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <div className="flex items-center space-x-2">
                  <Dumbbell className="w-4 h-4 text-emerald-400" />
                  <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-content-secondary">
                    Weekly Workout Timeline
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowBurnTargetModal(true)}
                    className="text-[10px] sm:text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                    title="Change calorie burn target"
                  >
                    <Target className="w-3 h-3 text-cyan-400" />
                    <span>Target: {effectiveBurnTarget} kcal/day</span>
                  </button>
                  <span className="text-slate-600">•</span>
                  <span className="text-[10px] sm:text-xs text-content-secondary font-medium">
                    Week of {weeklyData?.weekStart || 'Current Week'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {weeklyWorkoutDays.map((item) => {
                  const dayBurnTarget = effectiveBurnTarget > 0 ? effectiveBurnTarget : 350;
                  const dayBurnPct = item.calories > 0 ? Math.min(100, Math.round((item.calories / dayBurnTarget) * 100)) : 0;

                  return (
                    <button
                      key={item.date}
                      onClick={() => setSelectedDate(item.date)}
                      title={`${item.day} (${item.date}): ${item.calories} kcal / ${dayBurnTarget} kcal target (${dayBurnPct}%)`}
                      className={`flex flex-col items-center justify-between p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl transition-all border text-center cursor-pointer min-h-[64px] sm:min-h-[72px] ${
                        item.isSelected 
                          ? 'bg-app-surface-elev border-emerald-500 ring-1 ring-emerald-500/50 shadow-sm' 
                          : 'bg-app-bg/50 border-border-subtle hover:border-border-active'
                      }`}
                    >
                      <span className={`text-[10px] sm:text-xs font-semibold ${item.isToday ? 'text-emerald-400 font-bold' : 'text-content-secondary'}`}>
                        {item.day}
                      </span>
                      
                      {/* Calorie Value: Only calorie shown, cleanly formatted with no truncation */}
                      <div className="my-auto py-0.5 text-center leading-tight">
                        <span className={`text-[11px] sm:text-xs font-black tabular-nums tracking-tight ${
                          item.isCompleted 
                            ? 'text-emerald-400' 
                            : item.calories > 0 
                            ? 'text-cyan-300' 
                            : 'text-content-tertiary'
                        }`}>
                          {item.calories}
                        </span>
                        <span className="text-[8px] sm:text-[9px] text-content-tertiary ml-0.5 font-medium">kcal</span>
                      </div>

                      {/* Visual Progress Bar accurately reflecting Calorie Burn Target */}
                      <div className="w-full bg-border-subtle h-1 sm:h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${
                            item.isCompleted 
                              ? 'bg-emerald-500 shadow-sm shadow-emerald-500/40' 
                              : item.isInProgress
                              ? 'bg-amber-400 animate-pulse'
                              : item.calories > 0
                              ? 'bg-gradient-to-r from-cyan-500 to-emerald-400'
                              : 'bg-transparent'
                          }`}
                          style={{ width: `${item.isCompleted ? 100 : dayBurnPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Workout Planner Component */}
            <WeeklyWorkoutPlanner
              workoutPlan={workoutPlan}
              onPlanUpdated={fetchAllData}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Hidden on lg+ desktop) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-surface/95 backdrop-blur-xl border-t border-border-subtle px-3 py-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] shadow-2xl">
        <div className="grid grid-cols-5 items-center max-w-md mx-auto">
          {/* Nutrition Tab */}
          <button
            onClick={() => setActiveTab('nutrition')}
            className={`flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
              activeTab === 'nutrition'
                ? 'text-energy font-bold'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
          >
            <div className={`p-1 rounded-xl transition-all ${activeTab === 'nutrition' ? 'bg-energy/10' : ''}`}>
              <Utensils className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">Nutrition</span>
          </button>

          {/* Workouts Tab */}
          <button
            onClick={() => setActiveTab('workouts')}
            className={`flex flex-col items-center justify-center py-1 transition-all cursor-pointer ${
              activeTab === 'workouts'
                ? 'text-protein font-bold'
                : 'text-content-secondary hover:text-content-primary font-medium'
            }`}
          >
            <div className={`p-1 rounded-xl transition-all ${activeTab === 'workouts' ? 'bg-protein/10' : ''}`}>
              <Dumbbell className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5">Workouts</span>
          </button>

          {/* Center Action: AI Fast Log */}
          <button
            onClick={() => openFastLogFor()}
            className="flex flex-col items-center justify-center py-0.5 group cursor-pointer"
          >
            <div className="w-10 h-10 -mt-3 rounded-2xl bg-gradient-to-tr from-energy to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-energy/30 group-active:scale-95 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-[10px] text-content-primary font-bold mt-0.5">Fast Log</span>
          </button>

          {/* AI Coach */}
          <button
            onClick={() => setShowAICoach(true)}
            className="flex flex-col items-center justify-center py-1 text-content-secondary hover:text-content-primary transition-all cursor-pointer"
          >
            <div className="p-1 rounded-xl">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <span className="text-[10px] mt-0.5 font-medium">Coach</span>
          </button>

          {/* Profile */}
          <button
            onClick={() => setShowProfileModal(true)}
            className="flex flex-col items-center justify-center py-1 text-content-secondary hover:text-content-primary transition-all cursor-pointer"
          >
            <div className="p-1 rounded-xl">
              <UserIcon className="w-5 h-5" />
            </div>
            <span className="text-[10px] mt-0.5 font-medium">Profile</span>
          </button>
        </div>
      </nav>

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
        mealSections={mealSections.map(m => ({ id: m.mealId, name: m.name }))}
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

      <WorkoutBurnTargetModal
        isOpen={showBurnTargetModal}
        onClose={() => setShowBurnTargetModal(false)}
        currentTarget={effectiveBurnTarget}
        plannedToday={workoutDailyStats.plannedCaloriesToday}
        onSave={(newTarget) => {
          setWorkoutBurnTarget(newTarget);
          localStorage.setItem('nutrifit_workout_burn_target', String(newTarget));
        }}
      />

      <AICoachDrawer
        isOpen={showAICoach}
        onClose={() => setShowAICoach(false)}
      />

      {/* Floating Evidence-Based Health Advisor Chatbot (temporarily hidden)
      <AIChatWidget dailyData={dailyData} />
      */}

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

      <ActiveSessionsModal
        isOpen={showSessionsModal}
        onClose={() => setShowSessionsModal(false)}
      />

      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onOpenDevices={() => setShowSessionsModal(true)}
        onOpenAuthModal={() => setShowAuthModal(true)}
      />
    </div>
  );
}
