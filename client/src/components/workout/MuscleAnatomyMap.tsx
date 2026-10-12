import React, { useState, useMemo } from 'react';
import { FRONT_MUSCLES, BACK_MUSCLES } from 'body-muscles';
import { MuscleRecoveryStatus } from '../../types/workout';
import { Activity, Layers, Sparkles, Dumbbell, Shield, Flame } from 'lucide-react';

interface MuscleAnatomyMapProps {
  primarySubPart?: string;
  secondaryMuscles?: string[];
  volumeHeatmap?: Record<string, number>; // SubPartName -> set count
  recoveryReadiness?: MuscleRecoveryStatus[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

interface MuscleMeta {
  displayName: string;
  group: 'Arms' | 'Chest' | 'Back' | 'Shoulders' | 'Core' | 'Legs' | 'Calves' | 'Neck' | 'Landmark';
  searchKeys: string[];
  kinesiology: string;
  isLandmark?: boolean;
}

// Comprehensive Medical/Kinesiological Muscle Dictionary
const MUSCLE_METADATA: Record<string, MuscleMeta> = {
  // ── ANTERIOR (FRONT) ──────────────────────────────────────────────────────────
  'head': {
    displayName: 'Cranium / Head Anatomy',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Cranial posture axis and ocular plane stabilization.',
  },
  'face': {
    displayName: 'Facial Anatomy',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Facial and mandibular alignment structure.',
  },
  'neck-left': {
    displayName: 'Left Sternocleidomastoid (Neck)',
    group: 'Neck',
    searchKeys: ['neck', 'scm', 'sternocleidomastoid'],
    kinesiology: 'Cervical spinal flexion, lateral rotation and neck stabilization under load.',
  },
  'neck-right': {
    displayName: 'Right Sternocleidomastoid (Neck)',
    group: 'Neck',
    searchKeys: ['neck', 'scm', 'sternocleidomastoid'],
    kinesiology: 'Cervical spinal flexion, lateral rotation and neck stabilization under load.',
  },
  'shoulder-front-left': {
    displayName: 'Left Anterior Deltoid',
    group: 'Shoulders',
    searchKeys: ['anterior deltoid', 'front delt', 'shoulder', 'deltoid'],
    kinesiology: 'Humeral flexion, internal rotation, and vertical pressing drive.',
  },
  'shoulder-front-right': {
    displayName: 'Right Anterior Deltoid',
    group: 'Shoulders',
    searchKeys: ['anterior deltoid', 'front delt', 'shoulder', 'deltoid'],
    kinesiology: 'Humeral flexion, internal rotation, and vertical pressing drive.',
  },
  'shoulder-side-left': {
    displayName: 'Left Lateral Deltoid',
    group: 'Shoulders',
    searchKeys: ['lateral deltoid', 'side delt', 'shoulder', 'deltoid'],
    kinesiology: 'Glenohumeral abduction in the coronal plane.',
  },
  'shoulder-side-right': {
    displayName: 'Right Lateral Deltoid',
    group: 'Shoulders',
    searchKeys: ['lateral deltoid', 'side delt', 'shoulder', 'deltoid'],
    kinesiology: 'Glenohumeral abduction in the coronal plane.',
  },
  'chest-upper-left': {
    displayName: 'Left Clavicular Pectoralis (Upper Chest)',
    group: 'Chest',
    searchKeys: ['upper chest', 'clavicular', 'chest', 'pectoral', 'pecs'],
    kinesiology: 'Incline horizontal adduction and humeral vertical flexion.',
  },
  'chest-upper-right': {
    displayName: 'Right Clavicular Pectoralis (Upper Chest)',
    group: 'Chest',
    searchKeys: ['upper chest', 'clavicular', 'chest', 'pectoral', 'pecs'],
    kinesiology: 'Incline horizontal adduction and humeral vertical flexion.',
  },
  'chest-lower-left': {
    displayName: 'Left Sternal Pectoralis (Mid/Lower Chest)',
    group: 'Chest',
    searchKeys: ['mid chest', 'lower chest', 'sternal', 'chest', 'pectoral', 'pecs'],
    kinesiology: 'Horizontal shoulder adduction and forceful internal humeral drive.',
  },
  'chest-lower-right': {
    displayName: 'Right Sternal Pectoralis (Mid/Lower Chest)',
    group: 'Chest',
    searchKeys: ['mid chest', 'lower chest', 'sternal', 'chest', 'pectoral', 'pecs'],
    kinesiology: 'Horizontal shoulder adduction and forceful internal humeral drive.',
  },
  'abs-upper-left': {
    displayName: 'Left Upper Rectus Abdominis',
    group: 'Core',
    searchKeys: ['upper abs', 'rectus abdominis', 'ab', 'abs', 'core'],
    kinesiology: 'Thoracic-pelvic trunk flexion and anterior core bracing.',
  },
  'abs-upper-right': {
    displayName: 'Right Upper Rectus Abdominis',
    group: 'Core',
    searchKeys: ['upper abs', 'rectus abdominis', 'ab', 'abs', 'core'],
    kinesiology: 'Thoracic-pelvic trunk flexion and anterior core bracing.',
  },
  'abs-lower-left': {
    displayName: 'Left Lower Rectus Abdominis',
    group: 'Core',
    searchKeys: ['lower abs', 'rectus abdominis', 'ab', 'abs', 'core'],
    kinesiology: 'Posterior pelvic tilt and intra-abdominal compression.',
  },
  'abs-lower-right': {
    displayName: 'Right Lower Rectus Abdominis',
    group: 'Core',
    searchKeys: ['lower abs', 'rectus abdominis', 'ab', 'abs', 'core'],
    kinesiology: 'Posterior pelvic tilt and intra-abdominal compression.',
  },
  'obliques-left': {
    displayName: 'Left External & Internal Obliques',
    group: 'Core',
    searchKeys: ['oblique', 'obliques', 'waist', 'core'],
    kinesiology: 'Rotational torque transfer and anti-lateral spinal flexion.',
  },
  'obliques-right': {
    displayName: 'Right External & Internal Obliques',
    group: 'Core',
    searchKeys: ['oblique', 'obliques', 'waist', 'core'],
    kinesiology: 'Rotational torque transfer and anti-lateral spinal flexion.',
  },
  'serratus-anterior-left': {
    displayName: 'Left Serratus Anterior (Rib Box)',
    group: 'Core',
    searchKeys: ['serratus', 'serratus anterior', 'rib'],
    kinesiology: 'Scapular protraction, upward rotation and ribcage kinetic anchoring.',
  },
  'serratus-anterior-right': {
    displayName: 'Right Serratus Anterior (Rib Box)',
    group: 'Core',
    searchKeys: ['serratus', 'serratus anterior', 'rib'],
    kinesiology: 'Scapular protraction, upward rotation and ribcage kinetic anchoring.',
  },
  'biceps-left': {
    displayName: 'Left Biceps Brachii (Short & Long Heads)',
    group: 'Arms',
    searchKeys: ['bicep', 'biceps', 'biceps brachii', 'arm'],
    kinesiology: 'Elbow flexion and radioulnar forearm supination across the humeroradial joint.',
  },
  'biceps-right': {
    displayName: 'Right Biceps Brachii (Short & Long Heads)',
    group: 'Arms',
    searchKeys: ['bicep', 'biceps', 'biceps brachii', 'arm'],
    kinesiology: 'Elbow flexion and radioulnar forearm supination across the humeroradial joint.',
  },
  'forearm-left': {
    displayName: 'Left Forearm Flexors & Brachioradialis',
    group: 'Arms',
    searchKeys: ['forearm', 'wrist flexor', 'brachioradialis'],
    kinesiology: 'Wrist flexion, radial deviation, and static grip torque.',
  },
  'forearm-right': {
    displayName: 'Right Forearm Flexors & Brachioradialis',
    group: 'Arms',
    searchKeys: ['forearm', 'wrist flexor', 'brachioradialis'],
    kinesiology: 'Wrist flexion, radial deviation, and static grip torque.',
  },
  'hip-flexor-left': {
    displayName: 'Left Iliopsoas & Hip Flexors',
    group: 'Legs',
    searchKeys: ['hip flexor', 'psoas', 'iliopsoas', 'hip'],
    kinesiology: 'Femoral anterior elevation and lumbo-pelvic stabilization.',
  },
  'hip-flexor-right': {
    displayName: 'Right Iliopsoas & Hip Flexors',
    group: 'Legs',
    searchKeys: ['hip flexor', 'psoas', 'iliopsoas', 'hip'],
    kinesiology: 'Femoral anterior elevation and lumbo-pelvic stabilization.',
  },
  'adductors-left': {
    displayName: 'Left Adductor Complex (Inner Thigh)',
    group: 'Legs',
    searchKeys: ['adductor', 'adductors', 'groin', 'inner thigh'],
    kinesiology: 'Femoral adduction, pelvic stabilization and knee tracking alignment.',
  },
  'adductors-right': {
    displayName: 'Right Adductor Complex (Inner Thigh)',
    group: 'Legs',
    searchKeys: ['adductor', 'adductors', 'groin', 'inner thigh'],
    kinesiology: 'Femoral adduction, pelvic stabilization and knee tracking alignment.',
  },
  'quads-left': {
    displayName: 'Left Quadriceps (Rectus Femoris & Vasti)',
    group: 'Legs',
    searchKeys: ['quad', 'quads', 'quadriceps', 'rectus femoris', 'thigh', 'leg'],
    kinesiology: 'Tibiofemoral extension and hip hinge deceleration.',
  },
  'quads-right': {
    displayName: 'Right Quadriceps (Rectus Femoris & Vasti)',
    group: 'Legs',
    searchKeys: ['quad', 'quads', 'quadriceps', 'rectus femoris', 'thigh', 'leg'],
    kinesiology: 'Tibiofemoral extension and hip hinge deceleration.',
  },
  'tibialis-anterior-left': {
    displayName: 'Left Tibialis Anterior (Shin)',
    group: 'Calves',
    searchKeys: ['tibialis', 'shin', 'dorsiflexor'],
    kinesiology: 'Ankle dorsiflexion and foot arch shock absorption.',
  },
  'tibialis-anterior-right': {
    displayName: 'Right Tibialis Anterior (Shin)',
    group: 'Calves',
    searchKeys: ['tibialis', 'shin', 'dorsiflexor'],
    kinesiology: 'Ankle dorsiflexion and foot arch shock absorption.',
  },
  'knee-left': {
    displayName: 'Left Patella & Knee Joint',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Tibiofemoral articulation hinge landmark.',
  },
  'knee-right': {
    displayName: 'Right Patella & Knee Joint',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Tibiofemoral articulation hinge landmark.',
  },
  'elbow-left': {
    displayName: 'Left Elbow Joint',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Ulnohumeral articulation landmark.',
  },
  'elbow-right': {
    displayName: 'Right Elbow Joint',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Ulnohumeral articulation landmark.',
  },
  'hand-left': {
    displayName: 'Left Hand & Palmar Fascia',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Palmar gripping landmark.',
  },
  'hand-right': {
    displayName: 'Right Hand & Palmar Fascia',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Palmar gripping landmark.',
  },
  'foot-left': {
    displayName: 'Left Foot & Plantar Arch',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Plantar grounding arch landmark.',
  },
  'foot-right': {
    displayName: 'Right Foot & Plantar Arch',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Plantar grounding arch landmark.',
  },

  // ── POSTERIOR (BACK) ─────────────────────────────────────────────────────────
  'head-back': {
    displayName: 'Occipital Cranium',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior cranial structural landmark.',
  },
  'nape': {
    displayName: 'Cervical Nape',
    group: 'Neck',
    searchKeys: ['neck', 'cervical'],
    kinesiology: 'Cervical spinal extension and head elevation.',
  },
  'traps-upper-left': {
    displayName: 'Left Upper Trapezius',
    group: 'Back',
    searchKeys: ['upper trap', 'trap', 'trapezius', 'neck'],
    kinesiology: 'Scapular elevation and upward clavicular rotation.',
  },
  'traps-upper-right': {
    displayName: 'Right Upper Trapezius',
    group: 'Back',
    searchKeys: ['upper trap', 'trap', 'trapezius', 'neck'],
    kinesiology: 'Scapular elevation and upward clavicular rotation.',
  },
  'traps-mid-left': {
    displayName: 'Left Mid Trapezius & Rhomboids',
    group: 'Back',
    searchKeys: ['mid trap', 'lower trap', 'trap', 'trapezius', 'rhomboid', 'upper back', 'back'],
    kinesiology: 'Scapular retraction, depression and thoracic stability.',
  },
  'traps-mid-right': {
    displayName: 'Right Mid Trapezius & Rhomboids',
    group: 'Back',
    searchKeys: ['mid trap', 'lower trap', 'trap', 'trapezius', 'rhomboid', 'upper back', 'back'],
    kinesiology: 'Scapular retraction, depression and thoracic stability.',
  },
  'traps-lower-left': {
    displayName: 'Left Lower Trapezius',
    group: 'Back',
    searchKeys: ['lower trap', 'trap', 'trapezius', 'upper back', 'back'],
    kinesiology: 'Scapular depression and upward thoracic glide.',
  },
  'traps-lower-right': {
    displayName: 'Right Lower Trapezius',
    group: 'Back',
    searchKeys: ['lower trap', 'trap', 'trapezius', 'upper back', 'back'],
    kinesiology: 'Scapular depression and upward thoracic glide.',
  },
  'deltoid-rear-left': {
    displayName: 'Left Posterior Deltoid (Rear Shoulder)',
    group: 'Shoulders',
    searchKeys: ['posterior deltoid', 'rear delt', 'shoulder', 'deltoid'],
    kinesiology: 'Horizontal abduction and external humeral rotation.',
  },
  'deltoid-rear-right': {
    displayName: 'Right Posterior Deltoid (Rear Shoulder)',
    group: 'Shoulders',
    searchKeys: ['posterior deltoid', 'rear delt', 'shoulder', 'deltoid'],
    kinesiology: 'Horizontal abduction and external humeral rotation.',
  },
  'lats-upper-left': {
    displayName: 'Left Latissimus Dorsi (Upper)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Humeral extension, vertical adduction, and internal rotation.',
  },
  'lats-upper-right': {
    displayName: 'Right Latissimus Dorsi (Upper)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Humeral extension, vertical adduction, and internal rotation.',
  },
  'lats-mid-left': {
    displayName: 'Left Latissimus Dorsi (Mid)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Humeral extension and scapular depression under heavy traction.',
  },
  'lats-mid-right': {
    displayName: 'Right Latissimus Dorsi (Mid)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Humeral extension and scapular depression under heavy traction.',
  },
  'lats-lower-left': {
    displayName: 'Left Latissimus Dorsi (Lower Insertion)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Thoracolumbar fascia anchoring and downward humeral force transmission.',
  },
  'lats-lower-right': {
    displayName: 'Right Latissimus Dorsi (Lower Insertion)',
    group: 'Back',
    searchKeys: ['lat', 'lats', 'latissimus', 'latissimus dorsi', 'back'],
    kinesiology: 'Thoracolumbar fascia anchoring and downward humeral force transmission.',
  },
  'spine': {
    displayName: 'Vertebral Spinal Column',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Central axial skeletal column and mechanical load distributor.',
  },
  'lower-back-erectors-left': {
    displayName: 'Left Spinal Erector Complex',
    group: 'Back',
    searchKeys: ['erector', 'lower back', 'spinal', 'erectors'],
    kinesiology: 'Vertebral extension and anti-flexion shear bracing.',
  },
  'lower-back-erectors-right': {
    displayName: 'Right Spinal Erector Complex',
    group: 'Back',
    searchKeys: ['erector', 'lower back', 'spinal', 'erectors'],
    kinesiology: 'Vertebral extension and anti-flexion shear bracing.',
  },
  'lower-back-ql-left': {
    displayName: 'Left Quadratus Lumborum',
    group: 'Back',
    searchKeys: ['ql', 'quadratus lumborum', 'lower back'],
    kinesiology: 'Pelvic elevation and lumbar spinal stabilization.',
  },
  'lower-back-ql-right': {
    displayName: 'Right Quadratus Lumborum',
    group: 'Back',
    searchKeys: ['ql', 'quadratus lumborum', 'lower back'],
    kinesiology: 'Pelvic elevation and lumbar spinal stabilization.',
  },
  'triceps-long-left': {
    displayName: 'Left Triceps Brachii (Long Head)',
    group: 'Arms',
    searchKeys: ['tricep', 'triceps', 'triceps brachii', 'arm'],
    kinesiology: 'Elbow extension and humeral shoulder adduction across ulnohumeral joint.',
  },
  'triceps-long-right': {
    displayName: 'Right Triceps Brachii (Long Head)',
    group: 'Arms',
    searchKeys: ['tricep', 'triceps', 'triceps brachii', 'arm'],
    kinesiology: 'Elbow extension and humeral shoulder adduction across ulnohumeral joint.',
  },
  'triceps-lateral-left': {
    displayName: 'Left Triceps Brachii (Lateral Horseshoe Head)',
    group: 'Arms',
    searchKeys: ['tricep', 'triceps', 'triceps brachii', 'arm'],
    kinesiology: 'Forearm extension torque across the ulnohumeral joint.',
  },
  'triceps-lateral-right': {
    displayName: 'Right Triceps Brachii (Lateral Horseshoe Head)',
    group: 'Arms',
    searchKeys: ['tricep', 'triceps', 'triceps brachii', 'arm'],
    kinesiology: 'Forearm extension torque across the ulnohumeral joint.',
  },
  'forearm-flexors-left': {
    displayName: 'Left Forearm Flexors',
    group: 'Arms',
    searchKeys: ['forearm', 'wrist flexor'],
    kinesiology: 'Wrist flexion and finger flexion grip power.',
  },
  'forearm-flexors-right': {
    displayName: 'Right Forearm Flexors',
    group: 'Arms',
    searchKeys: ['forearm', 'wrist flexor'],
    kinesiology: 'Wrist flexion and finger flexion grip power.',
  },
  'forearm-extensors-left': {
    displayName: 'Left Forearm Extensors',
    group: 'Arms',
    searchKeys: ['forearm', 'extensor', 'wrist'],
    kinesiology: 'Wrist extension, stabilization and radial deviation.',
  },
  'forearm-extensors-right': {
    displayName: 'Right Forearm Extensors',
    group: 'Arms',
    searchKeys: ['forearm', 'extensor', 'wrist'],
    kinesiology: 'Wrist extension, stabilization and radial deviation.',
  },
  'gluteus-maximus-left': {
    displayName: 'Left Gluteus Maximus',
    group: 'Legs',
    searchKeys: ['glute', 'glutes', 'gluteus maximus', 'butt'],
    kinesiology: 'Powerful hip extension, external rotation, and pelvis drive.',
  },
  'gluteus-maximus-right': {
    displayName: 'Right Gluteus Maximus',
    group: 'Legs',
    searchKeys: ['glute', 'glutes', 'gluteus maximus', 'butt'],
    kinesiology: 'Powerful hip extension, external rotation, and pelvis drive.',
  },
  'gluteus-medius-left': {
    displayName: 'Left Gluteus Medius & Minimus',
    group: 'Legs',
    searchKeys: ['glute', 'glutes', 'gluteus medius', 'abductor'],
    kinesiology: 'Femoral abduction and frontal plane pelvic leveling.',
  },
  'gluteus-medius-right': {
    displayName: 'Right Gluteus Medius & Minimus',
    group: 'Legs',
    searchKeys: ['glute', 'glutes', 'gluteus medius', 'abductor'],
    kinesiology: 'Femoral abduction and frontal plane pelvic leveling.',
  },
  'hamstrings-medial-left': {
    displayName: 'Left Medial Hamstrings (Semis)',
    group: 'Legs',
    searchKeys: ['hamstring', 'hamstrings', 'semitendinosus', 'leg'],
    kinesiology: 'Knee flexion, internal tibial rotation, and hip extension.',
  },
  'hamstrings-medial-right': {
    displayName: 'Right Medial Hamstrings (Semis)',
    group: 'Legs',
    searchKeys: ['hamstring', 'hamstrings', 'semitendinosus', 'leg'],
    kinesiology: 'Knee flexion, internal tibial rotation, and hip extension.',
  },
  'hamstrings-lateral-left': {
    displayName: 'Left Lateral Hamstrings (Biceps Femoris)',
    group: 'Legs',
    searchKeys: ['hamstring', 'hamstrings', 'biceps femoris', 'leg'],
    kinesiology: 'Knee flexion, external tibial rotation, and hip hinge drive.',
  },
  'hamstrings-lateral-right': {
    displayName: 'Right Lateral Hamstrings (Biceps Femoris)',
    group: 'Legs',
    searchKeys: ['hamstring', 'hamstrings', 'biceps femoris', 'leg'],
    kinesiology: 'Knee flexion, external tibial rotation, and hip hinge drive.',
  },
  'calves-gastroc-medial-left': {
    displayName: 'Left Gastrocnemius (Medial Head)',
    group: 'Calves',
    searchKeys: ['calf', 'calves', 'gastrocnemius', 'gastroc', 'lower leg'],
    kinesiology: 'Ankle plantarflexion and secondary knee flexion assistance.',
  },
  'calves-gastroc-medial-right': {
    displayName: 'Right Gastrocnemius (Medial Head)',
    group: 'Calves',
    searchKeys: ['calf', 'calves', 'gastrocnemius', 'gastroc', 'lower leg'],
    kinesiology: 'Ankle plantarflexion and secondary knee flexion assistance.',
  },
  'calves-gastroc-lateral-left': {
    displayName: 'Left Gastrocnemius (Lateral Head)',
    group: 'Calves',
    searchKeys: ['calf', 'calves', 'gastrocnemius', 'gastroc', 'lower leg'],
    kinesiology: 'Ankle plantarflexion and talocrural stabilization under load.',
  },
  'calves-gastroc-lateral-right': {
    displayName: 'Right Gastrocnemius (Lateral Head)',
    group: 'Calves',
    searchKeys: ['calf', 'calves', 'gastrocnemius', 'gastroc', 'lower leg'],
    kinesiology: 'Ankle plantarflexion and talocrural stabilization under load.',
  },
  'calves-soleus-left': {
    displayName: 'Left Soleus (Deep Postural Calf)',
    group: 'Calves',
    searchKeys: ['soleus', 'calf', 'calves', 'achilles'],
    kinesiology: 'Plantarflexion independent of knee flexion angle.',
  },
  'calves-soleus-right': {
    displayName: 'Right Soleus (Deep Postural Calf)',
    group: 'Calves',
    searchKeys: ['soleus', 'calf', 'calves', 'achilles'],
    kinesiology: 'Plantarflexion independent of knee flexion angle.',
  },
  'knee-back-left': {
    displayName: 'Left Popliteal Fossa',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior knee flexion hinge landmark.',
  },
  'knee-back-right': {
    displayName: 'Right Popliteal Fossa',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior knee flexion hinge landmark.',
  },
  'hand-back-left': {
    displayName: 'Left Hand Dorsum',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior hand landmark.',
  },
  'hand-back-right': {
    displayName: 'Right Hand Dorsum',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior hand landmark.',
  },
  'foot-back-left': {
    displayName: 'Left Calcaneal Heel',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior heel strike grounding landmark.',
  },
  'foot-back-right': {
    displayName: 'Right Calcaneal Heel',
    group: 'Landmark',
    isLandmark: true,
    searchKeys: [],
    kinesiology: 'Posterior heel strike grounding landmark.',
  },
};

type RegionFilter = 'ALL' | 'ARMS' | 'CHEST_BACK' | 'CORE' | 'LEGS';

export const MuscleAnatomyMap: React.FC<MuscleAnatomyMapProps> = ({
  primarySubPart = '',
  secondaryMuscles = [],
  volumeHeatmap,
  recoveryReadiness,
  size = 'md',
  className = '',
}) => {
  const [activeHoverId, setActiveHoverId] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<RegionFilter>('ALL');

  const [mapMode, setMapMode] = useState<'volume' | 'recovery'>(
    recoveryReadiness && recoveryReadiness.length > 0 ? 'recovery' : 'volume'
  );

  const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Helper to match a muscle meta against query strings
  const matchesTerms = (searchKeys: string[], queryList: string[]) => {
    if (!queryList || queryList.length === 0 || searchKeys.length === 0) return false;
    return queryList.some((query) => {
      const qNorm = normalize(query);
      return searchKeys.some((k) => {
        const kNorm = normalize(k);
        return qNorm.includes(kNorm) || kNorm.includes(qNorm);
      });
    });
  };

  // Find matching recovery readiness status
  const getRecoveryForMuscle = (meta: MuscleMeta): MuscleRecoveryStatus | undefined => {
    if (!recoveryReadiness || meta.isLandmark) return undefined;
    return recoveryReadiness.find((r) => {
      const rNorm = normalize(r.muscleName);
      return meta.searchKeys.some((k) => {
        const kNorm = normalize(k);
        return rNorm.includes(kNorm) || kNorm.includes(rNorm);
      });
    });
  };

  // Find total sets in volume heatmap for this muscle
  const getVolumeForMuscle = (meta: MuscleMeta): number => {
    if (!volumeHeatmap || meta.isLandmark) return 0;
    return Object.entries(volumeHeatmap).reduce((sum, [key, count]) => {
      const kNorm = normalize(key);
      const isMatch = meta.searchKeys.some((k) => {
        const keyTarget = normalize(k);
        return kNorm.includes(keyTarget) || keyTarget.includes(kNorm);
      });
      return isMatch ? sum + count : sum;
    }, 0);
  };

  // Check if primary agonist or synergist
  const isAgonist = (meta: MuscleMeta) => {
    if (!primarySubPart || meta.isLandmark) return false;
    return matchesTerms(meta.searchKeys, [primarySubPart]);
  };

  const isSynergist = (meta: MuscleMeta) => {
    if (!secondaryMuscles || secondaryMuscles.length === 0 || meta.isLandmark) return false;
    return matchesTerms(meta.searchKeys, secondaryMuscles);
  };

  // Check if muscle belongs to active region filter
  const isInActiveRegion = (meta: MuscleMeta) => {
    if (selectedRegion === 'ALL') return true;
    if (selectedRegion === 'ARMS') return meta.group === 'Arms';
    if (selectedRegion === 'CHEST_BACK') return meta.group === 'Chest' || meta.group === 'Back' || meta.group === 'Shoulders';
    if (selectedRegion === 'CORE') return meta.group === 'Core';
    if (selectedRegion === 'LEGS') return meta.group === 'Legs' || meta.group === 'Calves';
    return true;
  };

  // Color generator
  const getMuscleAppearance = (muscleId: string, isHovered: boolean) => {
    const meta = MUSCLE_METADATA[muscleId] || {
      displayName: muscleId,
      group: 'Arms',
      searchKeys: [muscleId],
      kinesiology: 'Anatomical musculature coordinate',
    };

    const inRegion = isInActiveRegion(meta);

    // Landmark styling (Head, hands, feet, bones)
    if (meta.isLandmark) {
      return {
        fill: '#1e293b',
        opacity: inRegion ? (isHovered ? 0.85 : 0.65) : 0.25,
      };
    }

    const opacity = inRegion ? (isHovered ? 1 : 0.92) : (isHovered ? 0.6 : 0.25);

    // 1. Recovery Mode
    if (mapMode === 'recovery' && recoveryReadiness && recoveryReadiness.length > 0) {
      const rec = getRecoveryForMuscle(meta);
      if (!rec || rec.status === 'READY') {
        return {
          fill: 'url(#grad-ready)',
          opacity,
        };
      }
      if (rec.status === 'RECOVERING') {
        return {
          fill: 'url(#grad-recovering)',
          opacity,
        };
      }
      // FATIGUED
      return {
        fill: 'url(#grad-fatigued)',
        opacity,
      };
    }

    // 2. Volume Heatmap Mode
    if (volumeHeatmap) {
      const sets = getVolumeForMuscle(meta);
      if (sets === 0) {
        return {
          fill: '#1e293b',
          opacity: inRegion ? 0.7 : 0.2,
        };
      }
      if (sets < 8) {
        return {
          fill: '#475569',
          opacity: inRegion ? 0.9 : 0.25,
        };
      }
      if (sets <= 18) {
        return {
          fill: 'url(#grad-ready)',
          opacity,
        };
      }
      // High volume (>18 sets)
      return {
        fill: 'url(#grad-recovering)',
        opacity,
      };
    }

    // 3. Single Exercise Agonist / Synergist Mode
    if (isAgonist(meta)) {
      return {
        fill: 'url(#grad-ready)',
        opacity,
      };
    }
    if (isSynergist(meta)) {
      return {
        fill: 'url(#grad-synergist)',
        opacity,
      };
    }

    return {
      fill: 'url(#grad-neutral)',
      opacity: inRegion ? 0.7 : 0.2,
    };
  };

  // Active Hovered Muscle Data
  const hoveredInfo = useMemo(() => {
    if (!activeHoverId) return null;
    const meta = MUSCLE_METADATA[activeHoverId];
    if (!meta) return null;

    let statusTag: string | null = null;
    let badgeColor = 'bg-slate-800 text-slate-300';
    let extraDetail: string | null = null;

    if (mapMode === 'recovery' && recoveryReadiness && !meta.isLandmark) {
      const rec = getRecoveryForMuscle(meta);
      if (rec) {
        statusTag = `${rec.recoveryPercentage}% Readiness (${rec.status})`;
        badgeColor =
          rec.status === 'READY'
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            : rec.status === 'RECOVERING'
            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30';
        extraDetail =
          rec.estimatedHoursRemaining > 0
            ? `Estimated ~${rec.estimatedHoursRemaining}h remaining to full readiness.`
            : 'Fully recovered and primed for progressive overload.';
      } else {
        statusTag = '100% Ready (Fully Recovered)';
        badgeColor = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
        extraDetail = 'No recent fatigue recorded; optimal recruitment capacity.';
      }
    } else if (volumeHeatmap && !meta.isLandmark) {
      const sets = getVolumeForMuscle(meta);
      statusTag = `${sets} sets logged this week`;
      badgeColor =
        sets === 0
          ? 'bg-slate-800 text-slate-400 border border-slate-700'
          : sets < 8
          ? 'bg-slate-700 text-slate-300 border border-slate-600'
          : sets <= 18
          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30';
      extraDetail =
        sets === 0
          ? 'No sets performed yet this weekly microcycle.'
          : sets < 8
          ? 'Maintenance threshold (<8 sets; consider increasing for hypertrophy).'
          : sets <= 18
          ? 'Optimal ACSM hypertrophy volume zone (8-18 sets).'
          : 'High volume fatigue zone (>18 sets; monitor systemic recovery).';
    } else if (isAgonist(meta)) {
      statusTag = 'Primary Agonist';
      badgeColor = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      extraDetail = 'Principal muscle engine driving prime kinetic force.';
    } else if (isSynergist(meta)) {
      statusTag = 'Synergist / Stabilizer';
      badgeColor = 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30';
      extraDetail = 'Assists movement path and provides joint torque stability.';
    }

    return {
      ...meta,
      statusTag,
      badgeColor,
      extraDetail,
    };
  }, [activeHoverId, mapMode, recoveryReadiness, volumeHeatmap, primarySubPart, secondaryMuscles]);

  const figureHeight = size === 'sm' ? 290 : size === 'lg' ? 440 : 360;

  return (
    <div
      className={`flex flex-col items-center bg-slate-950/90 p-5 rounded-3xl border border-slate-800/90 shadow-2xl backdrop-blur-xl w-full max-w-3xl mx-auto ${className}`}
    >
      {/* ── Mode Switcher Pills ───────────────────────────────────── */}
      {volumeHeatmap && recoveryReadiness && recoveryReadiness.length > 0 && (
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800 mb-3 shadow-inner">
          <button
            onClick={() => setMapMode('recovery')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              mapMode === 'recovery'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Readiness Decay
          </button>
          <button
            onClick={() => setMapMode('volume')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              mapMode === 'volume'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Volume Heatmap
          </button>
        </div>
      )}

      {/* ── Quick Anatomical Filter Tabs ───────────────────────────── */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 border border-slate-800/80 mb-3 text-[11px] font-semibold flex-wrap justify-center">
        <button
          onClick={() => setSelectedRegion('ALL')}
          className={`px-2.5 py-1 rounded-lg transition-all ${
            selectedRegion === 'ALL'
              ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          All Anatomy
        </button>
        <button
          onClick={() => setSelectedRegion('ARMS')}
          className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
            selectedRegion === 'ARMS'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm font-bold'
              : 'text-slate-400 hover:text-emerald-400'
          }`}
        >
          <Dumbbell className="w-3 h-3 text-emerald-400" />
          Biceps & Triceps (Arms)
        </button>
        <button
          onClick={() => setSelectedRegion('CHEST_BACK')}
          className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
            selectedRegion === 'CHEST_BACK'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm font-bold'
              : 'text-slate-400 hover:text-cyan-400'
          }`}
        >
          <Shield className="w-3 h-3 text-cyan-400" />
          Chest & Back
        </button>
        <button
          onClick={() => setSelectedRegion('CORE')}
          className={`px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
            selectedRegion === 'CORE'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-bold'
              : 'text-slate-400 hover:text-amber-400'
          }`}
        >
          <Flame className="w-3 h-3 text-amber-400" />
          Core & Abs
        </button>
        <button
          onClick={() => setSelectedRegion('LEGS')}
          className={`px-2.5 py-1 rounded-lg transition-all ${
            selectedRegion === 'LEGS'
              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-sm font-bold'
              : 'text-slate-400 hover:text-teal-400'
          }`}
        >
          Legs & Calves
        </button>
      </div>

      {/* ── Dynamic Legend ────────────────────────────────────────── */}
      <div className="flex items-center gap-4 text-xs mb-3 font-semibold flex-wrap justify-center">
        {mapMode === 'recovery' && recoveryReadiness && recoveryReadiness.length > 0 ? (
          <>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />{' '}
              Ready (≥85%)
            </div>
            <div className="flex items-center gap-1.5 text-amber-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />{' '}
              Recovering (50–84%)
            </div>
            <div className="flex items-center gap-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />{' '}
              Fatigued (&lt;50%)
            </div>
          </>
        ) : volumeHeatmap ? (
          <>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-600" /> &lt;8 sets
            </div>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />{' '}
              8–18 (Optimal ACSM)
            </div>
            <div className="flex items-center gap-1.5 text-amber-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> &gt;18 sets (High)
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/80 animate-pulse" />{' '}
              Agonist (Primary)
            </div>
            <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-md shadow-cyan-400/80" />{' '}
              Synergist / Stabilizer
            </div>
          </>
        )}
      </div>

      {/* ── Realistic Anatomical Figures Grid (Anterior & Posterior) ── */}
      <div className="grid grid-cols-2 gap-3 sm:gap-10 bg-slate-900/60 p-4 sm:p-6 rounded-2xl border border-slate-800/80 w-full justify-items-center relative">
        {/* ── ANTERIOR (FRONT) BODY VIEW ─────────────────────────── */}
        <div className="flex flex-col items-center w-full relative">
          <span className="text-[11px] tracking-wider text-slate-400 uppercase font-bold mb-3 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Anterior (Front)
          </span>

          {/* Interactive Biceps Callout Pin */}
          <div
            className="absolute top-[32%] right-[-10px] sm:right-2 z-10 cursor-pointer group flex items-center gap-1"
            onMouseEnter={() => setActiveHoverId('biceps-left')}
            onMouseLeave={() => setActiveHoverId(null)}
          >
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 backdrop-blur-md shadow-lg group-hover:bg-emerald-500 group-hover:text-slate-950 transition-all">
              Biceps Brachii
            </span>
            <span className="w-2 h-0.5 bg-emerald-400 hidden sm:inline-block" />
          </div>

          {/* Interactive Pectorals Callout Pin */}
          <div
            className="absolute top-[23%] left-[-10px] sm:left-2 z-10 cursor-pointer group flex items-center gap-1"
            onMouseEnter={() => setActiveHoverId('chest-lower-right')}
            onMouseLeave={() => setActiveHoverId(null)}
          >
            <span className="w-2 h-0.5 bg-cyan-400 hidden sm:inline-block" />
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 backdrop-blur-md shadow-lg group-hover:bg-cyan-500 group-hover:text-slate-950 transition-all">
              Pectorals
            </span>
          </div>

          <div
            className="relative flex items-center justify-center"
            style={{ height: `${figureHeight}px`, width: `${(figureHeight * 35) / 93}px` }}
          >
            <svg
              viewBox="0 0 35 93"
              className="w-full h-full filter drop-shadow-2xl overflow-visible select-none"
            >
              <defs>
                {/* 3D Volumetric Muscle Bellies */}
                <linearGradient id="grad-ready" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="50%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>

                <linearGradient id="grad-recovering" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>

                <linearGradient id="grad-fatigued" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f87171" />
                  <stop offset="50%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#991b1b" />
                </linearGradient>

                <linearGradient id="grad-synergist" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#0e7490" />
                </linearGradient>

                <linearGradient id="grad-neutral" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="50%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>

                <filter id="glow-neon" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="0.7" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Underlying Human Silhouette Guide */}
              <g opacity="0.3" fill="#090d16" stroke="#020617" strokeWidth="0.8">
                {FRONT_MUSCLES.map((m) => (
                  <path key={`bg-${m.id}`} d={m.path} />
                ))}
              </g>

              {/* Anatomical Front Muscle Paths with Midnight Blue Grooves */}
              <g>
                {FRONT_MUSCLES.map((m) => {
                  const isHovered = activeHoverId === m.id;
                  const style = getMuscleAppearance(m.id, isHovered);

                  return (
                    <path
                      key={m.id}
                      d={m.path}
                      fill={style.fill}
                      stroke={isHovered ? '#ffffff' : '#020617'}
                      strokeWidth={isHovered ? '0.85' : '0.45'}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={style.opacity}
                      filter={isHovered ? 'url(#glow-neon)' : undefined}
                      className="cursor-pointer transition-all duration-200 hover:brightness-125"
                      onMouseEnter={() => setActiveHoverId(m.id)}
                      onMouseLeave={() => setActiveHoverId(null)}
                    />
                  );
                })}
              </g>

              {/* Anatomical Muscle Striations & Bicep Peak Contours */}
              <g pointerEvents="none" opacity="0.7" stroke="#020617" strokeWidth="0.3" fill="none" strokeLinecap="round">
                {/* Biceps Peak & Separation Lines */}
                {/* Right Biceps (viewer's left) */}
                <path d="M 6.8,24.5 Q 8.8,27 8.2,30.2" stroke="#020617" strokeWidth="0.35" />
                <path d="M 5.5,31.8 Q 7.5,32.4 9.2,31.8" />
                {/* Left Biceps (viewer's right) */}
                <path d="M 28.2,24.5 Q 26.2,27 26.8,30.2" stroke="#020617" strokeWidth="0.35" />
                <path d="M 25.8,31.8 Q 27.5,32.4 29.5,31.8" />

                {/* Sternal Linea Alba (Torso midline) */}
                <path d="M 17.5,17 L 17.5,38" strokeWidth="0.4" />
                {/* Tendinous Inscriptions (Abs horizontal divisions) */}
                <path d="M 14.5,27.5 Q 17.5,28 20.5,27.5" />
                <path d="M 14.8,32 Q 17.5,32.5 20.2,32" />

                {/* Quadriceps Vastus Medialis (Teardrop) & Patella */}
                <path d="M 13.5,54.5 Q 15,57.5 14,60.5" />
                <path d="M 21.5,54.5 Q 20,57.5 21,60.5" />
                <ellipse cx="13.8" cy="62.5" rx="1.2" ry="1.4" />
                <ellipse cx="21.2" cy="62.5" rx="1.2" ry="1.4" />
              </g>
            </svg>
          </div>
        </div>

        {/* ── POSTERIOR (BACK) BODY VIEW ─────────────────────────── */}
        <div className="flex flex-col items-center w-full relative">
          <span className="text-[11px] tracking-wider text-slate-400 uppercase font-bold mb-3 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            Posterior (Back)
          </span>

          {/* Interactive Triceps Callout Pin */}
          <div
            className="absolute top-[32%] left-[-10px] sm:left-2 z-10 cursor-pointer group flex items-center gap-1"
            onMouseEnter={() => setActiveHoverId('triceps-long-left')}
            onMouseLeave={() => setActiveHoverId(null)}
          >
            <span className="w-2 h-0.5 bg-amber-400 hidden sm:inline-block" />
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 backdrop-blur-md shadow-lg group-hover:bg-amber-500 group-hover:text-slate-950 transition-all">
              Triceps Brachii
            </span>
          </div>

          {/* Interactive Lats Callout Pin */}
          <div
            className="absolute top-[38%] right-[-10px] sm:right-2 z-10 cursor-pointer group flex items-center gap-1"
            onMouseEnter={() => setActiveHoverId('lats-mid-right')}
            onMouseLeave={() => setActiveHoverId(null)}
          >
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 backdrop-blur-md shadow-lg group-hover:bg-emerald-500 group-hover:text-slate-950 transition-all">
              Latissimus Dorsi
            </span>
            <span className="w-2 h-0.5 bg-emerald-400 hidden sm:inline-block" />
          </div>

          <div
            className="relative flex items-center justify-center"
            style={{ height: `${figureHeight}px`, width: `${(figureHeight * 35) / 93}px` }}
          >
            <svg
              viewBox="37 0 35 93"
              className="w-full h-full filter drop-shadow-2xl overflow-visible select-none"
            >
              <defs>
                <filter id="glow-neon-back" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="0.7" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Underlying Human Silhouette Guide */}
              <g opacity="0.3" fill="#090d16" stroke="#020617" strokeWidth="0.8">
                {BACK_MUSCLES.map((m) => (
                  <path key={`bg-${m.id}`} d={m.path} />
                ))}
              </g>

              {/* Anatomical Back Muscle Paths with Midnight Blue Grooves */}
              <g>
                {BACK_MUSCLES.map((m) => {
                  const isHovered = activeHoverId === m.id;
                  const style = getMuscleAppearance(m.id, isHovered);

                  return (
                    <path
                      key={m.id}
                      d={m.path}
                      fill={style.fill}
                      stroke={isHovered ? '#ffffff' : '#020617'}
                      strokeWidth={isHovered ? '0.85' : '0.45'}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={style.opacity}
                      filter={isHovered ? 'url(#glow-neon-back)' : undefined}
                      className="cursor-pointer transition-all duration-200 hover:brightness-125"
                      onMouseEnter={() => setActiveHoverId(m.id)}
                      onMouseLeave={() => setActiveHoverId(null)}
                    />
                  );
                })}
              </g>

              {/* Anatomical Triceps Horseshoe Arc & Posterior Lines */}
              <g pointerEvents="none" opacity="0.75" stroke="#020617" strokeWidth="0.35" fill="none" strokeLinecap="round">
                {/* Triceps Horseshoe Arcs & Lateral Head Grooves */}
                {/* Left Triceps (viewer's left) */}
                <path d="M 41.5,23.5 Q 43.8,26.5 43.2,31" strokeWidth="0.4" />
                <path d="M 42.2,28.5 Q 43.5,30 44.5,28.5" strokeWidth="0.35" />
                {/* Right Triceps (viewer's right) */}
                <path d="M 67.5,23.5 Q 65.2,26.5 65.8,31" strokeWidth="0.4" />
                <path d="M 66.8,28.5 Q 65.5,30 64.5,28.5" strokeWidth="0.35" />

                {/* Spinal Column Canal */}
                <path d="M 54.5,19 L 54.5,45" strokeWidth="0.4" />

                {/* Gluteal Arch & Hamstring Bellies */}
                <path d="M 48.5,53.5 Q 54.5,55.5 60.5,53.5" />
                <path d="M 51.5,60 L 51.5,68" />
                <path d="M 57.5,60 L 57.5,68" />

                {/* Gastrocnemius Diamond Separation (Calves) */}
                <path d="M 49.5,72 Q 49.5,76 48.5,80" />
                <path d="M 59.5,72 Q 59.5,76 60.5,80" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* ── Focused Arms (Biceps & Triceps) Deep-Dive Card (When Selected) ── */}
      {selectedRegion === 'ARMS' && (
        <div className="w-full mt-3 p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 animate-fade-in">
          <div className="flex items-center gap-2 mb-2 pb-1.5 border-b border-emerald-500/20">
            <Dumbbell className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Arm Musculature Biomechanical Sync (Biceps, Triceps & Forearms)
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 cursor-pointer transition-all"
              onMouseEnter={() => setActiveHoverId('biceps-left')}
              onMouseLeave={() => setActiveHoverId(null)}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-emerald-300">Biceps Brachii (Short & Long Heads)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                  Front Flexor
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Primary arm flexor & forearm supinator. Connects across humeroradial joint.
              </p>
            </div>

            <div
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 cursor-pointer transition-all"
              onMouseEnter={() => setActiveHoverId('triceps-long-left')}
              onMouseLeave={() => setActiveHoverId(null)}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-amber-300">Triceps Brachii (Long & Lateral Heads)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">
                  Back Horseshoe
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Primary elbow extensor driving heavy pressing locks. Inserts at the olecranon.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Interactive Muscle Inspection Drawer ──────────────────── */}
      <div className="w-full mt-3 p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 transition-all duration-200 min-h-[82px] flex items-center">
        {hoveredInfo ? (
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  {hoveredInfo.displayName}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-800 text-slate-400">
                  {hoveredInfo.group}
                </span>
              </div>
              {hoveredInfo.statusTag && (
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg flex items-center gap-1 ${hoveredInfo.badgeColor}`}
                >
                  {hoveredInfo.statusTag}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-snug">
              <strong className="text-slate-400">Action:</strong> {hoveredInfo.kinesiology}
            </p>

            {hoveredInfo.extraDetail && (
              <p className="text-[11px] text-emerald-400/90 font-medium pt-0.5">
                {hoveredInfo.extraDetail}
              </p>
            )}
          </div>
        ) : (
          <div className="w-full text-center text-xs text-slate-400 py-1.5">
            Hover over any anatomical muscle head or use the filter tabs above to inspect Biceps, Triceps, kinesiology & readiness decay.
          </div>
        )}
      </div>
    </div>
  );
};
