import React, { useState, useEffect } from 'react';
import {
  WorkoutPlan,
  WorkoutSession,
  SessionItem,
  Goal,
  Discipline,
  Level,
} from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { formatFriendlyMuscleName } from '../../utils/workoutMath';
import { ExerciseLibraryView } from './ExerciseLibraryView';
import { ExerciseGuideModal } from './ExerciseGuideModal';
import { ExerciseSwapModal } from './ExerciseSwapModal';
import { ActiveWorkoutSessionModal } from './ActiveWorkoutSessionModal';
import { MuscleAnatomyMap } from './MuscleAnatomyMap';
import { AddExerciseModal } from './AddExerciseModal';
import { AddTrainingDayModal } from './AddTrainingDayModal';
import { EditSessionModal } from './EditSessionModal';
import { EditSessionItemModal } from './EditSessionItemModal';
import {
  Dumbbell,
  Calendar,
  Sparkles,
  Flame,
  Clock,
  Play,
  CheckCircle2,
  RefreshCw,
  Trophy,
  Activity,
  HelpCircle,
  Plus,
  Edit2,
  Trash2,
  Settings2,
  Gauge,
  HeartPulse,
} from 'lucide-react';

interface WeeklyWorkoutPlannerProps {
  workoutPlan?: WorkoutPlan | null;
  onPlanUpdated?: () => void;
}

