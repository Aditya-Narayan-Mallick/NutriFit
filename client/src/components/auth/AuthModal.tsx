import React, { useState, useMemo } from 'react';
import { ShieldCheck, X, LogIn, UserPlus, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { LegalModal } from '../legal/LegalModal';
import { checkEmailTypo } from '../../utils/emailValidator';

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
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'terms' | 'privacy' | 'support'>('terms');
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);

  const { login, register } = useAuthStore();

  // Smart email domain typo detector
  const emailTypo = useMemo(() => checkEmailTypo(email), [email]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      setIsAlreadyRegistered(false);

      // Enforce correction if domain has an obvious typo (e.g. gmail.comy, outlook.con)
      if (emailTypo.hasTypo && emailTypo.isEnforcedCorrection) {
        setErrorMessage(`Please check your email domain. Did you mean ${emailTypo.suggestedEmail}?`);
        setLoading(false);
        return;
      }

      if (isLoginMode) {
        await login(email.trim(), password);
      } else {
        if (!agreedToTerms) {
          setErrorMessage('Please agree to the Terms of Service and Privacy Policy to continue.');
          setLoading(false);
          return;
        }
        await register(email, password);
      }
      onClose();
    } catch (err: any) {
      const isDuplicate = 
        err.code === 'EMAIL_ALREADY_EXISTS' || 
        (err.message && /already exists|already signed up|already registered/i.test(err.message));

      if (isDuplicate) {
        setIsAlreadyRegistered(true);
        setErrorMessage('This email is already signed up. Please log in to your account.');
      } else {
        setIsAlreadyRegistered(false);
        setErrorMessage(err.message || 'Authentication failed');
      }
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
          <div className="p-3 rounded-xl bg-floorAlert/10 border border-floorAlert/30 text-floorAlert text-xs font-semibold flex items-center justify-between gap-2">
            <span>{errorMessage}</span>
            {isAlreadyRegistered && !isLoginMode && (
              <button
                type="button"
                onClick={() => {
                  setIsLoginMode(true);
                  setErrorMessage('');
                  setIsAlreadyRegistered(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shrink-0 cursor-pointer shadow-sm"
              >
                Log In Instead
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-content-secondary">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setIsAlreadyRegistered(false);
              }}
              placeholder="you@example.com"
              className={`mt-1 w-full bg-app-bg border rounded-xl px-3.5 py-2.5 text-sm text-content-primary focus:outline-none transition-all ${
                emailTypo.hasTypo
                  ? 'border-amber-500/60 focus:border-amber-400'
                  : 'border-border-subtle focus:border-energy'
              }`}
            />
            {emailTypo.hasTypo && emailTypo.suggestedEmail && (
              <div className="mt-2 flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 animate-in fade-in slide-in-from-top-1 duration-200">
                <div className="flex items-center space-x-1.5 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">
                    Did you mean <strong className="text-white font-semibold underline decoration-amber-400/50 underline-offset-2">{emailTypo.suggestedEmail}</strong>?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(emailTypo.suggestedEmail!);
                    setErrorMessage('');
                  }}
                  className="ml-2 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 transition-all cursor-pointer shadow-sm hover:shadow active:scale-95"
                >
                  Fix it
                </button>
              </div>
            )}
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

          {!isLoginMode && (
            <div className="flex items-start space-x-2 pt-0.5">
              <input
                type="checkbox"
                id="modal-terms-checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 rounded border-border-subtle bg-app-bg text-energy focus:ring-energy cursor-pointer shrink-0"
              />
              <label htmlFor="modal-terms-checkbox" className="text-[11px] text-content-secondary leading-snug cursor-pointer select-none">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setLegalModalTab('terms');
                    setLegalModalOpen(true);
                  }}
                  className="text-energy hover:underline font-medium cursor-pointer"
                >
                  Terms of Service
                </button>{' '}
                and acknowledge the{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setLegalModalTab('privacy');
                    setLegalModalOpen(true);
                  }}
                  className="text-energy hover:underline font-medium cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
          >
            {isLoginMode ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{loading ? 'Processing...' : isLoginMode ? 'Log In' : 'Sign Up'}</span>
          </button>
        </form>

        <div className="flex items-center justify-center text-xs pt-1">
          <button
            type="button"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setErrorMessage('');
              setIsAlreadyRegistered(false);
            }}
            className="text-content-secondary hover:text-content-primary underline"
          >
            {isLoginMode ? "Don't have an account? Sign Up" : 'Already have an account? Log In'}
          </button>
        </div>

        {/* NFR-10 Medical Disclaimer */}
        <div className="p-3 rounded-xl bg-app-bg border border-border-subtle flex items-start space-x-2 text-[10px] text-content-tertiary">
          <ShieldCheck className="w-4 h-4 text-content-secondary shrink-0 mt-0.5" />
          <span>
            NutriFit provides estimates based on scientific literature (Mifflin–St Jeor & DRI/ICMR-NIN). It is not a substitute for professional medical advice.
          </span>
        </div>
      </div>

      {/* Legal & Policies Modal */}
      <LegalModal
        isOpen={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
        initialTab={legalModalTab}
      />
    </div>
  );
};
