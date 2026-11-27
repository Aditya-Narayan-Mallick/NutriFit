import React, { useEffect, useState, useMemo } from 'react';
import { BodyPart, Exercise, Discipline, SubPartStatus, SubPart } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { formatFriendlyMuscleName } from '../../utils/workoutMath';
import { ExerciseGuideModal } from './ExerciseGuideModal';
import { Search, Dumbbell, Flame, BookOpen, Layers, ChevronDown, Filter } from 'lucide-react';

const DISCIPLINE_OPTIONS: Array<{
  label: string;
  value: Discipline | 'ALL';
  icon: string;
  desc: string;
  allowedBodyParts?: string[];
  hideSubGroups?: boolean;
  categories?: Array<{ id: string; label: string; icon: string }>;
}> = [
  {
    label: 'All Disciplines',
    value: 'ALL',
    icon: '🌐',
    desc: 'Complete cross-disciplinary movement catalog',
  },
  {
    label: 'Gym / Weight Training',
    value: 'GYM',
    icon: '🏋️‍♂️',
    desc: 'Barbell, dumbbell, cable & machine hypertrophy/strength',
    allowedBodyParts: [
      'CHEST',
      'BACK',
      'SHOULDERS',
      'TRICEPS',
      'BICEPS',
      'FOREARMS',
      'CORE',
      'QUADRICEPS',
      'HAMSTRINGS',
      'GLUTES',
      'HIPS',
      'CALVES',
      'NECK (OPT-IN)',
      'FULL BODY',
    ],
  },
  {
    label: 'Calisthenics & Bodyweight',
    value: 'CALISTHENICS',
    icon: '🤸',
    desc: 'Relative bodyweight strength, progressions & gymnastic holds',
    allowedBodyParts: ['CHEST', 'BACK', 'SHOULDERS', 'TRICEPS', 'BICEPS', 'CORE', 'QUADRICEPS', 'GLUTES', 'CALVES'],
  },
  {
    label: 'Yoga & Flow Asanas',
    value: 'YOGA',
    icon: '🧘',
    desc: 'Spine mobility, hip opening, balance & restorative flows',
    hideSubGroups: true,
    categories: [
      { id: 'ALL', label: 'All Poses', icon: '🕉️' },
      { id: 'cat-yoga-standing', label: 'Standing Poses', icon: '🧍' },
      { id: 'cat-yoga-seated', label: 'Seated & Floor', icon: '🧘' },
      { id: 'cat-yoga-hip', label: 'Hip Openers', icon: '🦵' },
      { id: 'cat-yoga-backbend', label: 'Backbends', icon: '🌊' },
      { id: 'cat-yoga-balance', label: 'Balance & Inversions', icon: '⚖️' },
      { id: 'cat-yoga-twist', label: 'Twists & Side Bends', icon: '🔄' },
      { id: 'cat-yoga-restore', label: 'Restorative', icon: '🌙' },
    ],
  },
  {
    label: 'Cardio & Conditioning',
    value: 'CARDIO',
    icon: '🏃',
    desc: 'Aerobic capacity, HIIT sprint intervals & ergometer conditioning',
    hideSubGroups: true,
    categories: [
      { id: 'ALL', label: 'All Cardio', icon: '❤️‍🔥' },
      { id: 'cat-cardio-hiit', label: 'HIIT & Intervals', icon: '⚡' },
      { id: 'cat-cardio-steady', label: 'Steady State', icon: '🏃' },
      { id: 'cat-cardio-plyo', label: 'Plyometric & Jumps', icon: '🦘' },
      { id: 'cat-cardio-machine', label: 'Machine Cardio', icon: '🚴' },
    ],
  },
  {
    label: 'Mobility & Posture',
    value: 'MOBILITY',
    icon: '🧘‍♂️',
    desc: 'Kinetic chain restoration, joint decompression & corrective drills',
    hideSubGroups: true,
    categories: [
      { id: 'ALL', label: 'All Mobility', icon: '🔗' },
      { id: 'cat-mob-upper', label: 'Upper Body', icon: '💪' },
      { id: 'cat-mob-lower', label: 'Lower Body', icon: '🦵' },
      { id: 'cat-mob-spine', label: 'Spine & Core', icon: '🦴' },
      { id: 'cat-mob-full', label: 'Full Body Flows', icon: '🌊' },
    ],
  },
];

