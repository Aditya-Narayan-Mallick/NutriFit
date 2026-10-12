import React, { useState, useEffect } from 'react';
import { Sparkles, X, HeartPulse, Dumbbell, ShieldCheck } from 'lucide-react';
import { aiService, NutrientGapRecommendation, WorkoutAdviceResponse } from '../../services/aiService';

interface AICoachDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AICoachDrawer: React.FC<AICoachDrawerProps> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'nutrition' | 'workout'>('nutrition');
  const [loading, setLoading] = useState(false);
  const [nutrientAdvice, setNutrientAdvice] = useState<NutrientGapRecommendation[]>([]);
  const [workoutAdvice, setWorkoutAdvice] = useState<WorkoutAdviceResponse | null>(null);
  const [fatigue, setFatigue] = useState<string>('MODERATE');

  useEffect(() => {
    if (!isOpen) return;
    const fetchAdvice = async () => {
      setLoading(true);
      try {
        if (tab === 'nutrition') {
          const res = await aiService.getNutrientAdvice(7);
          setNutrientAdvice(res.recommendations);
        } else {
          const res = await aiService.getWorkoutAdvice({ fatigueLevel: fatigue, sorenessMuscles: ['LEGS', 'CHEST'] });
          setWorkoutAdvice(res);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdvice();
  }, [isOpen, tab, fatigue]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border-l border-border-subtle max-w-lg w-full h-full p-6 shadow-2xl flex flex-col justify-between text-content-primary overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Evidence-Based AI Coach</h2>
                <p className="text-[11px] text-content-secondary">DRI & ICMR-NIN verified advisory engine</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Selector */}
          <div className="grid grid-cols-2 p-1 bg-app-bg rounded-xl border border-border-subtle text-xs font-semibold">
            <button
              onClick={() => setTab('nutrition')}
              className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
                tab === 'nutrition' ? 'bg-app-surface text-energy shadow-sm' : 'text-content-secondary'
              }`}
            >
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Nutrient Gap Advisor</span>
            </button>
            <button
              onClick={() => setTab('workout')}
              className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
                tab === 'workout' ? 'bg-app-surface text-protein shadow-sm' : 'text-content-secondary'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Recovery & Form Coach</span>
            </button>
          </div>

          {loading ? (
            <div className="text-xs text-content-tertiary text-center py-12">Analyzing telemetry...</div>
          ) : tab === 'nutrition' ? (
            <div className="space-y-3">
              <div className="text-xs font-bold text-content-secondary uppercase tracking-wider">
                Trailing 7-Day Dietary Optimizations
              </div>
              {nutrientAdvice.map((rec) => (
                <div key={rec.nutrientCode} className="p-4 rounded-xl bg-app-bg border border-border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-content-primary">{rec.nutrientCode}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      rec.priority === 'HIGH' 
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}>
                      {rec.priority} PRIORITY
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary">{rec.message}</p>
                  
                  <div className="pt-2 border-t border-border-subtle/50 text-[11px] space-y-1">
                    <div className="text-content-primary font-medium">Whole food sources:</div>
                    <div className="text-content-secondary">{rec.recommendedWholeFoods.join(', ')}</div>
                    <div className="text-energy font-medium mt-1">Supplement: {rec.recommendedSupplement}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-content-secondary uppercase tracking-wider">Current Fatigue Level</label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {['LOW', 'MODERATE', 'HIGH', 'EXTREME'].map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setFatigue(lvl)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        fatigue === lvl 
                          ? 'bg-protein/20 border-protein text-protein' 
                          : 'bg-app-bg border-border-subtle text-content-secondary hover:border-border-active'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {workoutAdvice && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-app-bg border border-border-subtle space-y-2">
                    <div className="text-xs font-bold text-protein uppercase tracking-wider">Readiness Assessment</div>
                    <p className="text-xs text-content-primary">{workoutAdvice.adviceSummary}</p>
                    <ul className="list-disc list-inside text-xs text-content-secondary space-y-1 pt-2">
                      {workoutAdvice.recommendedActions.map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                  </div>

                  {workoutAdvice.substitutions.length > 0 && (
                    <div className="p-4 rounded-xl bg-app-bg border border-border-subtle space-y-2">
                      <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">Smart Substitutions</div>
                      {workoutAdvice.substitutions.map((sub, i) => (
                        <div key={i} className="text-xs space-y-0.5 pt-1">
                          <div className="font-semibold text-content-primary">{sub.muscleGroup}:</div>
                          <div className="text-content-secondary">{sub.recommendation}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-border-subtle flex items-center justify-between text-[11px] text-content-tertiary">
          <div className="flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>ACSM & DRI Verified Rules</span>
          </div>
          <button onClick={onClose} className="px-3 py-1 rounded-lg bg-app-bg hover:bg-app-surface-elev text-content-secondary font-bold">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
