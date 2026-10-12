import React, { useState } from 'react';
import { ShieldCheck, X, LogIn, UserPlus } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register, demoLogin } = useAuthStore();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      if (isLoginMode) {
        await login(email, password);
      } else {
        await register(email, password);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setLoading(true);
    try {
      await demoLogin();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdmin = async () => {
    setLoading(true);
    try {
      await login('admin@nutrifit.io', 'Password123!');
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 text-content-primary relative">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-xl font-bold">{isLoginMode ? 'Welcome Back' : 'Create NutriFit Account'}</h2>
          <p className="text-xs text-content-secondary mt-1">
            Access evidence-based nutrition tracking, AI meal parsing, and workout guides.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-floorAlert/10 border border-floorAlert/30 text-floorAlert text-xs font-semibold">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-content-secondary">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-sm text-content-primary focus:outline-none focus:border-energy"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-content-secondary">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-sm text-content-primary focus:outline-none focus:border-energy"
            />
            {!isLoginMode && (
              <p className="text-[11px] text-content-tertiary mt-1.5 leading-relaxed">
                Must be at least 8 characters with uppercase, lowercase, number, and special character.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
          >
            {isLoginMode ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{loading ? 'Processing...' : isLoginMode ? 'Log In' : 'Sign Up'}</span>
          </button>
        </form>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            onClick={() => setIsLoginMode(!isLoginMode)}
            className="text-content-secondary hover:text-content-primary underline"
          >
            {isLoginMode ? "Don't have an account? Sign Up" : 'Already have an account? Log In'}
          </button>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="text-energy font-bold hover:underline"
            >
              Demo User
            </button>
            <span className="text-content-tertiary">•</span>
            <button
              type="button"
              onClick={handleQuickAdmin}
              className="text-purple-400 font-bold hover:underline"
            >
              Admin Login
            </button>
          </div>
        </div>

        {/* NFR-10 Medical Disclaimer */}
        <div className="p-3 rounded-xl bg-app-bg border border-border-subtle flex items-start space-x-2 text-[10px] text-content-tertiary">
          <ShieldCheck className="w-4 h-4 text-content-secondary shrink-0 mt-0.5" />
          <span>
            NutriFit provides estimates based on scientific literature (Mifflin–St Jeor & DRI/ICMR-NIN). It is not a substitute for professional medical advice.
          </span>
        </div>
      </div>
    </div>
  );
};
