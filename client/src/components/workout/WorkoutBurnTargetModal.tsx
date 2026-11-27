import React, { useState } from 'react';
import { Target, X, Flame, Check, RotateCcw, Sparkles } from 'lucide-react';

interface WorkoutBurnTargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTarget: number;
  plannedToday: number;
  onSave: (target: number) => void;
}

export const WorkoutBurnTargetModal: React.FC<WorkoutBurnTargetModalProps> = ({
  isOpen,
  onClose,
  currentTarget,
  plannedToday,
  onSave,
}) => {
  const [target, setTarget] = useState<number>(currentTarget > 0 ? currentTarget : (plannedToday || 350));

  if (!isOpen) return null;

  const presets = [
    { label: 'Light / Recovery', kcal: 200 },
    { label: 'Moderate Tone', kcal: 300 },
    { label: 'Standard Burn', kcal: 400 },
    { label: 'Fat Loss Focus', kcal: 500 },
    { label: 'Heavy Athletic', kcal: 600 },
  ];

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (target > 0) {
      onSave(target);
      onClose();
    }
  };

  const handleResetToPlanned = () => {
    const val = plannedToday > 0 ? plannedToday : 350;
    setTarget(val);
    onSave(val);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight">Set Calorie Burn Target</h2>
              <p className="text-xs text-slate-400">Personal daily active metabolic workout target</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Target Display */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-slate-700/60 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Daily Target</span>
            <div className="text-2xl font-black text-cyan-300 flex items-baseline gap-1 mt-0.5 font-mono">
              <span>{target}</span>
              <span className="text-xs font-semibold text-slate-400 font-sans">kcal / day</span>
            </div>
          </div>
          {plannedToday > 0 && (
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Planned Today</span>
              <div className="text-sm font-bold text-amber-400 flex items-center gap-1 justify-end mt-0.5">
                <Flame className="w-3.5 h-3.5 fill-amber-400/20" />
                ~{plannedToday} kcal
              </div>
            </div>
          )}
        </div>

        {/* Quick Presets */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-2">Choose Quick Preset</label>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((preset) => (
              <button
                key={preset.kcal}
                type="button"
                onClick={() => setTarget(preset.kcal)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  target === preset.kcal
                    ? 'bg-cyan-500/20 border-cyan-400 text-white ring-1 ring-cyan-400/50 shadow-sm'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black font-mono text-cyan-300">{preset.kcal} kcal</span>
                  {target === preset.kcal && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">{preset.label}</span>
              </button>
            ))}

            {/* Sync with planned routine */}
            {plannedToday > 0 && (
              <button
                type="button"
                onClick={() => setTarget(plannedToday)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer col-span-2 ${
                  target === plannedToday
                    ? 'bg-emerald-500/20 border-emerald-400 text-white ring-1 ring-emerald-400/50'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black font-mono text-emerald-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Routine Planned: {plannedToday} kcal
                  </span>
                  {target === plannedToday && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Matches your scheduled exercises exactly
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Custom Input */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Custom Calorie Burn Target</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTarget((prev) => Math.max(50, prev - 25))}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center border border-slate-700 shrink-0 cursor-pointer"
              >
                -25
              </button>
              <div className="relative flex-1">
                <input
                  type="number"
                  min={50}
                  max={2500}
                  step={10}
                  value={target}
                  onChange={(e) => setTarget(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono font-bold text-sm text-center focus:outline-none focus:border-cyan-500"
                  required
                />
                <span className="absolute right-3 top-3 text-[10px] text-slate-400 font-bold uppercase pointer-events-none">
                  kcal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTarget((prev) => Math.min(2500, prev + 25))}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center justify-center border border-slate-700 shrink-0 cursor-pointer"
              >
                +25
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleResetToPlanned}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Reset to planned routine calories"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 text-xs font-black shadow-md shadow-cyan-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Save Target</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
