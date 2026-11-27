import React, { useState, useEffect } from 'react';
import { Exercise, BodyPart } from '../../types/workout';
import { workoutService } from '../../services/workoutService';
import { formatFriendlyMuscleName } from '../../utils/workoutMath';
import {
  X,
  Search,
  Dumbbell,
  Plus,
  Flame,
  CheckCircle2,
  Sliders,
} from 'lucide-react';

interface AddExerciseModalProps {
  sessionId: string;
  sessionName: string;
  onClose: () => void;
  onAdded: (newItem?: any) => void;
}

export const AddExerciseModal: React.FC<AddExerciseModalProps> = ({
  sessionId,
  sessionName,
  onClose,
  onAdded,
}) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [bodyParts, setBodyParts] = useState<BodyPart[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBodyPartId, setSelectedBodyPartId] = useState<string>('ALL');
  const [selectedSubPartId, setSelectedSubPartId] = useState<string>('ALL');
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>('ALL');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);

  // Form parameters
  const [targetSets, setTargetSets] = useState<number>(3);
  const [targetReps, setTargetReps] = useState<string>('8-12');
  const [restSec, setRestSec] = useState<number>(90);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [bpRes, exRes] = await Promise.all([
          workoutService.getBodyParts(),
          workoutService.getExercises(),
        ]);
        setBodyParts(bpRes.bodyParts || []);
        setExercises(exRes.exercises || []);
        if (exRes.exercises && exRes.exercises.length > 0) {
          setSelectedExercise(exRes.exercises[0]);
        }
      } catch (err) {
        console.error('Failed to load exercise catalog:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSelectBodyPart = (bpId: string) => {
    setSelectedBodyPartId(bpId);
    setSelectedSubPartId('ALL');
  };

  const filteredExercises = exercises.filter((ex) => {
    const matchesSearch =
      searchQuery === '' ||
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.primarySubPart?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.pattern.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesBodyPart =
      selectedBodyPartId === 'ALL' ||
      ex.primarySubPart?.bodyPartId === selectedBodyPartId ||
      ex.primarySubPartId === selectedBodyPartId;

    const matchesSubPart =
      selectedSubPartId === 'ALL' ||
      ex.primarySubPartId === selectedSubPartId ||
      ex.primarySubPart?.id === selectedSubPartId ||
      ex.primarySubPart?.parentId === selectedSubPartId;

    const matchesDiscipline =
      selectedDiscipline === 'ALL' || ex.discipline === selectedDiscipline;

    return matchesSearch && matchesBodyPart && matchesSubPart && matchesDiscipline;
  });

  const handleAddExercise = async () => {
    if (!selectedExercise) return;
    setSubmitting(true);
    try {
      const res = await workoutService.addExerciseToSession({
        sessionId,
        exerciseId: selectedExercise.id,
        targetSets,
        targetReps,
        restSec,
      });
      const itemToAdd = res?.item || {
        id: `offline-${Date.now()}`,
        sessionId,
        exerciseId: selectedExercise.id,
        exercise: selectedExercise,
        position: 99,
        targetSets,
        targetReps,
        restSec,
        logs: [],
      };
      onAdded(itemToAdd);
      onClose();
    } catch (err) {
      console.error('Failed to add exercise to workout session:', err);
      const fallbackItem = {
        id: `offline-${Date.now()}`,
        sessionId,
        exerciseId: selectedExercise.id,
        exercise: selectedExercise,
        position: 99,
        targetSets,
        targetReps,
        restSec,
        logs: [],
      };
      onAdded(fallbackItem);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                CUSTOM WORKOUT BUILDER
              </span>
              <span className="text-xs text-slate-400">• Day: <strong className="text-white">{sessionName}</strong></span>
            </div>
            <h2 className="text-xl font-black text-white tracking-tight mt-1 flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-emerald-400" />
              Add Any Exercise to {sessionName}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-6 py-4">
          {/* Left / Center: Search & Exercise Catalog List (7 cols) */}
          <div className="md:col-span-7 flex flex-col h-full overflow-hidden space-y-3">
            {/* Search & Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search bench press, squat, lats, biceps, yoga..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Muscle & Discipline Filter Badges */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {['ALL', 'GYM', 'CALISTHENICS', 'YOGA', 'CARDIO'].map((disc) => (
                  <button
                    key={disc}
                    type="button"
                    onClick={() => setSelectedDiscipline(disc)}
                    className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase transition-all ${
                      selectedDiscipline === disc
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'bg-slate-800/80 text-slate-400 hover:text-white'
                    }`}
                  >
                    {disc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                <button
                  type="button"
                  onClick={() => handleSelectBodyPart('ALL')}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                    selectedBodyPartId === 'ALL'
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  All Muscles
                </button>
                {bodyParts.map((bp) => (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => handleSelectBodyPart(bp.id)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                      selectedBodyPartId === bp.id
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {bp.name}
                  </button>
                ))}
              </div>

              {/* Sub-Group Pills (if sub-groups exist for selected muscle group) */}
              {(() => {
                const subParts =
                  selectedBodyPartId === 'ALL'
                    ? bodyParts.flatMap((bp) => bp.subParts || [])
                    : bodyParts.find((bp) => bp.id === selectedBodyPartId || bp.name.toUpperCase() === selectedBodyPartId.toUpperCase())?.subParts || [];

                if (subParts.length === 0) return null;

                return (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin bg-slate-900/60 p-1.5 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSelectedSubPartId('ALL')}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold whitespace-nowrap transition-all ${
                        selectedSubPartId === 'ALL'
                          ? 'bg-cyan-500 text-slate-950 shadow-sm'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      All Sub-Groups
                    </button>
                    {subParts.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setSelectedSubPartId(sp.id)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold whitespace-nowrap transition-all ${
                          selectedSubPartId === sp.id
                            ? 'bg-cyan-500 text-slate-950 shadow-sm'
                            : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/60'
                        }`}
                      >
                        {sp.name}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Exercise List View */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading catalog...</div>
              ) : filteredExercises.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">No exercises found matching your filter.</div>
              ) : (
                filteredExercises.map((ex) => {
                  const isSelected = selectedExercise?.id === ex.id;
                  return (
                    <div
                      key={ex.id}
                      onClick={() => setSelectedExercise(ex)}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                          : 'bg-slate-800/50 border-slate-700/60 hover:bg-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          {ex.name}
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="text-emerald-400 font-semibold">{formatFriendlyMuscleName(ex.primarySubPart?.name)}</span>
                          <span>•</span>
                          <span>{ex.pattern}</span>
                          <span>•</span>
                          <span className="uppercase">{ex.level}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                        <Flame className="w-3 h-3 text-amber-400" />
                        {ex.met} MET
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Selected Exercise Configuration & Target Volume (5 cols) */}
          <div className="md:col-span-5 flex flex-col justify-between bg-slate-950/60 p-5 rounded-2xl border border-slate-800 space-y-4">
            {selectedExercise ? (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                    {selectedExercise.discipline} • {selectedExercise.mechanic || 'EXERCISE'}
                  </span>
                  <h3 className="text-base font-black text-white mt-0.5">{selectedExercise.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Primary Target: <strong className="text-emerald-400">{formatFriendlyMuscleName(selectedExercise.primarySubPart?.name)}</strong>
                  </p>
                </div>

                {/* Sets, Reps, Rest Config */}
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    Target Prescription
                  </div>

                  {/* Sets */}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Working Sets</span>
                      <strong className="text-white">{targetSets} sets</strong>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setTargetSets(s)}
                          className={`py-1.5 rounded-xl text-xs font-bold transition-all ${
                            targetSets === s
                              ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reps */}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Repetition Target / Range</span>
                      <strong className="text-white">{targetReps}</strong>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {['5', '6-8', '8-12', '12-15'].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTargetReps(r)}
                          className={`py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                            targetReps === r
                              ? 'bg-cyan-500 text-slate-950 font-black shadow-sm'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Or custom: e.g. 15-20 or AMRAP"
                      value={targetReps}
                      onChange={(e) => setTargetReps(e.target.value)}
                      className="w-full mt-1.5 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                    />
                  </div>

                  {/* Rest Period */}
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Rest Between Sets</span>
                      <strong className="text-white">{restSec}s</strong>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[45, 60, 90, 120].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setRestSec(sec)}
                          className={`py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                            restSec === sec
                              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-500">
                Select an exercise to configure sets & reps.
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleAddExercise}
                disabled={!selectedExercise || submitting}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {submitting ? 'Adding Exercise...' : `Add ${selectedExercise?.name || 'Exercise'} to Day`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