export const ExerciseLibraryView: React.FC = () => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [bodyParts, setBodyParts] = useState<BodyPart[]>([]);
  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | 'ALL'>('ALL');
  const [selectedBodyPartId, setSelectedBodyPartId] = useState<string>('ALL');
  const [selectedSubPartId, setSelectedSubPartId] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<SubPartStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    workoutService
      .getBodyParts()
      .then((res) => {
        if (res && res.bodyParts) setBodyParts(res.bodyParts);
      })
      .catch((err) => console.error('Failed to load body parts:', err));
  }, []);

  // When discipline changes, validate that selected body part is still valid
  const handleSelectDiscipline = (disc: Discipline | 'ALL') => {
    setSelectedDiscipline(disc);
    setSelectedSubPartId('ALL');
    setSelectedCategory('ALL');
    const discMeta = DISCIPLINE_OPTIONS.find((d) => d.value === disc);
    if (discMeta?.allowedBodyParts && selectedBodyPartId !== 'ALL') {
      const currentBp = bodyParts.find((bp) => bp.id === selectedBodyPartId);
      const isStillAllowed = currentBp && discMeta.allowedBodyParts.includes(currentBp.name.toUpperCase());
      if (!isStillAllowed) {
        setSelectedBodyPartId('ALL');
      }
    }
  };

  // When body part changes, reset sub-group selection
  const handleSelectBodyPart = (bpId: string) => {
    setSelectedBodyPartId(bpId);
    setSelectedSubPartId('ALL');
  };

  useEffect(() => {
    let isActive = true;
    setLoading(true);

    const isCategoryDiscipline = activeDisciplineMeta?.hideSubGroups;

    workoutService
      .getExercises({
        discipline: selectedDiscipline === 'ALL' ? undefined : selectedDiscipline,
        bodyPartId: isCategoryDiscipline ? undefined : (selectedBodyPartId === 'ALL' ? undefined : selectedBodyPartId),
        subPartId: isCategoryDiscipline ? (selectedCategory !== 'ALL' ? selectedCategory : undefined) : (selectedSubPartId === 'ALL' ? undefined : selectedSubPartId),
        q: searchQuery.trim() || undefined,
      })
      .then((res) => {
        if (isActive) {
          setExercises(res?.exercises || []);
        }
      })
      .catch((err) => {
        if (isActive) {
          console.error('Failed to load exercises:', err);
          setExercises([]);
        }
      })
      .finally(() => {
        if (isActive) {
          setLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [selectedDiscipline, selectedBodyPartId, selectedSubPartId, selectedCategory, searchQuery]);

  // Derive available muscle groups specifically for the selected discipline
  const availableBodyParts: BodyPart[] = useMemo(() => {
    const currentDisc = DISCIPLINE_OPTIONS.find((d) => d.value === selectedDiscipline);
    if (!currentDisc || currentDisc.value === 'ALL' || !currentDisc.allowedBodyParts) {
      return bodyParts;
    }
    return bodyParts.filter((bp) =>
      currentDisc.allowedBodyParts!.some(
        (allowed) => allowed === bp.name.toUpperCase() || bp.name.toUpperCase().includes(allowed)
      )
    );
  }, [bodyParts, selectedDiscipline]);

  // Compute available sub-groups for current selection
  const availableSubParts: SubPart[] = useMemo(() => {
    if (selectedBodyPartId === 'ALL') {
      const all: SubPart[] = [];
      availableBodyParts.forEach((bp) => {
        if (bp.subParts) {
          all.push(...bp.subParts);
        }
      });
      return all;
    }
    const currentBp = availableBodyParts.find(
      (bp) => bp.id === selectedBodyPartId || bp.name.toUpperCase() === selectedBodyPartId.toUpperCase()
    );
    return currentBp?.subParts || [];
  }, [availableBodyParts, selectedBodyPartId]);

  // Filter sub-groups by status tier (CORE / VIEW / SUPPORT)
  const filteredSubParts = useMemo(() => {
    if (selectedStatusFilter === 'ALL') return availableSubParts;
    return availableSubParts.filter((sp) => sp.status === selectedStatusFilter);
  }, [availableSubParts, selectedStatusFilter]);

  const activeDisciplineMeta = useMemo(() => {
    return DISCIPLINE_OPTIONS.find((d) => d.value === selectedDiscipline) || DISCIPLINE_OPTIONS[0];
  }, [selectedDiscipline]);

  // Filter displayed exercises by status tier when selectedSubPartId is ALL, or by category for Yoga/Cardio/Mobility
  const displayedExercises = useMemo(() => {
    let list = exercises;
    if (activeDisciplineMeta?.hideSubGroups && selectedCategory !== 'ALL') {
      return list.filter((ex) => {
        if (ex.primarySubPartId === selectedCategory) return true;
        if ((ex as any).category === selectedCategory) return true;
        if (ex.yogaCategory && selectedCategory.toLowerCase().includes(ex.yogaCategory.toLowerCase())) return true;
        if (ex.pattern && selectedCategory.toLowerCase().includes(ex.pattern.toLowerCase())) return true;
        return false;
      });
    }
    if (selectedStatusFilter === 'ALL' || selectedSubPartId !== 'ALL') {
      return list;
    }
    return list.filter((ex) => {
      const exStatus = ex.primarySubPart?.status || 'CORE';
      return exStatus === selectedStatusFilter;
    });
  }, [exercises, selectedStatusFilter, selectedSubPartId, activeDisciplineMeta, selectedCategory]);

  const selectedBodyPartName = useMemo(() => {
    if (selectedBodyPartId === 'ALL') return 'All Muscle Groups';
    const bp = bodyParts.find((b) => b.id === selectedBodyPartId || b.name.toUpperCase() === selectedBodyPartId.toUpperCase());
    return bp ? bp.name : selectedBodyPartId;
  }, [bodyParts, selectedBodyPartId]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-400" />
            Evidence-Based Exercise Library
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified kinesiology guides, hierarchical muscle taxonomy, and safety cues for all disciplines.
          </p>
        </div>

        {/* Discipline Option Box & Fast Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Discipline Selection Option Box */}
          <div className="relative min-w-[220px]">
            <label className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block mb-1">
              Select Discipline
            </label>
            <div className="relative">
              <select
                id="discipline-select"
                value={selectedDiscipline}
                onChange={(e) => handleSelectDiscipline(e.target.value as Discipline | 'ALL')}
                className="w-full appearance-none pl-9 pr-9 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all cursor-pointer shadow-lg"
              >
                {DISCIPLINE_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value} className="bg-slate-900 text-white py-1">
                    {d.icon} {d.label}
                  </option>
                ))}
              </select>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm pointer-events-none">
                {activeDisciplineMeta.icon}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative min-w-[240px]">
            <label className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block mb-1">
              Search Library
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, alias, or muscle..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors shadow-lg"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Discipline Context Banner */}
      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-base">{activeDisciplineMeta.icon}</span>
          <span>
            <strong className="text-white">{activeDisciplineMeta.label}:</strong>{' '}
            <span className="text-slate-400">{activeDisciplineMeta.desc}</span>
          </span>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700/80 flex-shrink-0">
          {displayedExercises.length} {displayedExercises.length === 1 ? 'Exercise' : 'Exercises'}
        </span>
      </div>

      {/* Discipline-Aware Filter Section */}
      <div className="space-y-3">
        {activeDisciplineMeta.hideSubGroups && activeDisciplineMeta.categories ? (
          /* Category-based filters for Yoga / Cardio / Mobility */
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-emerald-400" />
                {activeDisciplineMeta.label} Categories
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-400 border border-slate-700/80 flex-shrink-0">
                {displayedExercises.length} {displayedExercises.length === 1 ? 'Exercise' : 'Exercises'}
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {activeDisciplineMeta.categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                      : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Muscle-group based filters for Gym / Calisthenics / All */
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-emerald-400" />
              Target Muscle Groups for {activeDisciplineMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => handleSelectBodyPart('ALL')}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                selectedBodyPartId === 'ALL'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                  : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
              }`}
            >
              All Muscle Groups
            </button>
            {availableBodyParts.map((bp) => (
              <button
                key={bp.id}
                onClick={() => handleSelectBodyPart(bp.id)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                  selectedBodyPartId === bp.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-bold'
                    : 'bg-slate-900/70 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                }`}
              >
                {bp.name}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-Groups Hierarchical Filter Section (SRS WR-1.1, WR-1.2, Appendix A) */}
        {availableSubParts.length > 0 && (
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/90 space-y-3 shadow-inner">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  {selectedBodyPartName} Sub-Groups ({availableSubParts.length})
                </span>
              </div>

              {/* Status Tiers (WR-1.2b: CORE, VIEW, SUPPORT) */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                <span className="text-[10px] text-slate-400 font-medium mr-1 hidden sm:inline">Tier:</span>
                {(
                  [
                    { label: 'All Statuses', val: 'ALL' },
                    { label: 'Core Heads', val: 'CORE' },
                    { label: 'Detailed Views', val: 'VIEW' },
                    { label: 'Support & Rehab', val: 'SUPPORT' },
                  ] as Array<{ label: string; val: SubPartStatus | 'ALL' }>
                ).map((t) => (
                  <button
                    key={t.val}
                    onClick={() => setSelectedStatusFilter(t.val)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-semibold transition-all ${
                      selectedStatusFilter === t.val
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-sm'
                        : 'bg-slate-800/50 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-Part Chips */}
            <div className="flex flex-wrap gap-2 pt-1 max-h-48 overflow-y-auto pr-1">
              <button
                onClick={() => setSelectedSubPartId('ALL')}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  selectedSubPartId === 'ALL'
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 border border-slate-700/60'
                }`}
              >
                All Sub-Groups
              </button>
              {filteredSubParts.map((sp) => {
                const isSelected = selectedSubPartId === sp.id;
                const statusColor =
                  sp.status === 'CORE'
                    ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                    : sp.status === 'VIEW'
                    ? 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30'
                    : 'text-amber-300 bg-amber-500/15 border-amber-500/30';

                return (
                  <button
                    key={sp.id}
                    onClick={() => setSelectedSubPartId(sp.id)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                        : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 border border-slate-700/50'
                    }`}
                  >
                    <span>{sp.name}</span>
                    {sp.status && (
                      <span
                        className={`text-[9px] px-1 py-0.2 rounded border font-bold uppercase ${
                          isSelected ? 'bg-slate-900/30 text-slate-950 border-slate-900/40' : statusColor
                        }`}
                      >
                        {sp.status}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        </div>
      )}
    </div>

      {/* Exercise Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-400">Loading verified exercises...</p>
        </div>
      ) : displayedExercises.length === 0 ? (
        <div className="text-center py-12 bg-slate-900/40 rounded-3xl border border-slate-800 space-y-3">
          <p className="text-sm text-slate-400">No exercises found matching your active filters.</p>
          {(selectedStatusFilter !== 'ALL' || selectedSubPartId !== 'ALL' || selectedBodyPartId !== 'ALL') && (
            <button
              onClick={() => {
                setSelectedStatusFilter('ALL');
                setSelectedSubPartId('ALL');
                setSelectedBodyPartId('ALL');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-cyan-300 hover:bg-slate-700 text-xs font-semibold"
            >
              Reset Muscle & Tier Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedExercises.map((ex) => {
            const status = ex.primarySubPart?.status || 'CORE';
            const statusBadgeColor =
              status === 'CORE'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                : status === 'VIEW'
                ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20';

            return (
              <div
                key={ex.id}
                onClick={() => setSelectedExerciseId(ex.id)}
                className="group p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 hover:bg-slate-850 transition-all cursor-pointer shadow-lg hover:shadow-emerald-500/5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider border ${statusBadgeColor}`}>
                        {activeDisciplineMeta.hideSubGroups
                          ? (ex.yogaCategory || ex.category || ex.discipline)
                          : formatFriendlyMuscleName(ex.primarySubPart?.name)}
                      </span>
                      {!activeDisciplineMeta.hideSubGroups && ex.primarySubPart?.status && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                          {ex.primarySubPart.status}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 flex-shrink-0">
                      <Flame className="w-3 h-3 text-amber-400" /> {ex.met ? ex.met.toFixed(1) : '4.0'} MET
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {ex.name}
                  </h3>

                  {ex.aliases && ex.aliases.length > 0 && (
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                      aka {ex.aliases.join(', ')}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-medium">
                      {ex.level}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                      {ex.equipment.slice(0, 2).join(', ')}
                    </span>
                  </div>

                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    Guide <BookOpen className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Exercise Guide Modal */}
      {selectedExerciseId && (
        <ExerciseGuideModal
          exerciseId={selectedExerciseId}
          onClose={() => setSelectedExerciseId(null)}
        />
      )}
    </div>
  );
};

