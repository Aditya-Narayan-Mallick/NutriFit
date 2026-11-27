import React, { useEffect, useState } from 'react';
import { Exercise } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { ExerciseDemonstrationView } from './ExerciseDemonstrationView';
import {
  X,
  ShieldAlert,
  Wind,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  Sparkles,
  Loader2,
} from 'lucide-react';

interface ExerciseGuideModalProps {
  exerciseId: string | null;
  onClose: () => void;
  onSelectExercise?: (exercise: Exercise) => void;
}

export const ExerciseGuideModal: React.FC<ExerciseGuideModalProps> = ({
  exerciseId,
  onClose,
  onSelectExercise,
}) => {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [regression, setRegression] = useState<Exercise | null>(null);
  const [progression, setProgression] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'guide' | 'demonstration'>('demonstration');

  const handleGenerateAI = async () => {
    if (!exercise?.id || generatingAI) return;
    setGeneratingAI(true);
    setAiSuccessMessage(null);
    try {
      const res = await workoutService.generateExerciseGuide(exercise.id);
      if (res?.exercise) {
        setExercise(res.exercise);
        setAiSuccessMessage('Guide enriched with AI kinesiology protocol!');
        setActiveTab('guide');
        setTimeout(() => setAiSuccessMessage(null), 4000);
      }
    } catch (err) {
      console.error('Failed to generate AI guide:', err);
    } finally {
      setGeneratingAI(false);
    }
  };

  useEffect(() => {
    if (!exerciseId) return;
    setLoading(true);
    workoutService
      .getExerciseById(exerciseId)
      .then((res) => {
        setExercise(res.exercise);
        setRegression(res.regression || null);
        setProgression(res.progression || null);
      })
      .catch((err) => console.error('Failed to load exercise guide:', err))
      .finally(() => setLoading(false));
  }, [exerciseId]);

  if (!exerciseId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between bg-slate-900/90 sticky top-0 z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                {exercise?.discipline || 'EXERCISE GUIDE'}
              </span>
              {exercise?.mechanic && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                  {exercise.mechanic}
                </span>
              )}
              {exercise?.level && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 font-medium">
                  {exercise.level}
                </span>
              )}
              {exercise?.isAIGenerated && (
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-cyan-400" />
                  AI-Verified
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {loading ? 'Loading Exercise...' : exercise?.name}
            </h2>
            {exercise?.aliases && exercise.aliases.length > 0 && (
              <p className="text-xs text-slate-400 mt-0.5">
                Also known as: <span className="text-slate-300">{exercise.aliases.join(', ')}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateAI}
              disabled={generatingAI || loading || !exercise}
              title="Enrich or regenerate evidence-based cues via Gemini AI"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600/20 to-emerald-600/20 hover:from-cyan-600/30 hover:to-emerald-600/30 border border-cyan-500/30 text-cyan-300 hover:text-white text-xs font-semibold transition-all disabled:opacity-50"
            >
              {generatingAI ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              )}
              <span className="hidden sm:inline">
                {generatingAI ? 'Analyzing...' : exercise?.isAIGenerated ? 'Regenerate AI' : 'Deepen with AI'}
              </span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800/60 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('demonstration')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl border-b-2 transition-all ${activeTab === 'demonstration'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
              }`}
          >
            <Camera className="w-4 h-4" />
            Demonstration & Muscle Mapping
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl border-b-2 transition-all ${activeTab === 'guide'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-white'
              }`}
          >
            <BookOpen className="w-4 h-4" />
            Execution Guide
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-300">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm text-slate-400">Fetching kinesiology guide...</p>
            </div>
          ) : exercise ? (
            <>
              {activeTab === 'demonstration' && (
                <ExerciseDemonstrationView exercise={exercise} />
              )}

              {activeTab === 'guide' && (
                <div className="space-y-6">
                  {aiSuccessMessage && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-fade-in">
                      <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span className="font-medium">{aiSuccessMessage}</span>
                    </div>
                  )}

                  {exercise.isAIGenerated && (
                    <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-slate-800/40 to-slate-900/40 border border-cyan-500/20 flex items-center justify-between text-xs text-cyan-300">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                        <span>Biomechanical & kinesiology protocol synthesized via Gemini AI</span>
                      </div>
                      <button
                        onClick={handleGenerateAI}
                        disabled={generatingAI}
                        className="text-[11px] font-semibold underline text-cyan-400 hover:text-cyan-200 transition-colors ml-2 disabled:opacity-50"
                      >
                        {generatingAI ? 'Refreshing...' : 'Refresh'}
                      </button>
                    </div>
                  )}

                  {(!exercise.steps || exercise.steps.length === 0) ? (
                    <div className="p-8 rounded-2xl bg-gradient-to-br from-slate-800/90 to-slate-900 border border-cyan-500/30 text-center space-y-4 my-2">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                        <Sparkles className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-white">No Manual Execution Steps Recorded</h4>
                        <p className="text-xs text-slate-300 max-w-md mx-auto mt-1 leading-relaxed">
                          Generate full ACSM & NSCA kinesiology cues, setup joint alignment, breathing cadence, and common injury precautions instantly via Gemini AI.
                        </p>
                      </div>
                      <button
                        onClick={handleGenerateAI}
                        disabled={generatingAI}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
                      >
                        {generatingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        {generatingAI ? 'Analyzing Kinesiology with AI...' : 'Generate AI Execution Guide Now'}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Setup */}
                      {exercise.setup && (
                        <div className="bg-slate-800/40 p-4 rounded-2xl border border-slate-800">
                          <h4 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-1.5">Starting Position & Setup</h4>
                          <p className="text-sm text-slate-200 leading-relaxed">{exercise.setup}</p>
                        </div>
                      )}

                      {/* Step-by-Step Instructions */}
                      <div>
                        <h4 className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-3 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          Execution Steps
                        </h4>
                        <div className="space-y-2.5">
                          {exercise.steps.map((step, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60"
                            >
                              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center border border-emerald-500/30">
                                {idx + 1}
                              </span>
                              <p className="text-sm text-slate-200 leading-snug">{step}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Breathing Pattern */}
                  {exercise.breathing && (
                    <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/20 flex items-start gap-3">
                      <Wind className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-1">Breathing Pattern</h4>
                        <p className="text-xs text-slate-300">{exercise.breathing}</p>
                      </div>
                    </div>
                  )}

                  {/* Common Mistakes */}
                  {exercise.mistakes && exercise.mistakes.length > 0 && (
                    <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20">
                      <h4 className="text-xs uppercase tracking-wider text-rose-400 font-bold mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        Common Form Mistakes to Avoid
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                        {exercise.mistakes.map((m, i) => (
                          <li key={i} className="leading-relaxed">
                            {m}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Contraindications & Medical Warnings */}
                  {exercise.contraindications && exercise.contraindications.length > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-3">
                      <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs uppercase tracking-wider text-amber-400 font-bold mb-1">Contraindications & Safety Warnings</h4>
                        <p className="text-xs text-slate-300">
                          Exercise should be avoided or substituted with safer alternatives if experiencing:{' '}
                          <strong className="text-amber-300">
                            {exercise.contraindications.join(', ').replace(/_/g, ' ')}
                          </strong>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Regressions & Progressions */}
                  {(regression || progression) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                      {regression && (
                        <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                              <ArrowLeft className="w-3 h-3 text-cyan-400" /> Regression (Easier)
                            </span>
                            <p className="text-xs font-semibold text-white mt-0.5">{regression.name}</p>
                          </div>
                          {onSelectExercise && (
                            <button
                              onClick={() => onSelectExercise(regression)}
                              className="text-xs px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-cyan-300"
                            >
                              View
                            </button>
                          )}
                        </div>
                      )}

                      {progression && (
                        <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                              <ArrowRight className="w-3 h-3 text-emerald-400" /> Progression (Harder)
                            </span>
                            <p className="text-xs font-semibold text-white mt-0.5">{progression.name}</p>
                          </div>
                          {onSelectExercise && (
                            <button
                              onClick={() => onSelectExercise(progression)}
                              className="text-xs px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-emerald-300"
                            >
                              View
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-center text-sm text-slate-400 py-8">Exercise details not available.</p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
