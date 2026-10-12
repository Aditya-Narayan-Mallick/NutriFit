import React, { useState, useEffect } from 'react';
import { WorkoutSession } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { ExerciseGuideModal } from './ExerciseGuideModal';
import { audioSynth } from '../../utils/audioSynth';
import {
  generateNSCAWarmUpRamp,
  calculateOlympicPlates,
  calculateEpley1RM,
} from '../../utils/workoutMath';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  Clock,
  Flame,
  Trophy,
  TrendingUp,
  HelpCircle,
  Calculator,
  Plus,
  Volume2,
  VolumeX,
  Zap,
  Layers,
  Trash2,
} from 'lucide-react';

interface ActiveWorkoutSessionModalProps {
  session: WorkoutSession | null;
  onClose: () => void;
  onSessionFinished: () => void;
}

interface LocalSetLog {
  setNo: number;
  reps: number;
  weightKg: number;
  rpe: number;
  completed: boolean;
  isWarmup?: boolean;
}

export const ActiveWorkoutSessionModal: React.FC<ActiveWorkoutSessionModalProps> = ({
  session,
  onClose,
  onSessionFinished,
}) => {
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [exerciseLogs, setExerciseLogs] = useState<Record<string, LocalSetLog[]>>({});

  // Audio & Haptic State
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Timer State
  const [timerSeconds, setTimerSeconds] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeTimerDuration, setActiveTimerDuration] = useState(90);

  // Plate Calculator State
  const [showPlateCalc, setShowPlateCalc] = useState(false);
  const [plateCalcTargetWeight, setPlateCalcTargetWeight] = useState(60);
  const [barWeight, setBarWeight] = useState(20);

  // Guide Drawer
  const [guideExerciseId, setGuideExerciseId] = useState<string | null>(null);

  // Finish Summary Modal
  const [finishSummary, setFinishSummary] = useState<{
    netCalories: number;
    overloadInsights: Array<{ exerciseName: string; suggestion: any }>;
    personalRecords: Array<{ exerciseName: string; type: string; value: number; unit: string }>;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Initialize initial logs from session items
  useEffect(() => {
    if (!session) return;
    const initialLogs: Record<string, LocalSetLog[]> = {};
    session.items.forEach((item) => {
      const existingLogs = item.logs || [];
      if (existingLogs.length > 0) {
        initialLogs[item.id] = existingLogs.map((l) => ({
          setNo: l.setNo,
          reps: l.reps || 10,
          weightKg: l.weightKg || 0,
          rpe: l.rpe || 8,
          completed: l.completed,
          isWarmup: l.isWarmup || false,
        }));
      } else {
        const count = item.targetSets || 3;
        const targetRepNum = parseInt(item.targetReps.split('-')[0] || '10', 10);
        initialLogs[item.id] = Array.from({ length: count }, (_, i) => ({
          setNo: i + 1,
          reps: targetRepNum,
          weightKg: 20,
          rpe: 8,
          completed: false,
          isWarmup: false,
        }));
      }
    });
    setExerciseLogs(initialLogs);
  }, [session]);

  // Audio Setting sync
  useEffect(() => {
    audioSynth.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Rest Timer Interval & Web Audio Beep
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev === 4 || prev === 3 || prev === 2) {
            audioSynth.playCountdownTick(false);
          } else if (prev === 1) {
            audioSynth.playTimerCompleteChime();
            setTimerRunning(false);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerSeconds]);

  if (!session) return null;

  const currentItem = session.items[activeItemIndex];
  const currentLogs = currentItem ? exerciseLogs[currentItem.id] || [] : [];
  const isBarbellOrCompound =
    currentItem?.exercise?.equipment?.includes('BARBELL') ||
    currentItem?.exercise?.mechanic === 'COMPOUND';

  const handleUpdateSet = (index: number, field: string, value: any) => {
    if (!currentItem) return;
    setExerciseLogs((prev) => {
      const sets = [...(prev[currentItem.id] || [])];
      sets[index] = { ...sets[index], [field]: value };
      return { ...prev, [currentItem.id]: sets };
    });
  };

  const handleAddSet = (isWarmup: boolean = false) => {
    if (!currentItem) return;
    setExerciseLogs((prev) => {
      const sets = [...(prev[currentItem.id] || [])];
      const lastSet = sets[sets.length - 1] || { reps: 10, weightKg: 20, rpe: 8 };
      sets.push({
        setNo: sets.length + 1,
        reps: lastSet.reps,
        weightKg: lastSet.weightKg,
        rpe: lastSet.rpe,
        completed: false,
        isWarmup,
      });
      return { ...prev, [currentItem.id]: sets };
    });
  };

  const handleRemoveSet = (index: number) => {
    if (!currentItem) return;
    setExerciseLogs((prev) => {
      const sets = (prev[currentItem.id] || []).filter((_, i) => i !== index);
      const renumbered = sets.map((s, idx) => ({ ...s, setNo: idx + 1 }));
      return { ...prev, [currentItem.id]: renumbered };
    });
  };

  const handleGenerateWarmUpRamp = () => {
    if (!currentItem) return;
    const workingSets = currentLogs.filter((s) => !s.isWarmup);
    const topWeight = Math.max(...workingSets.map((s) => s.weightKg || 0), 40);

    const warmups = generateNSCAWarmUpRamp(topWeight, true, barWeight);

    const formattedWarmups: LocalSetLog[] = warmups.map((w, idx) => ({
      setNo: idx + 1,
      reps: w.reps,
      weightKg: w.weightKg,
      rpe: 5 + idx,
      completed: false,
      isWarmup: true,
    }));

    // Keep existing working sets and renumber
    const combined: LocalSetLog[] = [
      ...formattedWarmups,
      ...workingSets.map((s, idx) => ({
        ...s,
        setNo: formattedWarmups.length + idx + 1,
      })),
    ];

    setExerciseLogs((prev) => ({
      ...prev,
      [currentItem.id]: combined,
    }));
  };

  const handleToggleSetComplete = (index: number) => {
    if (!currentItem) return;
    const isNowComplete = !currentLogs[index]?.completed;
    handleUpdateSet(index, 'completed', isNowComplete);

    if (isNowComplete) {
      audioSynth.triggerHaptic([80]);
      // Auto trigger rest timer (shorter for warmups)
      const restDuration = currentLogs[index]?.isWarmup ? 45 : currentItem.restSec || 90;
      setTimerSeconds(restDuration);
      setActiveTimerDuration(restDuration);
      setTimerRunning(true);
    }
  };

  const handleFinishWorkout = async () => {
    setSubmitting(true);
    try {
      const payloadLogs = Object.entries(exerciseLogs).map(([itemId, sets]) => ({
        itemId,
        sets,
      }));

      const res = await workoutService.logSession({
        sessionId: session.id,
        status: 'COMPLETED',
        durationMin: 45,
        setLogs: payloadLogs,
      });

      if (res.personalRecordsAchieved && res.personalRecordsAchieved.length > 0) {
        audioSynth.playPRFanfare();
      } else {
        audioSynth.playTimerCompleteChime();
      }

      setFinishSummary({
        netCalories: res.netCaloriesBurned,
        overloadInsights: res.overloadInsights || [],
        personalRecords: res.personalRecordsAchieved || [],
      });
    } catch (err) {
      console.error('Failed to log workout session:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const openPlateCalcForSet = (weightKg: number) => {
    setPlateCalcTargetWeight(weightKg);
    setShowPlateCalc(true);
  };

  const plateBreakdown = calculateOlympicPlates(plateCalcTargetWeight, barWeight);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-20">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs uppercase tracking-wider font-bold text-emerald-400">
                ACTIVE WORKOUT MODE (NSCA & ACSM)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">{session.name}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-xl border transition-all ${
                soundEnabled
                  ? 'bg-slate-800 border-slate-700 text-emerald-400'
                  : 'bg-slate-800/40 border-slate-800 text-slate-500'
              }`}
              title={soundEnabled ? 'Audio Chimes Active' : 'Audio Muted'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setShowPlateCalc(!showPlateCalc)}
              className={`p-2 rounded-xl border transition-all ${
                showPlateCalc
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
              title="Barbell Plate Calculator"
            >
              <Calculator className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Olympic Barbell Plate Calculator Drawer */}
        {showPlateCalc && (
          <div className="p-5 bg-slate-950/90 border-b border-slate-800 animate-fade-in space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Olympic Barbell Plate Math
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Calculated per side for a {barWeight}kg Olympic standard barbell.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-semibold">Bar:</span>
                  <select
                    value={barWeight}
                    onChange={(e) => setBarWeight(parseFloat(e.target.value))}
                    className="px-2 py-1 text-xs font-bold bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value={20}>20kg (Olympic Men)</option>
                    <option value={15}>15kg (Olympic Women)</option>
                    <option value={10}>10kg (EZ Bar / Light)</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-semibold">Target (kg):</span>
                  <input
                    type="number"
                    step="2.5"
                    value={plateCalcTargetWeight}
                    onChange={(e) => setPlateCalcTargetWeight(parseFloat(e.target.value) || 0)}
                    className="w-20 px-2.5 py-1 text-xs font-bold bg-slate-900 border border-slate-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Visual Barbell Sleeve & Plates Display */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400 font-medium">
                  Per Side Load: <strong className="text-cyan-400 font-mono text-sm">{plateBreakdown.perSideWeightKg} kg</strong>
                  {plateBreakdown.remainderKg > 0 && (
                    <span className="text-amber-400 text-[11px] ml-2 font-mono">
                      (Remainder: {plateBreakdown.remainderKg}kg)
                    </span>
                  )}
                </div>

                {/* Plates Badges */}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {plateBreakdown.platesPerSide.length === 0 ? (
                    <span className="text-xs text-slate-500 italic">Empty bar (no plates required)</span>
                  ) : (
                    plateBreakdown.platesPerSide.map((p, idx) => (
                      <div
                        key={idx}
                        style={{ backgroundColor: p.colorHex, color: p.textDark ? '#0f172a' : '#ffffff' }}
                        className="px-3 py-1 rounded-xl text-xs font-black shadow-md flex items-center gap-1.5"
                      >
                        <span>{p.count}×</span>
                        <span>{p.label}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Quick weight presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {[40, 60, 80, 100, 120, 140].map((w) => (
                  <button
                    key={w}
                    onClick={() => setPlateCalcTargetWeight(w)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                      plateCalcTargetWeight === w
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {w}k
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Exercise Horizontal Stepper Tabs */}
        <div className="flex items-center gap-2 p-3 sm:px-6 overflow-x-auto border-b border-slate-800/80 bg-slate-900/60 scrollbar-none">
          {session.items.map((item, idx) => {
            const sets = exerciseLogs[item.id] || [];
            const workingSets = sets.filter((s) => !s.isWarmup);
            const allWorkingDone = workingSets.length > 0 && workingSets.every((s) => s.completed);

            return (
              <button
                key={item.id}
                onClick={() => setActiveItemIndex(idx)}
                className={`flex-shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeItemIndex === idx
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : allWorkingDone
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {allWorkingDone && <CheckCircle className="w-3.5 h-3.5" />}
                <span>
                  {idx + 1}. {item.exercise?.name.split(' ')[0]}
                </span>
                {item.groupId && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    SS
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {currentItem ? (
            <div className="space-y-6">
              {/* Exercise Details Card */}
              <div className="p-5 rounded-3xl bg-slate-800/40 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-bold uppercase tracking-wider">
                      {currentItem.exercise?.primarySubPart?.name}
                    </span>
                    {currentItem.exercise?.mechanic && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300 font-semibold uppercase">
                        {currentItem.exercise.mechanic}
                      </span>
                    )}
                    {currentItem.groupId && (
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 font-bold flex items-center gap-1">
                        <Layers className="w-3 h-3" /> Antagonist Superset
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-1.5">{currentItem.exercise?.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Prescribed: <strong className="text-white">{currentItem.targetSets} working sets</strong> of{' '}
                    <strong className="text-white">{currentItem.targetReps} reps</strong> • Rest{' '}
                    <strong className="text-white">{currentItem.restSec}s</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  {isBarbellOrCompound && (
                    <button
                      onClick={handleGenerateWarmUpRamp}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold text-xs border border-amber-500/30 transition-all"
                      title="Generate 4-Tier NSCA Warm-Up Ramp"
                    >
                      <Zap className="w-3.5 h-3.5" /> + Warm-Up Ramp
                    </button>
                  )}

                  <button
                    onClick={() => setGuideExerciseId(currentItem.exerciseId)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold text-xs border border-slate-700 transition-all"
                  >
                    <HelpCircle className="w-4 h-4" /> Form Guide
                  </button>
                </div>
              </div>

              {/* Warm-Up Notice if warmups exist */}
              {currentLogs.some((s) => s.isWarmup) && (
                <div className="px-4 py-2.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-amber-300/90 text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <strong>NSCA Warm-Up Sets Active:</strong> Neural priming sets are tagged [W] and excluded from working volume calculations.
                  </span>
                </div>
              )}

              {/* Set Tracking Table */}
              <div className="overflow-x-auto rounded-3xl border border-slate-800 bg-slate-900/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/70 text-slate-400 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5 text-center w-14">Set</th>
                      <th className="p-3.5">Type</th>
                      <th className="p-3.5">Weight (kg)</th>
                      <th className="p-3.5">Reps</th>
                      <th className="p-3.5">RPE</th>
                      <th className="p-3.5 text-center">Plates</th>
                      <th className="p-3.5 text-center">1RM Est.</th>
                      <th className="p-3.5 text-center">Done</th>
                      <th className="p-3.5 text-center w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {currentLogs.map((set, idx) => {
                      const est1RM =
                        set.weightKg && set.reps && !set.isWarmup
                          ? calculateEpley1RM(set.weightKg, set.reps)
                          : null;

                      return (
                        <tr
                          key={idx}
                          className={`transition-colors ${
                            set.completed
                              ? 'bg-emerald-500/5 text-emerald-300'
                              : set.isWarmup
                              ? 'bg-amber-500/5 text-amber-200'
                              : 'hover:bg-slate-800/30'
                          }`}
                        >
                          {/* Set Number */}
                          <td className="p-3.5 text-center font-bold">
                            {set.isWarmup ? (
                              <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-400 font-mono text-[11px] font-bold">
                                W{idx + 1}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono">{set.setNo}</span>
                            )}
                          </td>

                          {/* Set Type Toggle */}
                          <td className="p-3.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateSet(idx, 'isWarmup', !set.isWarmup)}
                              className={`text-[10px] px-2 py-1 rounded-lg font-bold uppercase transition-all ${
                                set.isWarmup
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {set.isWarmup ? 'Warmup' : 'Working'}
                            </button>
                          </td>

                          {/* Weight */}
                          <td className="p-3.5">
                            <input
                              type="number"
                              step="2.5"
                              value={set.weightKg || ''}
                              onChange={(e) => handleUpdateSet(idx, 'weightKg', parseFloat(e.target.value) || 0)}
                              className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold font-mono"
                            />
                          </td>

                          {/* Reps */}
                          <td className="p-3.5">
                            <input
                              type="number"
                              value={set.reps || ''}
                              onChange={(e) => handleUpdateSet(idx, 'reps', parseInt(e.target.value, 10) || 0)}
                              className="w-16 px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold font-mono"
                            />
                          </td>

                          {/* RPE */}
                          <td className="p-3.5">
                            <input
                              type="number"
                              step="0.5"
                              min="1"
                              max="10"
                              value={set.rpe || ''}
                              onChange={(e) => handleUpdateSet(idx, 'rpe', parseFloat(e.target.value) || 8)}
                              className="w-16 px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold font-mono"
                            />
                          </td>

                          {/* Plates Shortcut */}
                          <td className="p-3.5 text-center">
                            {set.weightKg && set.weightKg > 0 ? (
                              <button
                                onClick={() => openPlateCalcForSet(set.weightKg)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500/20 text-cyan-400 transition-colors"
                                title="View Plate Math for this set"
                              >
                                <Calculator className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>

                          {/* Estimated 1RM */}
                          <td className="p-3.5 text-center font-mono font-bold text-amber-400">
                            {est1RM ? `${est1RM}kg` : '-'}
                          </td>

                          {/* Completed Toggle */}
                          <td className="p-3.5 text-center">
                            <button
                              onClick={() => handleToggleSetComplete(idx)}
                              className={`p-2 rounded-xl transition-all ${
                                set.completed
                                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                              }`}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          </td>

                          {/* Delete Set */}
                          <td className="p-3.5 text-center">
                            <button
                              onClick={() => handleRemoveSet(idx)}
                              className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              title="Delete Set"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Set Actions & Navigation */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAddSet(false)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-colors"
                  >
                    <Plus className="w-4 h-4 text-emerald-400" /> Add Working Set
                  </button>
                  <button
                    onClick={() => handleAddSet(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-xs font-bold text-amber-400 transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5" /> + Warm-Up
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {activeItemIndex > 0 && (
                    <button
                      onClick={() => setActiveItemIndex(activeItemIndex - 1)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
                    >
                      ← Previous
                    </button>
                  )}

                  {activeItemIndex < session.items.length - 1 ? (
                    <button
                      onClick={() => setActiveItemIndex(activeItemIndex + 1)}
                      className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
                    >
                      Next Exercise →
                    </button>
                  ) : (
                    <button
                      onClick={handleFinishWorkout}
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50"
                    >
                      {submitting ? 'Saving Summary...' : 'Finish & Log Workout 🎉'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Floating Rest Countdown Timer Bar */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-800 text-cyan-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Rest Interval Timer {soundEnabled ? '🔔' : '🔕'}
              </span>
              <div className="text-lg font-black font-mono text-white">
                {Math.floor(timerSeconds / 60)}:{(timerSeconds % 60).toString().padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTimerRunning(!timerRunning)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-colors"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-400" />}
            </button>
            <button
              onClick={() => {
                setTimerSeconds(activeTimerDuration);
                setTimerRunning(false);
              }}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Finish Summary Modal */}
        {finishSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-lg animate-fade-in">
            <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
              <div className="text-center space-y-1">
                <div className="inline-flex p-3 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2">
                  <Trophy className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-white">Workout Complete!</h3>
                <p className="text-xs text-slate-400">Evidence-based progression telemetry & PR breakdown:</p>
              </div>

              {/* Net Calories Card */}
              <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Flame className="w-6 h-6 text-amber-400" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Net Energy Burned</span>
                    <p className="text-base font-black text-white">{finishSummary.netCalories} kcal</p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800">
                  Ainsworth Net MET
                </span>
              </div>

              {/* Personal Records */}
              {finishSummary.personalRecords.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-2">
                  <h4 className="text-xs uppercase tracking-wider font-bold text-amber-400 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" /> New Personal Records (PR)
                  </h4>
                  {finishSummary.personalRecords.map((pr, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs text-slate-200">
                      <span>{pr.exerciseName}</span>
                      <strong className="text-amber-300 font-mono">
                        {pr.value} {pr.unit} (Est. 1RM)
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {/* Overload Insights */}
              {finishSummary.overloadInsights.length > 0 && (
                <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
                  <h4 className="text-xs uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" /> NSCA Double-Progression Suggestion
                  </h4>
                  {finishSummary.overloadInsights.map((insight, idx) => (
                    <p key={idx} className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-emerald-300">{insight.exerciseName}:</strong> {insight.suggestion.reason}
                    </p>
                  ))}
                </div>
              )}

              <button
                onClick={() => {
                  onSessionFinished();
                  onClose();
                }}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/30"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        )}

        {/* Exercise Guide Modal */}
        {guideExerciseId && (
          <ExerciseGuideModal exerciseId={guideExerciseId} onClose={() => setGuideExerciseId(null)} />
        )}
      </div>
    </div>
  );
};
