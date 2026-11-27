import React, { useState, useMemo, useEffect } from 'react';
import { 
  Flame, 
  Dumbbell, 
  Check, 
  X, 
  Eye, 
  EyeOff, 
  LogIn, 
  UserPlus, 
  ArrowRight, 
  TrendingUp, 
  Utensils, 
  Activity,
  AlertCircle,
  Target,
  Sparkles,
  KeyRound,
  CheckCircle2,
  ArrowLeft
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';
import { LegalModal } from '../components/legal/LegalModal';
import { checkEmailTypo } from '../utils/emailValidator';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { EmailOtpModal } from '../components/auth/EmailOtpModal';

export const AuthPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'auth' | 'forgot' | 'reset'>('auth');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<'terms' | 'privacy' | 'support'>('terms');
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);

  const { login, register, demoLogin, googleLogin } = useAuthStore();

  // URL fragment detector for reset-password and verify-email (#token=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    const pathname = window.location.pathname.toLowerCase();
    const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
    const tokenFromHash = hashParams.get('token');

    if (pathname.includes('/verify-email') && tokenFromHash) {
      setLoading(true);
      authService.verifyEmail(tokenFromHash)
        .then((res) => {
          setInfoMessage(res.message || 'Email verified successfully! You may now sign in.');
          setViewMode('auth');
          setIsLoginMode(true);
        })
        .catch((err) => {
          setErrorMessage(err.message || 'Failed to verify email address. The link may have expired.');
        })
        .finally(() => setLoading(false));
    } else if ((pathname.includes('/reset-password') || pathname.includes('/auth/reset')) && tokenFromHash) {
      setResetToken(tokenFromHash);
      setViewMode('reset');
    }
  }, []);

  // Smart email domain typo detector
  const emailTypo = useMemo(() => checkEmailTypo(email), [email]);

  // Password criteria check
  const passwordCriteria = useMemo(() => {
    return {
      length: password.length >= 8 && password.length <= 128,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const entropyScore = useMemo(() => {
    let score = 0;
    if (passwordCriteria.length) score++;
    if (passwordCriteria.uppercase) score++;
    if (passwordCriteria.lowercase) score++;
    if (passwordCriteria.number) score++;
    if (passwordCriteria.special) score++;
    return score;
  }, [passwordCriteria]);

  const entropyLabel = useMemo(() => {
    if (password.length === 0) return { label: 'Enter password', color: 'bg-slate-700', text: 'text-slate-400' };
    if (entropyScore <= 2) return { label: 'Too Weak', color: 'bg-rose-500', text: 'text-rose-400' };
    if (entropyScore <= 4) return { label: 'Almost There', color: 'bg-amber-500', text: 'text-amber-400' };
    return { label: 'Strong & Secure', color: 'bg-emerald-500', text: 'text-emerald-400' };
  }, [entropyScore, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setLoading(true);

    try {
      setIsAlreadyRegistered(false);

      if (viewMode === 'forgot') {
        const res = await authService.forgotPassword(email.trim());
        setInfoMessage(res.message || 'If an account exists with this email address, a password reset link has been sent.');
        return;
      }

      if (viewMode === 'reset') {
        if (entropyScore < 5) {
          setErrorMessage('Password must satisfy all complexity criteria (8+ chars, upper, lower, number, special).');
          return;
        }
        const res = await authService.resetPassword(resetToken, password);
        setInfoMessage(res.message || 'Password successfully reset! Please sign in with your new password.');
        setViewMode('auth');
        setIsLoginMode(true);
        setPassword('');
        return;
      }

      // Enforce correction if domain has an obvious typo
      if (emailTypo.hasTypo && emailTypo.isEnforcedCorrection) {
        setErrorMessage(`Please check your email domain. Did you mean ${emailTypo.suggestedEmail}?`);
        return;
      }

      if (isLoginMode) {
        await login(email.trim(), password);
      } else {
        if (!agreedToTerms) {
          setErrorMessage('Please agree to the Terms of Service and Privacy Policy to create your account.');
          return;
        }
        if (entropyScore < 5) {
          setErrorMessage('Password must satisfy all complexity criteria (8+ chars, upper, lower, number, special).');
          return;
        }
        await register(email.trim(), password);
        setShowOtpModal(true);
      }
    } catch (err: any) {
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setShowOtpModal(true);
        return;
      }

      const isDuplicate = 
        err.code === 'EMAIL_ALREADY_EXISTS' || 
        (err.message && /already exists|already signed up|already registered/i.test(err.message));

      if (isDuplicate) {
        setIsAlreadyRegistered(true);
        setErrorMessage('This email is already signed up. Please log in to your account.');
      } else {
        setIsAlreadyRegistered(false);
        setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClick = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setLoading(true);
    try {
      await demoLogin();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not launch sandbox session. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden font-sans">
      
      {/* Dynamic Ambient Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[38rem] h-[38rem] bg-blue-600/10 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute top-[40%] right-[-10%] w-[32rem] h-[32rem] bg-indigo-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-10%] left-[30%] w-[30rem] h-[30rem] bg-emerald-500/10 rounded-full blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(59,130,246,0.12),rgba(255,255,255,0))]" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-white/10">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white leading-none block">
              NutriFit
            </span>
            <span className="text-[11px] font-medium text-blue-400/90 tracking-wide block mt-0.5">
              Food meets fitness
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Split */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 py-6 lg:py-10 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center w-full">
          
          {/* LEFT COLUMN: Clean Hero & Value Highlights */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                <span>Fitness & Nutrition, Simplified</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight leading-[1.12] text-white">
                Eat better. Train smarter. <br />
                <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-400 bg-clip-text text-transparent">
                  Stay consistent.
                </span>
              </h1>

              <p className="text-slate-400 text-sm sm:text-base leading-relaxed max-w-xl">
                Log meals in seconds with plain English, track your progressive overload effortlessly, and reach your body goals with clear, real-time insights.
              </p>
            </div>

            {/* Quick 3 Value Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-blue-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Instant Logging</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Type what you ate, get macros instantly.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-emerald-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Smart Overload</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Auto-tracks volume & tells you when to add weight.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-sm">
                <div className="text-indigo-400 mb-1 flex items-center space-x-1.5 font-semibold text-xs">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Daily Clarity</span>
                </div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  Clear visual targets for nutrition & workouts.
                </div>
              </div>
            </div>

            {/* PLATFORM FEATURE SHOWCASE */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-5">
              <div className="border-b border-slate-800/80 pb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-blue-400" />
                  <span>Platform Highlights</span>
                </span>
                <span className="text-[11px] text-slate-500 font-medium">Built for longevity</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <Utensils className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Natural Language Meals</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Log whole meals using everyday sentences. AI extracts calories and macros in milliseconds.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                    <Target className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Scientific Macro Targets</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Personalized AMDR targets and TDEE calculations adapted dynamically to your goals.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <Dumbbell className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Progressive Overload</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Track set volume, RPE, and auto-calculated tonnage to ensure steady strength progression.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Multi-Device Sessions</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Stay logged in securely across web and mobile with token rotation and active device controls.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Auth Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative space-y-6">
              
              {/* Tabs (Only in standard Auth mode) */}
              {viewMode === 'auth' && (
                <div className="grid grid-cols-2 p-1 bg-slate-950/80 border border-slate-800 rounded-2xl text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoginMode(true);
                      setErrorMessage('');
                      setInfoMessage('');
                    }}
                    className={`py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                      isLoginMode 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Log In</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsLoginMode(false);
                      setErrorMessage('');
                      setInfoMessage('');
                    }}
                    className={`py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                      !isLoginMode 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}

              {/* Title Header */}
              <div>
                {viewMode === 'auth' && (
                  <>
                    <h2 className="text-2xl font-bold text-white tracking-tight">
                      {isLoginMode ? 'Welcome Back' : 'Create Your Account'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {isLoginMode 
                        ? 'Enter your credentials to access your dashboard.' 
                        : 'Start tracking meals and workouts in seconds.'}
                    </p>
                  </>
                )}

                {viewMode === 'forgot' && (
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('auth');
                        setErrorMessage('');
                        setInfoMessage('');
                      }}
                      className="inline-flex items-center space-x-1.5 text-xs text-blue-400 hover:text-blue-300 font-medium mb-2 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Log In</span>
                    </button>
                    <h2 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
                      <KeyRound className="w-6 h-6 text-blue-400" />
                      <span>Reset Password</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Enter your email address and we'll send you a single-use recovery link.
                    </p>
                  </div>
                )}

                {viewMode === 'reset' && (
                  <div className="space-y-1">
                    <h2 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
                      <KeyRound className="w-6 h-6 text-emerald-400" />
                      <span>New Password</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Enter a new strong password to regain access to your account.
                    </p>
                  </div>
                )}
              </div>

              {/* Success Info Alert */}
              {infoMessage && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-start space-x-2.5 animate-in fade-in duration-200 shadow-md shadow-emerald-950/20">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{infoMessage}</span>
                </div>
              )}

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in duration-200 shadow-md shadow-rose-950/20">
                  <div className="flex items-start space-x-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                  {isAlreadyRegistered && !isLoginMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoginMode(true);
                        setErrorMessage('');
                        setIsAlreadyRegistered(false);
                      }}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-md shadow-blue-600/30 cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0 active:scale-95"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Log In Instead</span>
                    </button>
                  )}
                </div>
              )}

              {/* Authentication / Password Reset Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                
                {/* Email Input (Auth or Forgot Password mode) */}
                {viewMode !== 'reset' && (
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setIsAlreadyRegistered(false);
                      }}
                      placeholder="you@example.com"
                      className={`w-full bg-slate-950/80 border rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                        emailTypo.hasTypo
                          ? 'border-amber-500/60 focus:border-amber-400 focus:ring-amber-400/50'
                          : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500'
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
                )}

                {/* Password Input (Auth mode or Reset mode) */}
                {viewMode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-300">
                        {viewMode === 'reset' ? 'New Password' : 'Password'}
                      </label>
                      {viewMode === 'auth' && isLoginMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode('forgot');
                            setErrorMessage('');
                            setInfoMessage('');
                          }}
                          className="text-[11px] text-slate-400 hover:text-blue-400 cursor-pointer transition-colors"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Password Strength Checklist (Sign Up or Reset Mode) */}
                {(viewMode === 'reset' || (!isLoginMode && viewMode === 'auth')) && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-medium">Password Strength:</span>
                      <span className={`font-bold ${entropyLabel.text}`}>{entropyLabel.label}</span>
                    </div>

                    <div className="grid grid-cols-5 gap-1.5 h-1">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-full rounded-full transition-all duration-300 ${
                            entropyScore >= level ? entropyLabel.color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-1 text-[10px]">
                      <div className={`flex items-center space-x-1 ${passwordCriteria.length ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.length ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>8+ characters</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.uppercase ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.uppercase ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Uppercase letter</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.number ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.number ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Number (0–9)</span>
                      </div>
                      <div className={`flex items-center space-x-1 ${passwordCriteria.special ? 'text-emerald-400 font-medium' : 'text-slate-500'}`}>
                        {passwordCriteria.special ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
                        <span>Special character</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Terms of Service & Privacy Policy Checkbox (Sign Up Mode) */}
                {viewMode === 'auth' && !isLoginMode && (
                  <div className="flex items-start space-x-2.5 pt-1 px-0.5">
                    <input
                      type="checkbox"
                      id="terms-checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900 cursor-pointer shrink-0"
                    />
                    <label htmlFor="terms-checkbox" className="text-xs text-slate-400 leading-snug cursor-pointer select-none">
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setLegalModalTab('terms');
                          setLegalModalOpen(true);
                        }}
                        className="text-blue-400 hover:text-blue-300 underline font-medium cursor-pointer"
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
                        className="text-blue-400 hover:text-blue-300 underline font-medium cursor-pointer"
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
                  className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-all shadow-lg shadow-blue-600/25 disabled:opacity-50 mt-1 cursor-pointer active:scale-[0.98]"
                >
                  <span>
                    {loading 
                      ? 'Processing...' 
                      : viewMode === 'forgot'
                      ? 'Send Recovery Link'
                      : viewMode === 'reset'
                      ? 'Set New Password'
                      : isLoginMode 
                      ? 'Sign In to Dashboard' 
                      : 'Create My Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Social Login Divider & Google Sign-In */}
              {viewMode === 'auth' && (
                <div className="space-y-3 pt-1">
                  <div className="relative flex items-center justify-center">
                    <div className="border-t border-slate-800 w-full"></div>
                    <span className="bg-slate-900/90 px-3 text-[11px] text-slate-500 uppercase tracking-wider font-semibold absolute">
                      or continue with
                    </span>
                  </div>

                  <GoogleSignInButton
                    onSuccess={async (credential) => {
                      setLoading(true);
                      setErrorMessage('');
                      try {
                        await googleLogin(credential);
                      } catch (err: any) {
                        setErrorMessage(err.message || 'Google authentication failed.');
                      } finally {
                        setLoading(false);
                      }
                    }}
                    onError={(err) => setErrorMessage(err)}
                    text={isLoginMode ? 'signin_with' : 'signup_with'}
                    disabled={loading}
                  />
                </div>
              )}

              {/* Demo Sandbox Quick Launcher (AR-6.1 - AR-6.4) */}
              {viewMode === 'auth' && (
                <div className="pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={handleDemoClick}
                    disabled={loading}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-slate-950/60 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white font-medium text-xs transition-all cursor-pointer active:scale-[0.98] shadow-sm hover:border-slate-700"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>Explore Demo Sandbox (No Sign-Up Needed)</span>
                  </button>
                </div>
              )}

            </div>
          </div>

        </div>
      </main>

      {/* Clean Modern Footer */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <div className="flex items-center space-x-2">
          <span>© {new Date().getFullYear()} NutriFit.</span>
          <span>Simple, smart fitness tracking.</span>
        </div>
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={() => { setLegalModalTab('privacy'); setLegalModalOpen(true); }}
            className="hover:text-slate-300 cursor-pointer transition-colors"
          >
            Privacy
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => { setLegalModalTab('terms'); setLegalModalOpen(true); }}
            className="hover:text-slate-300 cursor-pointer transition-colors"
          >
            Terms
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => { setLegalModalTab('support'); setLegalModalOpen(true); }}
            className="hover:text-slate-300 cursor-pointer transition-colors"
          >
            Support
          </button>
        </div>
      </footer>

      {/* Legal & Policies Modal */}
      <LegalModal
        isOpen={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
        initialTab={legalModalTab}
      />

      {/* 6-Digit Email OTP Verification Modal */}
      <EmailOtpModal
        isOpen={showOtpModal}
        email={email}
        onSuccess={() => {
          setShowOtpModal(false);
          window.location.href = '/';
        }}
        onClose={() => {
          setShowOtpModal(false);
          window.location.href = '/';
        }}
      />
    </div>
  );
};
