import React, { useState } from 'react';
import { WorkoutSession } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { X, Trash2, Edit3, Check } from 'lucide-react';

interface EditSessionModalProps {
  session: WorkoutSession;
  onClose: () => void;
  onUpdated: () => void;
}

export const EditSessionModal: React.FC<EditSessionModalProps> = ({
  session,
  onClose,
  onUpdated,
}) => {
  const [name, setName] = useState(session.name);
  const [durationMin, setDurationMin] = useState(session.durationMin || 45);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await workoutService.updateSession(session.id, {
        name: name.trim(),
        durationMin,
      });
      onUpdated();
      onClose();
    } catch (err) {
      console.error('Failed to update session:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await workoutService.removeSessionDay(session.id);
      onUpdated();
      onClose();
    } catch (err) {
      console.error('Failed to delete session day:', err);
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
            <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-cyan-400" />
              Edit Training Day Name
            </h2>
            <p className="text-xs text-slate-400">Rename this training day to your own custom split name or adjust duration.</p>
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
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Training Day Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Push Day, Chest & Triceps, Leg Blaster..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-cyan-500"
              required
              autoFocus
            />
            {/* Quick Presets */}
            <div className="mt-2 space-y-1">
              <span className="text-[10px] text-slate-400 font-medium">Quick suggestions:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Push Day',
                  'Pull Day',
                  'Legs Day',
                  'Chest & Triceps',
                  'Back & Biceps',
                  'Shoulders & Arms',
                  'Upper Body',
                  'Lower Body',
                  'Full Body',
                  'Cardio & Core',
                  'Active Recovery',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setName(preset)}
                    className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all ${
                      name === preset
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                        : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:text-white hover:border-cyan-500/50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-slate-300 font-semibold mb-1.5">
              <span>Target Duration</span>
              <strong className="text-cyan-400">{durationMin} mins</strong>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[30, 45, 60, 75].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMin(mins)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all ${
                    durationMin === mins
                      ? 'bg-cyan-500 text-slate-950 font-black'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {/* Delete Danger Zone */}
          <div className="pt-3 border-t border-slate-800/80">
            {confirmDelete ? (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                <p className="text-xs text-rose-300 font-bold">
                  Are you sure you want to remove this day and all its planned exercises?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={submitting}
                    className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all"
                  >
                    Yes, Delete Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Day from Split
              </button>
            )}
          </div>

          {/* Save Action */}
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
              disabled={submitting || !name.trim()}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
