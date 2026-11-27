import React, { useState, useEffect } from 'react';
import { 
  X, 
  User as UserIcon, 
  Mail, 
  Calendar, 
  Ruler, 
  Weight, 
  Activity, 
  Target, 
  Laptop, 
  LogOut, 
  LogIn, 
  Edit3, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Shield,
  Utensils,
  Sparkles
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { UserAvatar, AVATAR_OPTIONS } from './AvatarSelector';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDevices: () => void;
  onOpenAuthModal: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  onOpenDevices,
  onOpenAuthModal,
}) => {
  const { user, profile, isAuthenticated, logout, saveProfile } = useAuthStore();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form states
  const [avatar, setAvatar] = useState<string>('m_gym_beast');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(70);
  const [activity, setActivity] = useState<'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'VERY_ACTIVE' | 'ATHLETE'>('MODERATE');
  const [goal, setGoal] = useState<'FAT_LOSS' | 'MAINTAIN' | 'LEAN_MUSCLE' | 'MUSCLE_GROWTH' | 'BULK'>('MAINTAIN');
  const [dietType, setDietType] = useState('BALANCED');
  const [avatarTab, setAvatarTab] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');

  useEffect(() => {
    if (profile) {
      setAvatar(profile.avatar || (profile.sex === 'FEMALE' ? 'f_gym_power' : 'm_gym_beast'));
      setDob(profile.dob ? profile.dob.split('T')[0] : '1995-01-01');
      setSex(profile.sex || 'MALE');
      setHeightCm(profile.heightCm || 175);
      setWeightKg(profile.weightKg || 70);
      setActivity(profile.activity || 'MODERATE');
      setGoal(profile.goal || 'MAINTAIN');
      setDietType(profile.dietType || 'BALANCED');
    }
  }, [profile, isOpen]);

  if (!isOpen) return null;

  // Calculate age from dob
  const calculateAge = (dobString?: string) => {
    if (!dobString) return null;
    const birth = new Date(dobString);
    if (isNaN(birth.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const age = calculateAge(profile?.dob || dob);

  // Quick 1-click avatar update without entering full edit mode
  const handleQuickSelectAvatar = async (avatarId: string) => {
    setAvatar(avatarId);
    setLoading(true);
    setFeedback(null);
    try {
      await saveProfile({
        avatar: avatarId,
        dob: profile?.dob || new Date('1995-01-01').toISOString(),
        sex: profile?.sex || sex,
        heightCm: profile?.heightCm || heightCm,
        weightKg: profile?.weightKg || weightKg,
        activity: profile?.activity || activity,
        goal: profile?.goal || goal,
        dietType: profile?.dietType || dietType,
      });
      setFeedback({ type: 'success', message: 'Avatar updated!' });
      setShowAvatarPicker(false);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update avatar.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      await saveProfile({
        avatar,
        dob: new Date(dob).toISOString(),
        sex,
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        activity,
        goal,
        dietType,
      });
      setFeedback({ type: 'success', message: 'Profile & Avatar updated successfully!' });
      setIsEditing(false);
      setShowAvatarPicker(false);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update profile.' });
    } finally {
      setLoading(false);
    }
  };

  const filteredAvatars = AVATAR_OPTIONS.filter((opt) => {
    if (avatarTab === 'ALL') return true;
    return opt.gender === avatarTab || opt.gender === 'UNISEX';
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-white relative max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3.5">
            {/* Clickable Avatar with edit badge */}
            <div 
              onClick={() => {
                if (isAuthenticated) {
                  setShowAvatarPicker(!showAvatarPicker);
                }
              }}
              className="relative cursor-pointer group"
              title="Click to change your avatar"
            >
              <UserAvatar 
                avatarId={profile?.avatar || avatar} 
                fallbackInitials={user?.email ? user.email.slice(0, 2).toUpperCase() : 'NF'}
                size="lg"
                className="group-hover:ring-2 group-hover:ring-blue-400 group-hover:scale-105 transition-all"
              />
              {isAuthenticated && (
                <div className="absolute -bottom-1 -right-1 p-1 bg-blue-600 rounded-full text-white shadow-md border-2 border-slate-900 group-hover:bg-blue-500 transition-colors">
                  <Edit3 className="w-2.5 h-2.5" />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold tracking-tight">
                  {isAuthenticated ? 'User Profile & Settings' : 'Guest Profile'}
                </h2>
                {isAuthenticated && !isEditing && (
                  <button
                    type="button"
                    onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                    className="text-[10px] font-semibold text-blue-400 hover:text-blue-300 px-2 py-0.5 rounded-md bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 transition-colors cursor-pointer"
                  >
                    {showAvatarPicker ? 'Hide Avatars' : 'Change Avatar'}
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400 flex items-center space-x-1 mt-0.5">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span className="truncate max-w-[260px]">{user?.email || 'Not signed in'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center space-x-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Quick Avatar Picker Drawer (Toggled from header avatar) */}
        {isAuthenticated && showAvatarPicker && (
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-blue-500/40 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Select Your Avatar</span>
              </span>

              {/* Filter Tabs */}
              <div className="flex items-center space-x-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                {(['ALL', 'MALE', 'FEMALE'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAvatarTab(tab)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      avatarTab === tab
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'MALE' ? 'Male' : 'Female'}
                  </button>
                ))}
              </div>
            </div>

            {/* Avatars Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[160px] overflow-y-auto pr-1">
              {filteredAvatars.map((opt) => {
                const isSelected = (profile?.avatar || avatar) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleQuickSelectAvatar(opt.id)}
                    className={`p-2 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative group ${
                      isSelected
                        ? 'bg-blue-500/25 ring-2 ring-blue-500 shadow-md scale-105'
                        : 'bg-slate-900/80 hover:bg-slate-850 border border-slate-800'
                    }`}
                    title={opt.label}
                  >
                    <div className={`w-9 h-9 rounded-full bg-gradient-to-tr ${opt.bgGradient} flex items-center justify-center text-lg shadow-sm group-hover:scale-110 transition-transform`}>
                      {opt.emoji}
                    </div>
                    <span className="text-[10px] text-slate-300 mt-1 truncate max-w-full font-medium">
                      {opt.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Guest View: prompt to login */}
        {!isAuthenticated ? (
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 text-center space-y-4">
            <div className="p-3 bg-blue-500/10 text-blue-400 w-fit mx-auto rounded-xl">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Sign in to save your body profile</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Sync your fitness avatar, age, height, weight, calorie targets, and active devices across web & mobile.
              </p>
            </div>
            <button
              onClick={() => {
                onClose();
                onOpenAuthModal();
              }}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-lg shadow-blue-600/25 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Create Account</span>
            </button>
          </div>
        ) : (
          /* Authenticated User: Profile Stats and Editing */
          <div className="space-y-4">
            
            {/* Quick Metrics Cards */}
            {!isEditing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Calendar className="w-3 h-3 text-blue-400" />
                      <span>Age</span>
                    </span>
                    <span className="text-base font-bold text-white mt-1">
                      {age !== null ? `${age} yrs` : 'Not set'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Ruler className="w-3 h-3 text-emerald-400" />
                      <span>Height</span>
                    </span>
                    <span className="text-base font-bold text-white mt-1">
                      {profile?.heightCm ? `${profile.heightCm} cm` : 'Not set'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Weight className="w-3 h-3 text-amber-400" />
                      <span>Weight</span>
                    </span>
                    <span className="text-base font-bold text-white mt-1">
                      {profile?.weightKg ? `${profile.weightKg} kg` : 'Not set'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                      <Target className="w-3 h-3 text-purple-400" />
                      <span>Goal</span>
                    </span>
                    <span className="text-xs font-bold text-white mt-1 truncate">
                      {profile?.goal?.replace(/_/g, ' ') || 'Maintain'}
                    </span>
                  </div>
                </div>

                {/* Additional Info Row */}
                <div className="p-3.5 rounded-xl bg-slate-950/40 border border-slate-800/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center space-x-1.5">
                      <Activity className="w-3.5 h-3.5 text-blue-400" />
                      <span>Activity Level:</span>
                    </span>
                    <span className="font-semibold text-slate-200">
                      {profile?.activity?.replace(/_/g, ' ') || 'Moderate'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center space-x-1.5">
                      <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Diet Preference:</span>
                    </span>
                    <span className="font-semibold text-slate-200">
                      {profile?.dietType || 'Balanced'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center space-x-1.5">
                      <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span>Biological Sex:</span>
                    </span>
                    <span className="font-semibold text-slate-200 capitalize">
                      {profile?.sex?.toLowerCase() || 'Male'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                  <span>Edit Body Metrics & Goals</span>
                </button>
              </div>
            ) : (
              /* Edit Form */
              <form onSubmit={handleSave} className="space-y-4">
                
                {/* Avatar Selection Picker in Form */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Choose Fitness Avatar</span>
                    </label>

                    {/* Filter Tabs */}
                    <div className="flex items-center space-x-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                      {(['ALL', 'MALE', 'FEMALE'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setAvatarTab(tab)}
                          className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                            avatarTab === tab
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {tab === 'ALL' ? 'All' : tab === 'MALE' ? 'Male' : 'Female'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Grid of Avatars */}
                  <div className="grid grid-cols-5 gap-2 max-h-[140px] overflow-y-auto pr-1">
                    {filteredAvatars.map((opt) => {
                      const isSelected = avatar === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAvatar(opt.id)}
                          className={`p-2 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer relative group ${
                            isSelected
                              ? 'bg-blue-500/20 ring-2 ring-blue-500 shadow-md scale-105'
                              : 'bg-slate-900/60 hover:bg-slate-850 border border-slate-800'
                          }`}
                          title={opt.label}
                        >
                          <div className={`w-9 h-9 rounded-full bg-gradient-to-tr ${opt.bgGradient} flex items-center justify-center text-lg shadow-sm group-hover:scale-110 transition-transform`}>
                            {opt.emoji}
                          </div>
                          <span className="text-[10px] text-slate-300 mt-1 truncate max-w-full font-medium">
                            {opt.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Biological Sex
                    </label>
                    <select
                      value={sex}
                      onChange={(e) => {
                        const newSex = e.target.value as any;
                        setSex(newSex);
                        if (newSex === 'FEMALE') setAvatarTab('FEMALE');
                        if (newSex === 'MALE') setAvatarTab('MALE');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="250"
                      value={heightCm}
                      onChange={(e) => setHeightCm(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="20"
                      max="300"
                      value={weightKg}
                      onChange={(e) => setWeightKg(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Activity Level
                    </label>
                    <select
                      value={activity}
                      onChange={(e) => setActivity(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="SEDENTARY">Sedentary (Desk Job)</option>
                      <option value="LIGHT">Light Exercise (1-3x/wk)</option>
                      <option value="MODERATE">Moderate Exercise (3-5x/wk)</option>
                      <option value="VERY_ACTIVE">Very Active (6-7x/wk)</option>
                      <option value="ATHLETE">Competitive Athlete</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Goal
                    </label>
                    <select
                      value={goal}
                      onChange={(e) => setGoal(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="FAT_LOSS">Fat Loss (-20%)</option>
                      <option value="MAINTAIN">Maintain Weight</option>
                      <option value="LEAN_MUSCLE">Lean Muscle (+5%)</option>
                      <option value="MUSCLE_GROWTH">Muscle Growth (+10%)</option>
                      <option value="BULK">Aggressive Bulk (+15%)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md shadow-blue-600/25"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{loading ? 'Saving...' : 'Save Profile & Avatar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Quick Actions (Devices & Sign Out) */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDevices();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs transition-all cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                    <Laptop className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <div className="font-semibold">Manage Active Devices</div>
                    <div className="text-[10px] text-slate-400">View logged in web & mobile sessions</div>
                  </div>
                </div>
                <span className="text-[11px] text-blue-400 font-semibold">Open &rarr;</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  logout();
                  onClose();
                }}
                className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 hover:text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of NutriFit</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
