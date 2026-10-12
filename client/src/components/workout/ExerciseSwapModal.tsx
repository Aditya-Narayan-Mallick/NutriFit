import React, { useEffect, useState } from 'react';
import { Exercise, SessionItem } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { formatFriendlyMuscleName } from '../../utils/workoutMath';
import { X, RefreshCw, Check } from 'lucide-react';

interface ExerciseSwapModalProps {
  item: SessionItem | null;
  onClose: () => void;
  onSwapped: (updatedItem: SessionItem) => void;
}

export const ExerciseSwapModal: React.FC<ExerciseSwapModalProps> = ({
  item,
  onClose,
  onSwapped,
}) => {
  const [alternatives, setAlternatives] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [swappingId, setSwappingId] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setLoading(true);
    workoutService
      .getExerciseAlternatives(item.exerciseId)
      .then((res) => setAlternatives(res.alternatives))
      .catch((err) => console.error('Failed to load alternatives:', err))
      .finally(() => setLoading(false));
  }, [item]);

  if (!item) return null;

  const handleSwap = async (newExerciseId: string) => {
    setSwappingId(newExerciseId);
    try {
      const res = await workoutService.swapExercise({
        sessionItemId: item.id,
        newExerciseId,
      });
      onSwapped(res.item);
      onClose();
    } catch (err) {
      console.error('Failed to swap exercise:', err);
    } finally {
      setSwappingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between">
          <div>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
              SWAP EXERCISE
            </span>
            <h2 className="text-xl font-bold text-white tracking-tight mt-1">Choose Alternative Exercise</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Replacing <strong className="text-slate-200">{item.exercise?.name}</strong> for{' '}
              <strong className="text-emerald-400">{formatFriendlyMuscleName(item.exercise?.primarySubPart?.name)}</strong>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-3 max-h-[60vh]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="w-7 h-7 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs text-slate-400">Finding muscle-matched alternative exercises...</p>
            </div>
          ) : alternatives.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-400">No matching alternative exercises found for this muscle group.</p>
            </div>
          ) : (
            alternatives.map((alt) => (
              <div
                key={alt.id}
                className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 hover:border-cyan-500/40 transition-all flex items-center justify-between gap-4"
              >
                <div>
                  <h4 className="text-sm font-bold text-white">{alt.name}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700/80 text-cyan-300 font-medium">
                      {alt.equipment.join(', ')}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700/80 text-slate-300">
                      {alt.level}
                    </span>
                    <span className="text-[10px] text-slate-400">{alt.met.toFixed(1)} MET</span>
                  </div>
                </div>

                <button
                  onClick={() => handleSwap(alt.id)}
                  disabled={swappingId === alt.id}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
                >
                  {swappingId === alt.id ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Swap In
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
