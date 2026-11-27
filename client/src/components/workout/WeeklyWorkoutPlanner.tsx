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
  X,
} from 'lucide-react';

interface WeeklyWorkoutPlannerProps {
  workoutPlan?: WorkoutPlan | null;
  onPlanUpdated?: () => void;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}

export const WeeklyWorkoutPlanner: React.FC<WeeklyWorkoutPlannerProps> = ({
  workoutPlan: initialPlan,
  onPlanUpdated,
  selectedDate,
  onSelectDate,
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

  // Routine Builder Mode: 'ai' or 'manual'
  const [buildMode, setBuildMode] = useState<'ai' | 'manual'>('ai');
  const [manualSplitPreset, setManualSplitPreset] = useState<'ppl' | 'upper_lower' | 'full_body' | 'arnold' | 'bro' | 'custom'>('ppl');
  const [manualDays, setManualDays] = useState<Array<{ name: string; dayOffset: number }>>([
    { name: 'Push Day (Chest, Shoulders & Triceps)', dayOffset: 0 },
    { name: 'Pull Day (Back & Biceps)', dayOffset: 1 },
    { name: 'Legs Day (Quads, Hamstrings & Calves)', dayOffset: 2 },
  ]);
  const [manualIncludeExercises, setManualIncludeExercises] = useState(true);

  const applySplitPreset = (preset: 'ppl' | 'upper_lower' | 'full_body' | 'arnold' | 'bro' | 'custom', count?: number) => {
    setManualSplitPreset(preset);
    const dayCount = count ?? manualDays.length;
    let newDays: Array<{ name: string; dayOffset: number }> = [];

    if (preset === 'ppl') {
      if (dayCount <= 3) {
        newDays = [
          { name: 'Push Day (Chest, Shoulders & Triceps)', dayOffset: 0 },
          { name: 'Pull Day (Back & Biceps)', dayOffset: 1 },
          { name: 'Legs Day (Quads, Hamstrings & Calves)', dayOffset: 2 },
        ].slice(0, dayCount);
      } else {
        const full = [
          { name: 'Push Day A (Chest & Triceps)', dayOffset: 0 },
          { name: 'Pull Day A (Back & Biceps)', dayOffset: 1 },
          { name: 'Legs Day A (Quads & Calves)', dayOffset: 2 },
          { name: 'Push Day B (Shoulders & Chest)', dayOffset: 3 },
          { name: 'Pull Day B (Upper Back & Core)', dayOffset: 4 },
          { name: 'Legs Day B (Hamstrings & Glutes)', dayOffset: 5 },
          { name: 'Core & Mobility', dayOffset: 6 },
        ];
        newDays = full.slice(0, dayCount);
      }
    } else if (preset === 'upper_lower') {
      const full = [
        { name: 'Upper Body (Chest & Back Focus)', dayOffset: 0 },
        { name: 'Lower Body (Quads & Calves)', dayOffset: 1 },
        { name: 'Upper Body (Shoulders & Arms Focus)', dayOffset: 3 },
        { name: 'Lower Body (Hamstrings & Glutes)', dayOffset: 4 },
        { name: 'Arms & Core Finisher', dayOffset: 5 },
        { name: 'Cardio & Mobility', dayOffset: 6 },
      ];
      newDays = full.slice(0, dayCount);
    } else if (preset === 'full_body') {
      const full = [
        { name: 'Full Body (Session A)', dayOffset: 0 },
        { name: 'Full Body (Session B)', dayOffset: 2 },
        { name: 'Full Body (Session C)', dayOffset: 4 },
        { name: 'Core & Conditioning', dayOffset: 5 },
        { name: 'Active Recovery', dayOffset: 6 },
      ];
      newDays = full.slice(0, dayCount);
    } else if (preset === 'arnold') {
      const full = [
        { name: 'Chest & Back', dayOffset: 0 },
        { name: 'Shoulders & Arms', dayOffset: 1 },
        { name: 'Legs & Calves', dayOffset: 2 },
        { name: 'Chest & Back (Pump)', dayOffset: 3 },
        { name: 'Shoulders & Arms (Volume)', dayOffset: 4 },
        { name: 'Legs & Core', dayOffset: 5 },
        { name: 'Mobility & Rest', dayOffset: 6 },
      ];
      newDays = full.slice(0, dayCount);
    } else if (preset === 'bro') {
      const full = [
        { name: 'Chest Day', dayOffset: 0 },
        { name: 'Back Day', dayOffset: 1 },
        { name: 'Shoulders Day', dayOffset: 2 },
        { name: 'Legs Day', dayOffset: 3 },
        { name: 'Arms Day (Biceps & Triceps)', dayOffset: 4 },
        { name: 'Core & Cardio', dayOffset: 5 },
        { name: 'Active Recovery', dayOffset: 6 },
      ];
      newDays = full.slice(0, dayCount);
    } else {
      newDays = Array.from({ length: dayCount }, (_, i) => ({
        name: manualDays[i]?.name || `Day ${i + 1} Training`,
        dayOffset: i,
      }));
    }
    setManualDays(newDays);
  };

  const handleManualDayNameChange = (index: number, newName: string) => {
    setManualDays((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], name: newName };
      return copy;
    });
  };

  const handleSetManualDayCount = (count: number) => {
    applySplitPreset(manualSplitPreset, count);
  };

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

      const payload: any = {
        goal: genGoal,
        discipline: genDiscipline,
        level: genLevel,
        daysPerWeek: buildMode === 'manual' ? manualDays.length : genDays,
        availableEquipment: genEquipment,
        injuries: genInjuries,
        weekStart: monday.toISOString().split('T')[0],
      };

      if (buildMode === 'manual') {
        payload.customDays = manualDays.map((d, idx) => ({
          name: d.name.trim() || `Day ${idx + 1}`,
          dayOffset: d.dayOffset != null ? d.dayOffset : idx,
          blank: !manualIncludeExercises,
        }));
      }

      const res = await workoutService.generatePlan(payload);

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
    // Optimistic removal from local state for immediate feedback
    setCurrentPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sessions: prev.sessions.map((sess) => ({
          ...sess,
          items: (sess.items || []).filter((it) => it.id !== itemId),
        })),
      };
    });
    try {
      await workoutService.removeExerciseFromSession(itemId);
      loadActivePlan();
      if (onPlanUpdated) onPlanUpdated();
    } catch (err) {
      console.error('Failed to remove exercise:', err);
      loadActivePlan();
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
                const sessionDateStr = typeof session.date === 'string' ? session.date.split('T')[0] : sessionDate.toISOString().split('T')[0];
                const isSelected = selectedDate ? sessionDateStr === selectedDate : false;

                return (
                  <div
                    key={session.id}
                    onClick={() => {
                      if (onSelectDate) onSelectDate(sessionDateStr);
                    }}
                    className={`rounded-3xl border p-5 flex flex-col justify-between transition-all group/card cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-emerald-500 bg-slate-900/90 border-emerald-500 shadow-xl shadow-emerald-500/10'
                        : isComplete
                        ? 'bg-emerald-950/15 border-emerald-500/30 shadow-lg shadow-emerald-500/5'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 shadow-xl'
                    }`}
                  >
                    <div>
                      {/* Session Top Bar */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] px-3 py-1 rounded-full font-bold uppercase tracking-wider border ${
                            isSelected 
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400' 
                              : 'bg-slate-800/90 text-cyan-300 border-slate-700/60'
                          }`}>
                            {dayName}
                          </span>
                          {isComplete && (
                            <span className="flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Done
                            </span>
                          )}
                          {isSelected && !isComplete && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                              Selected Day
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

                      {/* Day Title & Manual Rename Button */}
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <h3 className="text-lg font-black text-white truncate" title={session.name}>
                          {session.name}
                        </h3>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditSession(session);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-cyan-300 hover:text-white border border-slate-700/60 transition-all text-[11px] font-bold shrink-0 cursor-pointer shadow-sm hover:border-cyan-500/40"
                          title="Change to your own suitable name (e.g. Chest Day, Leg Blast)"
                        >
                          <Edit2 className="w-3 h-3 text-cyan-400" />
                          <span>Rename</span>
                        </button>
                      </div>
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

      {/* ── GENERATE PLAN MODAL: AI SUGGESTION & MANUAL ROUTINE BUILDER ── */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 my-8 max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                  ROUTINE BUILDER
                </span>
                <h2 className="text-xl font-bold text-white tracking-tight mt-1">Build Your Workout Routine</h2>
                <p className="text-xs text-slate-400">Choose an intelligent AI suggestion or build your own custom split manually.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setBuildMode('ai')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all cursor-pointer ${
                  buildMode === 'ai'
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Suggestion</span>
              </button>
              <button
                type="button"
                onClick={() => setBuildMode('manual')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold transition-all cursor-pointer ${
                  buildMode === 'manual'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Manual Routine</span>
              </button>
            </div>

            {/* Form Fields - Scrollable */}
            <div className="space-y-4 text-xs overflow-y-auto pr-1 flex-1">
              {buildMode === 'ai' ? (
                <>
                  {/* Discipline */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1.5">Workout Style</label>
                    <select
                      value={genDiscipline}
                      onChange={(e) => setGenDiscipline(e.target.value as Discipline)}
                      className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-emerald-500"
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
                      className="w-full p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-emerald-500"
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
                </>
              ) : (
                <>
                  {/* Manual Mode: Split Template Presets */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1.5">Choose Split Structure</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'ppl', label: 'Push / Pull / Legs' },
                        { id: 'upper_lower', label: 'Upper / Lower' },
                        { id: 'full_body', label: 'Full Body' },
                        { id: 'arnold', label: 'Arnold Split' },
                        { id: 'bro', label: 'Body Part (Bro)' },
                        { id: 'custom', label: 'Custom Names' },
                      ].map((split) => (
                        <button
                          key={split.id}
                          type="button"
                          onClick={() => applySplitPreset(split.id as any)}
                          className={`p-2 rounded-xl text-left border transition-all ${
                            manualSplitPreset === split.id
                              ? 'bg-cyan-500/10 border-cyan-400 text-cyan-300 font-bold shadow-sm'
                              : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="text-[11px] leading-tight font-semibold">{split.label}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual Frequency: Number of Days */}
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1.5">
                      Training Days: <strong className="text-cyan-400">{manualDays.length} Days / Week</strong>
                    </label>
                    <div className="grid grid-cols-6 gap-1.5">
                      {[2, 3, 4, 5, 6, 7].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => handleSetManualDayCount(count)}
                          className={`py-1.5 rounded-xl font-bold text-xs transition-all ${
                            manualDays.length === count
                              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {count}d
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Editable Day Names */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-slate-300 font-semibold">
                        Customize Training Day Names
                      </label>
                      <span className="text-[10px] text-slate-400">Type any custom name</span>
                    </div>

                    <div className="space-y-2">
                      {manualDays.map((dayItem, idx) => (
                        <div key={idx} className="p-2.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-slate-700 text-cyan-300 shrink-0">
                              Day {idx + 1}
                            </span>
                            <input
                              type="text"
                              value={dayItem.name}
                              onChange={(e) => handleManualDayNameChange(idx, e.target.value)}
                              placeholder={`Name for Day ${idx + 1} (e.g. Push Day, Chest Blaster)...`}
                              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                              required
                            />
                          </div>

                          {/* Quick Chips for this day */}
                          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 pl-1">
                            {['Push Day', 'Pull Day', 'Legs Day', 'Chest', 'Back', 'Arms', 'Upper', 'Lower', 'Cardio'].map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => handleManualDayNameChange(idx, chip)}
                                className="text-[9px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 hover:text-cyan-300 hover:bg-slate-700 shrink-0 border border-slate-700/40"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Option: Pre-fill exercises or blank */}
                  <div className="p-3 rounded-2xl bg-slate-800/40 border border-slate-700/60 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-200">Include Recommended Exercises</div>
                      <div className="text-[10px] text-slate-400">
                        {manualIncludeExercises
                          ? 'Intelligently matches exercises to each named day'
                          : 'Creates empty days ready for you to pick exercises manually from library'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setManualIncludeExercises(!manualIncludeExercises)}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                        manualIncludeExercises ? 'bg-cyan-500' : 'bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                          manualIncludeExercises ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </>
              )}

              {genError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                  {genError}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setShowGenerateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGeneratePlan}
                disabled={loading}
                className={`px-6 py-2.5 rounded-xl font-black text-xs shadow-lg transition-all disabled:opacity-50 cursor-pointer ${
                  buildMode === 'manual'
                    ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                }`}
              >
                {loading 
                  ? 'Building Routine...' 
                  : buildMode === 'manual' 
                  ? 'Create Manual Routine ✨' 
                  : 'Build My Routine 🚀'
                }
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
          onAdded={(newItem) => {
            if (newItem) {
              setCurrentPlan((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  sessions: prev.sessions.map((sess) => {
                    if (sess.id === addExerciseSession.id) {
                      const currentItems = sess.items || [];
                      const exists = currentItems.some((it) => it.id === newItem.id);
                      if (exists) return sess;
                      return {
                        ...sess,
                        items: [...currentItems, newItem],
                      };
                    }
                    return sess;
                  }),
                };
              });
            }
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
          onSwapped={(updatedItem) => {
            if (updatedItem) {
              setCurrentPlan((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  sessions: prev.sessions.map((sess) => ({
                    ...sess,
                    items: (sess.items || []).map((it) => (it.id === updatedItem.id ? updatedItem : it)),
                  })),
                };
              });
            }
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
