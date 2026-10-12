import React, { useState } from 'react';
import { SessionItem } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { formatFriendlyMuscleName } from '../../utils/workoutMath';
import { X, Check, Trash2, Dumbbell } from 'lucide-react';

interface EditSessionItemModalProps {
  item: SessionItem;
  onClose: () => void;
  onUpdated: () => void;
}

export const EditSessionItemModal: React.FC<EditSessionItemModalProps> = ({
  item,
  onClose,
  onUpdated,
}) => {
  const [targetSets, setTargetSets] = useState(item.targetSets);
  const [targetReps, setTargetReps] = useState(item.targetReps);
  const [restSec, setRestSec] = useState(item.restSec);
  const [submitting, setSubmitting] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await workoutService.updateSessionItem(item.id, {
        targetSets,
        targetReps: targetReps.trim(),
        restSec,
      });
      onUpdated();
      onClose();
    } catch (err) {
      console.error('Failed to update session item:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async () => {
    setSubmitting(true);
    try {
      await workoutService.removeExerciseFromSession(item.id);
      onUpdated();
      onClose();
    } catch (err) {
      console.error('Failed to remove exercise from session:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
              {formatFriendlyMuscleName(item.exercise?.primarySubPart?.name) || 'CUSTOM'}
            </span>
            <h2 className="text-lg font-black text-white tracking-tight mt-1 flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-emerald-400" />
              {item.exercise?.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleUpdate} className="space-y-4 text-xs">
          {/* Sets */}
          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1.5">
              <span>Working Sets</span>
              <strong className="text-white">{targetSets} sets</strong>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTargetSets(s)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    targetSets === s
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Reps */}
          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1.5">
              <span>Reps Target / Range</span>
              <strong className="text-cyan-400">{targetReps}</strong>
            </div>
            <div className="grid grid-cols-4 gap-1.5 mb-2">
              {['5', '6-8', '8-12', '12-15'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTargetReps(r)}
                  className={`py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                    targetReps === r
                      ? 'bg-cyan-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={targetReps}
              onChange={(e) => setTargetReps(e.target.value)}
              placeholder="e.g. 10-12 or AMRAP"
              className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
            />
          </div>

          {/* Rest */}
          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1.5">
              <span>Rest Interval</span>
              <strong className="text-amber-400">{restSec}s</strong>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[45, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setRestSec(sec)}
                  className={`py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                    restSec === sec
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Remove Button */}
          <div className="pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleRemove}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove from This Day
            </button>
          </div>

          {/* Actions */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Prescription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
