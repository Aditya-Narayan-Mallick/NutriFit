import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Utensils, 
  Dumbbell, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface LoginTransitionScreenProps {
  onFinish: () => void;
}

const STEPS = [
  {
    phase: 0,
    text: 'Syncing your nutrition & macro profile...',
    icon: Utensils,
    accent: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10'
  },
  {
    phase: 45,
    text: 'Loading progressive workout logs...',
    icon: Dumbbell,
    accent: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/10'
  },
  {
    phase: 85,
    text: 'Ready! Entering your dashboard...',
    icon: CheckCircle2,
    accent: 'text-indigo-300',
    border: 'border-indigo-500/30',
    bg: 'bg-indigo-500/10'
  }
];

export const LoginTransitionScreen: React.FC<LoginTransitionScreenProps> = ({ onFinish }) => {
  const { user } = useAuthStore();
  const [progress, setProgress] = useState(0);

  // Smooth progress animation over ~2.2 seconds
  useEffect(() => {
    const startTime = Date.now();
    const duration = 2200; // 2.2 seconds

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const calculated = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(calculated);

      if (calculated >= 100) {
        clearInterval(timer);
        setTimeout(() => {
          onFinish();
        }, 300);
      }
    }, 25);

    return () => clearInterval(timer);
  }, [onFinish]);

  // Current active step text
  const currentStep = progress < 45 ? STEPS[0] : progress < 85 ? STEPS[1] : STEPS[2];
  const StepIcon = currentStep.icon;

  const displayName = user?.email ? user.email.split('@')[0] : 'Athlete';

  return (
    <div className="fixed inset-0 z-50 bg-[#090D16] text-slate-100 flex flex-col items-center justify-center p-6 select-none overflow-hidden font-sans">
      
      {/* Dynamic Ambient Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Emerald Glow (Food) */}
        <div className="absolute top-1/4 left-1/4 w-[32rem] h-[32rem] bg-emerald-500/15 rounded-full blur-[140px] animate-pulse" />
        {/* Cobalt Glow (Fitness) */}
        <div className="absolute bottom-1/4 right-1/4 w-[34rem] h-[34rem] bg-blue-600/15 rounded-full blur-[140px]" />
        {/* Central Radial Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1),transparent_70%)]" />
      </div>

      {/* Main Glassmorphic Transition Card */}
      <div className="relative z-10 max-w-md w-full text-center space-y-8 animate-fadeIn">
        
        {/* Visual Brand Symbol with Meeting Icons */}
        <div className="relative inline-flex items-center justify-center">
          
          {/* Animated Connecting Rings */}
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-blue-500/30 to-indigo-500/20 blur-xl animate-pulse" />
          
          <div className="relative flex items-center space-x-3 p-3 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-2xl backdrop-blur-xl">
            {/* Food Pill */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
              <Utensils className="w-4 h-4" />
              <span>Food</span>
            </div>

            {/* Spark Symbol */}
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/30 border border-white/20">
              <Flame className="w-6 h-6 text-white animate-pulse" />
            </div>

            {/* Fitness Pill */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 text-xs font-bold">
              <Dumbbell className="w-4 h-4" />
              <span>Fitness</span>
            </div>
          </div>
        </div>

        {/* Central Brand Typography */}
        <div className="space-y-1.5">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            NutriFit
          </h1>
          <p className="text-base sm:text-lg font-semibold bg-gradient-to-r from-emerald-400 via-blue-400 to-indigo-300 bg-clip-text text-transparent tracking-wide">
            Food meets fitness
          </p>
        </div>

        {/* Welcome Athlete Pill */}
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Welcome, <span className="text-white font-bold capitalize">{displayName}</span></span>
        </div>

        {/* Dynamic Progress & Status Indicator */}
        <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-md space-y-3.5 shadow-xl">
          
          {/* Active Step Indicator */}
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <div className={`p-1.5 rounded-lg border ${currentStep.bg} ${currentStep.border} ${currentStep.accent}`}>
                <StepIcon className="w-3.5 h-3.5" />
              </div>
              <span className="text-slate-300 font-medium">{currentStep.text}</span>
            </div>
            <span className="font-mono text-xs font-bold text-blue-400">{progress}%</span>
          </div>

          {/* Smooth Gradient Progress Bar */}
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden p-0.5 border border-slate-800/80">
            <div 
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-blue-500 to-indigo-500 transition-all duration-75 shadow-sm shadow-blue-500/50"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Skip Button for Instant Navigation */}
        <div>
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-900/60 transition-colors cursor-pointer"
          >
            <span>Enter Dashboard now</span>
            <ArrowRight className="w-3 h-3 text-blue-400" />
          </button>
        </div>

      </div>

    </div>
  );
};
