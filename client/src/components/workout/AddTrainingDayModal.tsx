import React, { useState } from 'react';
import { workoutService } from '../../services/workoutService';
import { Calendar, X, Plus } from 'lucide-react';

interface AddTrainingDayModalProps {
  planId: string;
  onClose: () => void;
  onAdded: () => void;
}

export const AddTrainingDayModal: React.FC<AddTrainingDayModalProps> = ({
  planId,
  onClose,
  onAdded,
}) => {
  const [name, setName] = useState('Custom Training Session');
  const [dayOfWeek, setDayOfWeek] = useState('SATURDAY');
  const [durationMin, setDurationMin] = useState(45);
  const [submitting, setSubmitting] = useState(false);

  const dayOffsets: Record<string, number> = {
    MONDAY: 0,
    TUESDAY: 1,
    WEDNESDAY: 2,
    THURSDAY: 3,
    FRIDAY: 4,
    SATURDAY: 5,
    SUNDAY: 6,
  };

  const calculateTargetDate = () => {
    const monday = new Date();
    const day = monday.getDay();
    const diff = monday.getDate() - day + (day === 0 ? -6 : 1);
    monday.setDate(diff);

    const offset = dayOffsets[dayOfWeek] || 0;
    const target = new Date(monday);
    target.setDate(monday.getDate() + offset);
    return target.toISOString().split('T')[0];
  };

  const handleAddDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const dateStr = calculateTargetDate();
      await workoutService.addSessionDay({
        planId,
        name: name.trim(),
        date: dateStr,
        durationMin,
      });
      onAdded();
      onClose();
    } catch (err) {
      console.error('Failed to add training day:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const quickTemplates = [
    'Upper Body Hypertrophy',
    'Lower Body & Core',
    'Full Body Functional Circuit',
    'Arms & Shoulders Special',
    'HIIT Cardio & Abs',
    'Mobility & Active Recovery',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
              SPLIT CUSTOMIZER
            </span>
            <h2 className="text-lg font-black text-white tracking-tight mt-1 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-400" />
              Add Custom Training Day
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
        <form onSubmit={handleAddDay} className="space-y-4 text-xs">
          {/* Day of Week */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Day of Week</label>
            <div className="grid grid-cols-4 gap-1.5">
              {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDayOfWeek(d)}
                  className={`py-2 rounded-xl text-[11px] font-bold uppercase transition-all ${
                    dayOfWeek === d
                      ? 'bg-cyan-500 text-slate-950 font-black shadow-md shadow-cyan-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Session Name */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5">Session Name / Focus</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Arms & Calves Blast"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          {/* Quick Suggestions */}
          <div>
            <span className="text-[10px] text-slate-400 font-semibold block mb-1.5">Quick Inspiration:</span>
            <div className="flex flex-wrap gap-1.5">
              {quickTemplates.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setName(t)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-300 hover:text-white transition-all"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Target Duration */}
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
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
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
              disabled={submitting || !name.trim()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Creating Day...' : 'Add Training Day'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
