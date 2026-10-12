import React, { useState, useEffect } from 'react';
import { Scale, X, Plus, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { nutritionService } from '../../services/nutritionService';

interface WeightTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const WeightTrackerModal: React.FC<WeightTrackerModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [logs, setLogs] = useState<Array<{ id: string; weightKg: number; date: string }>>([]);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [rawWeight, setRawWeight] = useState<string>('74');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const kgToLb = (kg: number) => Math.round(kg * 2.20462 * 10) / 10;
  const lbToKg = (lb: number) => Math.round((lb / 2.20462) * 10) / 10;

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await nutritionService.getWeightHistory();
      setLogs(res.logs);
      if (res.logs.length > 0) {
        const latestKg = res.logs[res.logs.length - 1].weightKg;
        setRawWeight(unit === 'kg' ? String(latestKg) : String(kgToLb(latestKg)));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHistory();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleUnitChange = (newUnit: 'kg' | 'lb') => {
    if (newUnit === unit) return;
    const currentVal = Number(rawWeight);
    if (!isNaN(currentVal) && currentVal > 0) {
      if (newUnit === 'lb') {
        setRawWeight(String(kgToLb(currentVal)));
      } else {
        setRawWeight(String(lbToKg(currentVal)));
      }
    }
    setUnit(newUnit);
  };

  const handleLogWeight = async () => {
    const val = Number(rawWeight);
    if (isNaN(val) || val <= 0) return;
    const weightInKg = unit === 'kg' ? val : lbToKg(val);
    if (weightInKg < 20 || weightInKg > 400) return;

    setSaving(true);
    try {
      await nutritionService.logWeight(weightInKg);
      await fetchHistory();
      onSuccess();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const firstWeightKg = logs[0]?.weightKg || (unit === 'kg' ? Number(rawWeight) || 70 : lbToKg(Number(rawWeight) || 154));
  const latestWeightKg = logs[logs.length - 1]?.weightKg || (unit === 'kg' ? Number(rawWeight) || 70 : lbToKg(Number(rawWeight) || 154));
  const weightDiffKg = Math.round((latestWeightKg - firstWeightKg) * 10) / 10;

  const displayLatest = unit === 'kg' ? latestWeightKg : kgToLb(latestWeightKg);
  const displayDiff = unit === 'kg' ? weightDiffKg : Math.round(weightDiffKg * 2.20462 * 10) / 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 text-content-primary relative">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <div className="w-9 h-9 rounded-xl bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Body Weight Tracker</h2>
            <p className="text-xs text-content-secondary">Log daily weigh-ins and track body composition trajectory</p>
          </div>
        </div>

        {/* Current Summary Banner */}
        <div className="p-4 rounded-xl bg-app-bg border border-border-subtle flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-content-secondary">Latest Weigh-in</div>
            <div className="text-2xl font-extrabold text-content-primary mt-0.5 tabular-nums">
              {displayLatest} <span className="text-xs text-content-secondary font-normal">{unit}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-content-secondary">Overall Net Change</div>
            <div className={`text-sm font-bold flex items-center justify-end space-x-1 mt-0.5 ${
              displayDiff < 0 ? 'text-emerald-400' : displayDiff > 0 ? 'text-amber-400' : 'text-content-secondary'
            }`}>
              {displayDiff < 0 ? <TrendingDown className="w-4 h-4" /> : displayDiff > 0 ? <TrendingUp className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
              <span>{displayDiff > 0 ? `+${displayDiff}` : displayDiff} {unit}</span>
            </div>
          </div>
        </div>

        {/* New Weight Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-content-secondary">Record Today's Weight</label>
            <div className="flex items-center bg-app-bg p-0.5 rounded-lg border border-border-subtle text-[10px] font-bold">
              <button
                type="button"
                onClick={() => handleUnitChange('kg')}
                className={`px-2.5 py-0.5 rounded-md transition-colors ${
                  unit === 'kg'
                    ? 'bg-energy text-white shadow-sm'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                kg
              </button>
              <button
                type="button"
                onClick={() => handleUnitChange('lb')}
                className={`px-2.5 py-0.5 rounded-md transition-colors ${
                  unit === 'lb'
                    ? 'bg-energy text-white shadow-sm'
                    : 'text-content-secondary hover:text-content-primary'
                }`}
              >
                lb
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <input
                type="text"
                inputMode="decimal"
                value={rawWeight}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  setRawWeight(val);
                }}
                onBlur={() => {
                  const num = Number(rawWeight);
                  const minVal = unit === 'kg' ? 20 : 44;
                  const maxVal = unit === 'kg' ? 400 : 880;
                  if (!rawWeight || isNaN(num) || num < minVal) setRawWeight(String(minVal));
                  else if (num > maxVal) setRawWeight(String(maxVal));
                }}
                placeholder={unit === 'kg' ? '70' : '154'}
                className="w-full bg-app-bg border border-border-subtle rounded-xl pl-3.5 pr-9 py-2.5 text-base font-bold text-content-primary focus:outline-none focus:border-energy"
              />
              <span className="absolute right-3 top-3 text-xs text-content-tertiary font-bold">{unit}</span>
            </div>
            <button
              onClick={handleLogWeight}
              disabled={saving || !rawWeight || Number(rawWeight) <= 0}
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-energy text-white text-xs font-bold rounded-xl hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Logging...' : 'Log Weight'}</span>
            </button>
          </div>
        </div>

        {/* History Log List */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-content-secondary uppercase tracking-wider">Weight History</div>
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {loading ? (
              <div className="text-xs text-content-tertiary text-center py-6">Loading entries...</div>
            ) : logs.length === 0 ? (
              <div className="text-xs text-content-tertiary text-center py-6">No historical entries yet.</div>
            ) : (
              logs.slice().reverse().map((entry) => {
                const val = unit === 'kg' ? entry.weightKg : kgToLb(entry.weightKg);
                return (
                  <div key={entry.id} className="p-2.5 bg-app-bg rounded-xl border border-border-subtle flex items-center justify-between text-xs">
                    <span className="text-content-secondary">
                      {new Date(entry.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="font-bold text-content-primary tabular-nums">{val} {unit}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
