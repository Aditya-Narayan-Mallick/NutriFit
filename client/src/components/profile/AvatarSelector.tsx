import React from 'react';

export interface AvatarOption {
  id: string;
  label: string;
  gender: 'MALE' | 'FEMALE' | 'UNISEX';
  bgGradient: string;
  emoji: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  // Male Fitness Avatars
  { id: 'm_gym_beast', label: 'Iron Lifter', gender: 'MALE', bgGradient: 'from-blue-600 to-indigo-700', emoji: '🏋️‍♂️' },
  { id: 'm_runner', label: 'Speed Runner', gender: 'MALE', bgGradient: 'from-amber-500 to-orange-600', emoji: '🏃‍♂️' },
  { id: 'm_boxer', label: 'Fighter', gender: 'MALE', bgGradient: 'from-red-600 to-rose-700', emoji: '🥊' },
  { id: 'm_calisthenics', label: 'Acrobat', gender: 'MALE', bgGradient: 'from-emerald-500 to-teal-700', emoji: '🤸‍♂️' },
  { id: 'm_swimmer', label: 'Swimmer', gender: 'MALE', bgGradient: 'from-cyan-500 to-blue-600', emoji: '🏊‍♂️' },
  { id: 'm_cyclist', label: 'Cyclist', gender: 'MALE', bgGradient: 'from-violet-600 to-purple-800', emoji: '🚴‍♂️' },

  // Female Fitness Avatars
  { id: 'f_gym_power', label: 'Power Athlete', gender: 'FEMALE', bgGradient: 'from-pink-500 to-rose-600', emoji: '🏋️‍♀️' },
  { id: 'f_runner', label: 'Trail Runner', gender: 'FEMALE', bgGradient: 'from-orange-500 to-amber-600', emoji: '🏃‍♀️' },
  { id: 'f_yoga', label: 'Zen Yogi', gender: 'FEMALE', bgGradient: 'from-teal-400 to-emerald-600', emoji: '🧘‍♀️' },
  { id: 'f_boxer', label: 'Champion', gender: 'FEMALE', bgGradient: 'from-fuchsia-600 to-pink-700', emoji: '🥊' },
  { id: 'f_swimmer', label: 'Aqua Racer', gender: 'FEMALE', bgGradient: 'from-sky-400 to-blue-600', emoji: '🏊‍♀️' },
  { id: 'f_cyclist', label: 'Road Cyclist', gender: 'FEMALE', bgGradient: 'from-purple-500 to-indigo-700', emoji: '🚴‍♀️' },

  // Mascot & Fun Avatars
  { id: 'u_flame', label: 'Calorie Crusher', gender: 'UNISEX', bgGradient: 'from-amber-400 to-red-600', emoji: '🔥' },
  { id: 'u_target', label: 'Goal Master', gender: 'UNISEX', bgGradient: 'from-emerald-400 to-teal-600', emoji: '🎯' },
  { id: 'u_trophy', label: 'Champion', gender: 'UNISEX', bgGradient: 'from-yellow-400 to-amber-600', emoji: '🏆' },
];

export const getAvatarById = (id?: string | null): AvatarOption => {
  return AVATAR_OPTIONS.find((a) => a.id === id) || AVATAR_OPTIONS[0];
};

interface UserAvatarProps {
  avatarId?: string | null;
  fallbackInitials?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatarId,
  fallbackInitials = 'NF',
  size = 'md',
  className = '',
}) => {
  const avatar = AVATAR_OPTIONS.find((a) => a.id === avatarId);

  const sizeClasses = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-12 h-12 text-xl',
    xl: 'w-16 h-16 text-3xl',
  };

  if (!avatar) {
    return (
      <div
        className={`rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-white shadow-sm ring-1 ring-white/10 shrink-0 ${sizeClasses[size]} ${className}`}
      >
        {fallbackInitials}
      </div>
    );
  }

  return (
    <div
      className={`rounded-full bg-gradient-to-tr ${avatar.bgGradient} flex items-center justify-center select-none shadow-md ring-1 ring-white/15 shrink-0 transition-transform ${sizeClasses[size]} ${className}`}
      title={avatar.label}
    >
      <span role="img" aria-label={avatar.label} className="leading-none drop-shadow-sm">
        {avatar.emoji}
      </span>
    </div>
  );
};