export const WeeklyWorkoutPlanner: React.FC<WeeklyWorkoutPlannerProps> = ({
  workoutPlan: initialPlan,
  onPlanUpdated,
}) => {
  const [currentPlan, setCurrentPlan] = useState<WorkoutPlan | null>(initialPlan || null);
  const [activeTab, setActiveTab] = useState<'plan' | 'library' | 'analytics'>('plan');
  const [loading, setLoading] = useState(false);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [swapItem, setSwapItem] = useState<SessionItem | null>(null);
  const [guideExerciseId, setGuideExerciseId] = useState<string | null>(null);
  
  // Customization Modals
  const [addExerciseSession, setAddExerciseSession] = useState<{ id: string; name: string } | null>(null);
  const [editSession, setEditSession] = useState<WorkoutSession | null>(null);
  const [editItem, setEditItem] = useState<SessionItem | null>(null);

  // Generator Form State
  const [genGoal, setGenGoal] = useState<Goal>('MUSCLE_GROWTH');
  const [genDiscipline, setGenDiscipline] = useState<Discipline>('GYM');
  const [genLevel, setGenLevel] = useState<Level>('BEGINNER');
  const [genDays, setGenDays] = useState<number>(3);
  const [genInjuries] = useState<string[]>([]);
  const [genEquipment] = useState<string[]>([
    'BARBELL',
    'DUMBBELL',
    'BENCH',
    'CABLE',
    'BODYWEIGHT',
  ]);

  const [genError, setGenError] = useState<string | null>(null);

  // Analytics State
  const [analyticsData, setAnalyticsData] = useState<any>(null);

  const loadActivePlan = async () => {
    setLoading(true);
    try {
      const res = await workoutService.getActivePlan();
      setCurrentPlan(res.plan);
    } catch (err) {
      console.error('Failed to load active plan:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      const data = await workoutService.getProgressSummary();
      setAnalyticsData(data);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    }
  };

  useEffect(() => {
    if (initialPlan !== undefined) {
      setCurrentPlan(initialPlan);
      setLoading(false);
    } else {
      loadActivePlan();
    }
  }, [initialPlan]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      loadAnalytics();
    }
  }, [activeTab]);

  const handleGeneratePlan = async () => {
    setLoading(true);
    setGenError(null);
    try {
      const monday = new Date();
      const day = monday.getDay();
      const diff = monday.getDate() - day + (day === 0 ? -6 : 1);
      monday.setDate(diff);

      const res = await workoutService.generatePlan({
        goal: genGoal,
        discipline: genDiscipline,
        level: genLevel,
        daysPerWeek: genDays,
        availableEquipment: genEquipment,
        injuries: genInjuries,
        weekStart: monday.toISOString().split('T')[0],
      });

      if (res?.plan) {
        setCurrentPlan(res.plan);
        setShowGenerateModal(false);
        if (onPlanUpdated) onPlanUpdated();
      } else {
        setGenError('Unable to generate plan. Please try again.');
      }
    } catch (err: any) {
      console.error('Failed to generate workout plan:', err);
      setGenError(err?.response?.data?.message || err?.message || 'Server error while generating plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRemoveExercise = async (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await workoutService.removeExerciseFromSession(itemId);
      loadActivePlan();
      if (onPlanUpdated) onPlanUpdated();
    } catch (err) {
      console.error('Failed to remove exercise:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Navigation Sub-Tabs & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setActiveTab('plan')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-2xl transition-all whitespace-nowrap ${
              activeTab === 'plan'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" /> Weekly Schedule
          </button>
          <button
            onClick={() => setActiveTab('library')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-2xl transition-all whitespace-nowrap ${
              activeTab === 'library'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Dumbbell className="w-4 h-4" /> Exercise Library
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-2xl transition-all whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" /> Muscle Map & Progress
          </button>
        </div>

        {activeTab === 'plan' && (
          <div className="flex items-center gap-2">
            {currentPlan && (
              <button
                onClick={() => setShowAddDayModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs border border-cyan-500/30 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Training Day
              </button>
            )}
            <button
              onClick={() => setShowGenerateModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs transition-all shadow-md shadow-emerald-500/20"
            >
              <Sparkles className="w-4 h-4" />
              {currentPlan ? 'Regenerate Workout Routine' : 'Build Smart Routine'}
            </button>
          </div>
        )}
      </div>

      {/* ── TAB 1: WEEKLY PLAN VIEW ── */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-slate-900/40 rounded-3xl border border-slate-800">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs text-slate-400">Loading your workout schedule...</p>
            </div>
          ) : !currentPlan || currentPlan.sessions.length === 0 ? (
            <div className="text-center py-16 px-4 bg-slate-900/40 rounded-3xl border border-slate-800 space-y-4">
              <div className="inline-flex p-4 rounded-3xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Dumbbell className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">No Active Workout Plan</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                  Build a personalized routine tailored to your fitness goal, schedule, and equipment — or create your own custom routine from scratch.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={() => setShowGenerateModal(true)}
                  className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/30 transition-all"
                >
                  Build Smart Routine 🚀
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentPlan.sessions.map((session) => {
                const isComplete = session.status === 'COMPLETED';
                const sessionDate = new Date(session.date);
                const dayName = sessionDate.toLocaleDateString('en-US', { weekday: 'long' });

                return (
                  <div
                    key={session.id}
                    className={`rounded-3xl border p-5 flex flex-col justify-between transition-all group/card ${
                      isComplete
                        ? 'bg-emerald-950/15 border-emerald-500/30 shadow-lg shadow-emerald-500/5'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 shadow-xl'
                    }`}
                  >
                    <div>
                      {/* Session Top Bar */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] px-3 py-1 rounded-full font-bold uppercase tracking-wider bg-slate-800/90 text-cyan-300 border border-slate-700/60">
                            {dayName}
                          </span>
                          {isComplete && (
                            <span className="flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Done
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400 font-medium flex items-center gap-1 bg-slate-800/50 px-2 py-0.5 rounded-lg border border-slate-700/40">
                            <Flame className="w-3.5 h-3.5 text-amber-400" />
                            ~{session.caloriesEst || 350} kcal
                          </span>
                          <button
                            onClick={() => setEditSession(session)}
                            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                            title="Edit or rename this training day"
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Day Title & Duration */}
                      <h3 className="text-lg font-black text-white">{session.name}</h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-400/80" />
                        {session.durationMin || 45} mins • {session.items.length} exercises
                      </p>

                      {/* Items Stepper */}
                      <div className="mt-4 space-y-2.5 border-t border-slate-800/80 pt-3">
                        {session.items.length === 0 ? (
                          <div className="text-center py-6 border border-dashed border-slate-800 rounded-2xl">
                            <p className="text-xs text-slate-500">No exercises added to this day yet.</p>
                          </div>
                        ) : (
                          session.items.map((item, idx) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between gap-2.5 group hover:bg-slate-800/80 hover:border-slate-600/60 transition-all shadow-sm"
                            >
                              {/* Exercise Info */}
                              <div
                                onClick={() => setGuideExerciseId(item.exerciseId)}
                                className="cursor-pointer flex-1 min-w-0"
                                title="Click to view form guide & video"
                              >
                                <div className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 transition-colors truncate">
                                  <span className="text-slate-400 font-semibold mr-1.5">{idx + 1}.</span>
                                  {item.exercise?.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  {/* Sets & Reps Pill - Clickable to edit */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditItem(item);
                                    }}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-700/80 px-2 py-0.5 rounded-md border border-slate-700/60 transition-all"
                                    title="Click to edit sets and reps"
                                  >
                                    <span>{item.targetSets} sets × {item.targetReps} reps</span>
                                    <Edit2 className="w-2.5 h-2.5 text-cyan-400/80" />
                                  </button>
                                  {/* Friendly Muscle Name Tag */}
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    {formatFriendlyMuscleName(item.exercise?.primarySubPart?.name)}
                                  </span>
                                </div>
                              </div>

                              {/* Action Buttons Toolbar */}
                              <div className="flex items-center gap-1 shrink-0 bg-slate-900/80 p-1 rounded-xl border border-slate-800/80">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setGuideExerciseId(item.exerciseId);
                                  }}
                                  className="p-1.5 rounded-lg text-cyan-400 hover:bg-cyan-500/20 transition-colors"
                                  title="How to do this exercise (Form & Tips)"
                                  aria-label="Form Guide"
                                >
                                  <HelpCircle className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSwapItem(item);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/15 transition-colors"
                                  title="Swap with another exercise"
                                  aria-label="Swap Exercise"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditItem(item);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/15 transition-colors"
                                  title="Edit sets and reps"
                                  aria-label="Edit Sets"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleQuickRemoveExercise(item.id, e)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                                  title="Remove from workout"
                                  aria-label="Remove Exercise"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}

                        {/* + Add Exercise to Day Button */}
                        <button
                          onClick={() => setAddExerciseSession({ id: session.id, name: session.name })}
                          className="w-full py-2.5 px-3 rounded-2xl border border-dashed border-slate-700/80 hover:border-emerald-500/60 bg-slate-800/30 hover:bg-emerald-500/10 text-slate-300 hover:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Plus className="w-4 h-4" />
                          Add Exercise to {dayName}
                        </button>
                      </div>
                    </div>

                    {/* Start / Review Button */}
                    <div className="mt-5 pt-3 border-t border-slate-800/80">
                      <button
                        onClick={() => setActiveSession(session)}
                        className={`w-full py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                          isComplete
                            ? 'bg-slate-800 hover:bg-slate-700 text-emerald-400'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        {isComplete ? 'Workout Done (Review / Re-Log)' : 'Start Workout'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Add New Day Card Shortcut */}
              <div
                onClick={() => setShowAddDayModal(true)}
                className="rounded-3xl border border-dashed border-slate-800 hover:border-cyan-500/50 bg-slate-900/30 hover:bg-cyan-500/5 p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all min-h-[300px]"
              >
                <div className="p-4 rounded-full bg-slate-800 text-cyan-400 shadow-md">
                  <Plus className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <h4 className="text-sm font-bold text-white">Add Custom Training Day</h4>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[200px]">
                    Add arms, active recovery, HIIT, or any custom day combination to your week.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: EXERCISE LIBRARY ── */}
      {activeTab === 'library' && <ExerciseLibraryView />}

      {/* ── TAB 3: MUSCLE HEATMAP & PROGRESS ANALYTICS ── */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* 1. ACWR Workload Card */}
          <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <Gauge className="w-4 h-4" />
                  </span>
                  <span className="text-xs uppercase tracking-wider font-bold text-cyan-400">
                    TRAINING LOAD & INTENSITY
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-1">Fatigue & Recovery Balance</h3>
                <p className="text-xs text-slate-400 mt-0.5 max-w-xl">
                  {analyticsData?.acwr?.message ||
                    'Tracks your recent 7-day workout volume against your monthly average to prevent overtraining and injury.'}
                </p>
              </div>

              {analyticsData?.acwr && (
                <div className="flex items-center gap-4 flex-wrap bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">This Week (7d)</span>
                    <div className="text-base font-black text-white font-mono">
                      {analyticsData.acwr.acuteLoad} AU
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-700" />
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Monthly Avg (28d)</span>
                    <div className="text-base font-black text-white font-mono">
                      {analyticsData.acwr.chronicLoad} AU
                    </div>
                  </div>
                  <div className="w-px h-8 bg-slate-700" />
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Load Ratio</span>
                    <div className={`text-lg font-black font-mono ${
                      analyticsData.acwr.zone === 'SWEET_SPOT'
                        ? 'text-emerald-400'
                        : analyticsData.acwr.zone === 'UNDER_TRAINING'
                        ? 'text-cyan-400'
                        : analyticsData.acwr.zone === 'CAUTION'
                        ? 'text-amber-400'
                        : 'text-rose-400'
                    }`}>
                      {analyticsData.acwr.ratio}
                    </div>
                  </div>
                  <div className="text-center">
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider ${
                      analyticsData.acwr.zone === 'SWEET_SPOT'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : analyticsData.acwr.zone === 'UNDER_TRAINING'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : analyticsData.acwr.zone === 'CAUTION'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    }`}>
                      {analyticsData.acwr.zone === 'SWEET_SPOT'
                        ? 'Optimal Zone'
                        : analyticsData.acwr.zone === 'UNDER_TRAINING'
                        ? 'Light Load'
                        : analyticsData.acwr.zone === 'CAUTION'
                        ? 'High Fatigue'
                        : 'Rest Needed'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Interactive Anatomy Map & PRs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Heatmap & Recovery Map Card */}
            <div className="lg:col-span-2 p-6 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">Weekly Muscle Coverage Map</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Interactive view of muscles trained this week and their current recovery readiness.
                  </p>
                </div>
              </div>

              <div className="flex justify-center py-2">
                <MuscleAnatomyMap
                  volumeHeatmap={analyticsData?.weeklyMuscleVolume || {}}
                  recoveryReadiness={analyticsData?.recoveryReadiness}
                  size="lg"
                />
              </div>
            </div>

            {/* PR Card */}
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-md flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2 mb-1">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  Personal Records (PRs)
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Estimated 1-rep maximum (1RM) personal bests based on your logged sets.
                </p>

                {analyticsData?.personalRecords && analyticsData.personalRecords.length > 0 ? (
                  <div className="space-y-2.5">
                    {analyticsData.personalRecords.map((pr: any, i: number) => (
                      <div
                        key={i}
                        className="p-3 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{pr.exercise?.name}</div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(pr.date).toLocaleDateString()}
                          </span>
                        </div>
                        <span className="text-sm font-black text-amber-400 font-mono">
                          {pr.value} kg
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-xs text-slate-400">
                    Complete workout sessions to track your personal records here.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Muscle Recovery Readiness Status Grid */}
          {analyticsData?.recoveryReadiness && analyticsData.recoveryReadiness.length > 0 && (
            <div className="p-6 rounded-3xl bg-slate-900/60 border border-slate-800 backdrop-blur-md space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">Muscle Recovery Status</h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  Hours rested since your last workout
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {analyticsData.recoveryReadiness.map((m: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate mr-2">
                        {formatFriendlyMuscleName(m.muscleName)}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        m.status === 'READY'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : m.status === 'RECOVERING'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {m.status === 'READY' ? 'Ready' : m.status === 'RECOVERING' ? 'Recovering' : 'Fatigued'}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${m.recoveryPercentage}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          m.status === 'READY'
                            ? 'bg-emerald-500'
                            : m.status === 'RECOVERING'
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                        }`}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{m.hoursElapsed}h rested</span>
                      <span className="font-bold text-slate-300">{m.recoveryPercentage}% recovered</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── GENERATE PLAN MODAL ── */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
            <div>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                SMART WORKOUT BUILDER
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight mt-1">Build Your Workout Routine</h2>
              <p className="text-xs text-slate-400">Personalized routine balanced for your fitness goals, level, and equipment.</p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Discipline */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Workout Style</label>
                <select
                  value={genDiscipline}
                  onChange={(e) => setGenDiscipline(e.target.value as Discipline)}
                  className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium"
                >
                  <option value="GYM">Gym (Weights & Machines)</option>
                  <option value="CALISTHENICS">Bodyweight / Calisthenics</option>
                  <option value="YOGA">Yoga & Mobility Sequences</option>
                  <option value="CARDIO">Cardio & Conditioning</option>
                </select>
              </div>

              {/* Goal */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Primary Fitness Goal</label>
                <select
                  value={genGoal}
                  onChange={(e) => setGenGoal(e.target.value as Goal)}
                  className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium"
                >
                  <option value="MUSCLE_GROWTH">Build Muscle (Hypertrophy)</option>
                  <option value="FAT_LOSS">Fat Loss & Conditioning</option>
                  <option value="LEAN_MUSCLE">Lean Muscle & Athletic Strength</option>
                  <option value="BULK">Heavy Mass Bulking</option>
                  <option value="MAINTAIN">General Fitness & Health</option>
                </select>
              </div>

              {/* Days Per Week */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  Training Frequency: <strong className="text-emerald-400">{genDays} Days / Week</strong>
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setGenDays(d)}
                      className={`py-2 rounded-xl font-bold text-xs transition-all ${
                        genDays === d
                          ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {d} Days
                    </button>
                  ))}
                </div>
              </div>

              {/* Level */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">Experience Level</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as Level[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setGenLevel(lvl)}
                      className={`py-2 rounded-xl font-bold text-xs transition-all ${
                        genLevel === lvl
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {lvl === 'BEGINNER' ? 'Beginner' : lvl === 'INTERMEDIATE' ? 'Intermediate' : 'Advanced'}
                    </button>
                  ))}
                </div>
              </div>

              {genError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                  {genError}
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleGeneratePlan}
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
              >
                {loading ? 'Creating Routine...' : 'Build My Routine 🚀'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CUSTOMIZATION MODALS ── */}
      {addExerciseSession && (
        <AddExerciseModal
          sessionId={addExerciseSession.id}
          sessionName={addExerciseSession.name}
          onClose={() => setAddExerciseSession(null)}
          onAdded={() => {
            loadActivePlan();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {showAddDayModal && currentPlan && (
        <AddTrainingDayModal
          planId={currentPlan.id}
          onClose={() => setShowAddDayModal(false)}
          onAdded={() => {
            loadActivePlan();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {editSession && (
        <EditSessionModal
          session={editSession}
          onClose={() => setEditSession(null)}
          onUpdated={() => {
            loadActivePlan();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {editItem && (
        <EditSessionItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onUpdated={() => {
            loadActivePlan();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {/* Standard Modals */}
      {activeSession && (
        <ActiveWorkoutSessionModal
          session={activeSession}
          onClose={() => setActiveSession(null)}
          onSessionFinished={() => {
            loadActivePlan();
            loadAnalytics();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {swapItem && (
        <ExerciseSwapModal
          item={swapItem}
          onClose={() => setSwapItem(null)}
          onSwapped={() => {
            loadActivePlan();
            if (onPlanUpdated) onPlanUpdated();
          }}
        />
      )}

      {guideExerciseId && (
        <ExerciseGuideModal
          exerciseId={guideExerciseId}
          onClose={() => setGuideExerciseId(null)}
        />
      )}
    </div>
  );
};
