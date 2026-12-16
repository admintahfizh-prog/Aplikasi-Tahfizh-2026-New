import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  RotateCcw,
  Users,
  BookOpen,
  BookMarked,
  CheckCircle2,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Save,
  Sparkles,
  AlertCircle,
  SlidersHorizontal,
  Timer,
  GraduationCap,
  Search
} from 'lucide-react';
import {
  Student,
  ClassItem,
  Teacher,
  HalaqahGroup,
  MemorizationRecord,
  UmmiRecord,
  UserProfile,
  SetoranType,
  UmmiStatus,
  AttendanceStatus,
  AttendanceRecord
} from '../types';
import { storageService } from '../services/storageService';
import {
  SURAH_LIST,
  calculateMultiSurahAyahCount,
  validateMultiSurahRange,
  calculateCategory
} from '../data/quranData';
import {
  UMMI_JILIDS,
  UMMI_DROPDOWN_MATERIALS,
  UmmiDropdownMaterialOption
} from '../data/ummiData';
import {
  GRADE_CONVERSION_TABLE,
  getGradeFromScore,
  getGradeFromLetter
} from '../utils/gradeConversion';
import {
  getStudentHalaqahInfo,
  isStudentInTeacherHalaqah,
  resolveCurrentTeacher
} from '../utils/halaqahHelper';
import {
  isUmmiAlQuranLevel,
  formatUmmiTilawahRange,
  getStudentUmmiFullCapaian,
  parseTilawahRangeToSurahAyah
} from '../utils/ummiHelper';
import { isGrade8or9Student } from '../utils/gradeHelper';
import { AvatarBadge } from './AvatarBadge';

export type SessionMode = 'tartil' | 'takhosus';
export type DurationPreset = 45 | 60 | 80 | 'custom';

export interface SessionSubActivity {
  label: string;
  ratio: number; // fraction of stage duration (sum = 1)
  defaultMinutesHint: string;
}

export interface SessionStage {
  id: string;
  name: string;
  description: string;
  minutes: number;
  subActivities?: SessionSubActivity[];
}

interface LearningSessionViewProps {
  students: Student[];
  classes: ClassItem[];
  teachers: Teacher[];
  halaqahGroups: HalaqahGroup[];
  records: MemorizationRecord[];
  ummiRecords: UmmiRecord[];
  currentUser: UserProfile;
  currentTeacher?: Teacher;
  onRefreshData: () => void;
  onOpenDailyInput: (studentId?: string, initialTab?: 'quran' | 'ummi' | 'presensi') => void;
  onOpenStudentDetail: (studentId: string) => void;
}

function getDefaultStagesForMode(mode: SessionMode, totalMinutes: number): SessionStage[] {
  const safeTotal = Math.max(10, Math.round(totalMinutes));

  if (mode === 'tartil') {
    if (safeTotal === 45) {
      return [
        {
          id: 'pembukaan',
          name: 'Pembukaan',
          description: 'Salam, Tanya Kabar, Absen, Do\'a',
          minutes: 5
        },
        {
          id: 'hafalan',
          name: 'Hafalan',
          description: 'Apersepsi Murojaah Ba\'id & Qorib, Hafalan Baru & Evaluasi per Maqtho\'',
          minutes: 8,
          subActivities: [
            { label: 'Apersepsi Murojaah Ba\'id dan Qorib', ratio: 0.3, defaultMinutesHint: '±2-3 menit' },
            { label: 'Hafalan Baru dan Evaluasi per maqtho\'', ratio: 0.7, defaultMinutesHint: '±5-6 menit' }
          ]
        },
        {
          id: 'peraga',
          name: 'Peraga',
          description: 'Penanaman, Pemahaman, Ketrampilan',
          minutes: 7
        },
        {
          id: 'evaluasi',
          name: 'Evaluasi',
          description: 'Baca Simak Individual & Klasikal',
          minutes: 20
        },
        {
          id: 'penutupan',
          name: 'Penutupan',
          description: 'Drill Hafalan dan Praga, Nasehat, Do\'a, Penutup Salam',
          minutes: 5
        }
      ];
    }

    if (safeTotal === 60) {
      return [
        {
          id: 'pembukaan',
          name: 'Pembukaan',
          description: 'Salam, Tanya Kabar, Absen, Do\'a',
          minutes: 5
        },
        {
          id: 'hafalan',
          name: 'Hafalan',
          description: 'Apersepsi Murojaah Ba\'id & Qorib (3m) • Hafalan Baru & Evaluasi per maqtho\' (7m)',
          minutes: 10,
          subActivities: [
            { label: 'Apersepsi Murojaah Ba\'id dan Qorib', ratio: 0.3, defaultMinutesHint: '3 menit' },
            { label: 'Hafalan Baru dan Evaluasi per maqtho\'', ratio: 0.7, defaultMinutesHint: '7 menit' }
          ]
        },
        {
          id: 'peraga',
          name: 'Peraga',
          description: 'Penanaman, Pemahaman, Ketrampilan',
          minutes: 10
        },
        {
          id: 'evaluasi',
          name: 'Evaluasi',
          description: 'Baca Simak',
          minutes: 30
        },
        {
          id: 'penutupan',
          name: 'Penutupan',
          description: 'Drill Hafalan dan Praga, Nasehat, Do\'a, Penutup Salam',
          minutes: 5
        }
      ];
    }

    if (safeTotal === 70) {
      return [
        {
          id: 'pembukaan',
          name: 'Pembukaan',
          description: 'Salam, Tanya Kabar, Absen, Do\'a',
          minutes: 5
        },
        {
          id: 'hafalan',
          name: 'Hafalan',
          description: 'Apersepsi Murojaah Ba\'id & Qorib (3m) • Hafalan Baru & Evaluasi per maqtho\' (7m)',
          minutes: 10,
          subActivities: [
            { label: 'Apersepsi Murojaah Ba\'id dan Qorib', ratio: 0.3, defaultMinutesHint: '3 menit' },
            { label: 'Hafalan Baru dan Evaluasi per maqtho\'', ratio: 0.7, defaultMinutesHint: '7 menit' }
          ]
        },
        {
          id: 'peraga',
          name: 'Peraga',
          description: 'Penanaman, Pemahaman, Ketrampilan',
          minutes: 10
        },
        {
          id: 'evaluasi',
          name: 'Evaluasi',
          description: 'Baca Simak',
          minutes: 40
        },
        {
          id: 'penutupan',
          name: 'Penutupan',
          description: 'Drill Hafalan dan Praga, Nasehat, Do\'a, Penutup Salam',
          minutes: 5
        }
      ];
    }

    if (safeTotal === 80) {
      return [
        {
          id: 'pembukaan',
          name: 'Pembukaan',
          description: 'Salam, Tanya Kabar, Absen, Do\'a',
          minutes: 5
        },
        {
          id: 'hafalan',
          name: 'Hafalan',
          description: 'Apersepsi Murojaah Ba\'id & Qorib • Hafalan Baru & Evaluasi per maqtho\'',
          minutes: 15,
          subActivities: [
            { label: 'Apersepsi Murojaah Ba\'id dan Qorib', ratio: 0.33, defaultMinutesHint: '5 menit' },
            { label: 'Hafalan Baru dan Evaluasi per maqtho\'', ratio: 0.67, defaultMinutesHint: '10 menit' }
          ]
        },
        {
          id: 'peraga',
          name: 'Peraga',
          description: 'Penanaman, Pemahaman, Ketrampilan',
          minutes: 15
        },
        {
          id: 'evaluasi',
          name: 'Evaluasi',
          description: 'Baca Simak',
          minutes: 40
        },
        {
          id: 'penutupan',
          name: 'Penutupan',
          description: 'Drill Hafalan dan Praga, Nasehat, Do\'a, Penutup Salam',
          minutes: 5
        }
      ];
    }

    // Custom proportional allocation for Tartil
    const fixedBookend = safeTotal >= 25 ? 5 : Math.max(1, Math.round(safeTotal * 0.1));
    const coreRemaining = Math.max(3, safeTotal - fixedBookend * 2);
    const hafalanMin = Math.max(1, Math.round(coreRemaining * 0.2));
    const peragaMin = Math.max(1, Math.round(coreRemaining * 0.2));
    const evaluasiMin = Math.max(1, coreRemaining - hafalanMin - peragaMin);

    return [
      {
        id: 'pembukaan',
        name: 'Pembukaan',
        description: 'Salam, Tanya Kabar, Absen, Do\'a',
        minutes: fixedBookend
      },
      {
        id: 'hafalan',
        name: 'Hafalan',
        description: 'Apersepsi Murojaah Ba\'id & Qorib, Hafalan Baru & Evaluasi per maqtho\'',
        minutes: hafalanMin,
        subActivities: [
          { label: 'Apersepsi Murojaah Ba\'id dan Qorib', ratio: 0.3, defaultMinutesHint: `${Math.max(1, Math.round(hafalanMin * 0.3))} menit` },
          { label: 'Hafalan Baru dan Evaluasi per maqtho\'', ratio: 0.7, defaultMinutesHint: `${Math.max(1, hafalanMin - Math.max(1, Math.round(hafalanMin * 0.3)))} menit` }
        ]
      },
      {
        id: 'peraga',
        name: 'Peraga',
        description: 'Penanaman, Pemahaman, Ketrampilan',
        minutes: peragaMin
      },
      {
        id: 'evaluasi',
        name: 'Evaluasi',
        description: 'Baca Simak',
        minutes: evaluasiMin
      },
      {
        id: 'penutupan',
        name: 'Penutupan',
        description: 'Drill Hafalan dan Praga, Nasehat, Do\'a, Penutup Salam',
        minutes: fixedBookend
      }
    ];
  }

  // Kelas Takhosus (Setelah Munaqosyah)
  const fixedBookend = safeTotal >= 25 ? 5 : Math.max(1, Math.round(safeTotal * 0.1));
  const coreRemaining = Math.max(3, safeTotal - fixedBookend * 2);
  const murojaahMin = Math.max(1, Math.round(coreRemaining * 0.3));
  const ziyadahMin = Math.max(1, Math.round(coreRemaining * 0.5));
  const tasmiMin = Math.max(1, coreRemaining - murojaahMin - ziyadahMin);

  return [
    {
      id: 'pembukaan',
      name: 'Pembukaan',
      description: 'Salam, Tanya Kabar, Absen, Do\'a',
      minutes: fixedBookend
    },
    {
      id: 'murojaah',
      name: 'Murojaah Ba\'id & Qorib',
      description: 'Penguatan Hafalan Lama (Manzil/Ba\'id) & Hafalan Terbaru (Sabqi/Qorib)',
      minutes: murojaahMin
    },
    {
      id: 'ziyadah',
      name: 'Ziyadah & Talaqqi',
      description: 'Talaqqi Ayat Baru, Setoran Hafalan Baru & Evaluasi per maqtho\'',
      minutes: ziyadahMin,
      subActivities: [
        { label: 'Talaqqi & Pembetulan Makhraj/Tajwid Ayat Baru', ratio: 0.3, defaultMinutesHint: `${Math.max(1, Math.round(ziyadahMin * 0.3))} menit` },
        { label: 'Setoran Ziyadah & Evaluasi per maqtho\'', ratio: 0.7, defaultMinutesHint: `${Math.max(1, ziyadahMin - Math.max(1, Math.round(ziyadahMin * 0.3)))} menit` }
      ]
    },
    {
      id: 'evaluasi',
      name: 'Tasmi\' & Baca Simak',
      description: 'Simak Berpasangan, Ketahanan Hafalan & Standarisasi Tartil',
      minutes: tasmiMin
    },
    {
      id: 'penutupan',
      name: 'Penutupan',
      description: 'Drill Hafalan & Target Rumah, Nasehat, Do\'a, Penutup Salam',
      minutes: fixedBookend
    }
  ];
}

function getNowTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMinutesToTimeString(timeStr: string, addMinutes: number): string {
  const [hStr, mStr] = (timeStr || '07:00').split(':');
  const h = parseInt(hStr, 10) || 0;
  const m = parseInt(mStr, 10) || 0;
  const totalMins = (((h * 60 + m + Math.round(addMinutes)) % 1440) + 1440) % 1440;
  const resH = Math.floor(totalMins / 60);
  const resM = totalMins % 60;
  return `${String(resH).padStart(2, '0')}:${String(resM).padStart(2, '0')}`;
}

function getMinutesDiff(startStr: string, endStr: string): number {
  const [sh, sm] = (startStr || '07:00').split(':').map(n => parseInt(n, 10) || 0);
  const [eh, em] = (endStr || '08:00').split(':').map(n => parseInt(n, 10) || 0);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  if (diff <= 0) diff += 1440;
  return diff;
}

function formatClockSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const LearningSessionView: React.FC<LearningSessionViewProps> = ({
  students,
  classes,
  teachers,
  halaqahGroups,
  records,
  ummiRecords,
  currentUser,
  currentTeacher,
  onRefreshData,
  onOpenDailyInput,
  onOpenStudentDetail
}) => {
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const resolvedTeacher = useMemo(
    () => currentTeacher || resolveCurrentTeacher(currentUser, teachers) || teachers[0],
    [currentTeacher, currentUser, teachers]
  );

  // AudioContext ref for Web Audio chime
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playChime = useCallback((kind: 'stage' | 'substage' | 'complete', muted: boolean) => {
    if (muted || typeof window === 'undefined') return;
    try {
      const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const notes =
        kind === 'complete'
          ? [523.25, 659.25, 783.99, 1046.5]
          : kind === 'stage'
          ? [587.33, 880.0]
          : [659.25];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = ctx.currentTime + idx * 0.14;
        const duration = kind === 'complete' ? 0.55 : 0.4;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.02);
      });
    } catch {
      // Ignore Web Audio errors silently
    }
  }, []);

  // ==========================
  // 1. SESSION CONFIGURATION
  // ==========================
  const [sessionMode, setSessionMode] = useState<SessionMode>('tartil');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>(() => {
    if (currentUser.role === 'guru' && resolvedTeacher) {
      const myGroup = halaqahGroups.find(g => g.teacherId === resolvedTeacher.id);
      if (myGroup) return myGroup.id;
    }
    return halaqahGroups[0]?.id || 'all';
  });

  const [durationPreset, setDurationPreset] = useState<DurationPreset>(60);
  const [customMinutes, setCustomMinutes] = useState<number>(60);
  const [startTimeStr, setStartTimeStr] = useState<string>(() => getNowTimeString());
  const [stages, setStages] = useState<SessionStage[]>(() => getDefaultStagesForMode('tartil', 60));
  const [showStageEditor, setShowStageEditor] = useState<boolean>(false);

  const totalConfiguredMinutes = useMemo(
    () => stages.reduce((sum, st) => sum + Math.max(1, st.minutes), 0),
    [stages]
  );

  const endTimeStr = useMemo(
    () => addMinutesToTimeString(startTimeStr, totalConfiguredMinutes),
    [startTimeStr, totalConfiguredMinutes]
  );

  // ==========================
  // 2. COUNTDOWN TIMER ENGINE
  // ==========================
  const [currentStageIndex, setCurrentStageIndex] = useState<number>(0);
  const [stageRemainingSeconds, setStageRemainingSeconds] = useState<number>(() => stages[0].minutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [isSessionCompleted, setIsSessionCompleted] = useState<boolean>(false);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [stageTransitionToast, setStageTransitionToast] = useState<string | null>(null);

  const lastTickRef = useRef<number | null>(null);
  const lastSubstageNotifiedRef = useRef<string>('');

  const activeStage = stages[currentStageIndex] || stages[0];
  const activeStageTotalSeconds = Math.max(60, (activeStage?.minutes || 1) * 60);
  const activeStageElapsedSeconds = Math.max(0, activeStageTotalSeconds - stageRemainingSeconds);

  // Compute remaining seconds across all stages from current point
  const totalSessionSeconds = useMemo(
    () => stages.reduce((acc, s) => acc + Math.max(1, s.minutes) * 60, 0),
    [stages]
  );

  const totalRemainingSeconds = useMemo(() => {
    if (isSessionCompleted) return 0;
    let rem = Math.max(0, stageRemainingSeconds);
    for (let i = currentStageIndex + 1; i < stages.length; i++) {
      rem += Math.max(1, stages[i].minutes) * 60;
    }
    return rem;
  }, [isSessionCompleted, stageRemainingSeconds, currentStageIndex, stages]);

  // Determine active sub-activity if the current stage has subActivities (e.g. Hafalan 3m + 7m)
  const activeSubActivityInfo = useMemo(() => {
    if (!activeStage?.subActivities || activeStage.subActivities.length === 0) return null;
    let cursorSec = 0;
    for (let i = 0; i < activeStage.subActivities.length; i++) {
      const sub = activeStage.subActivities[i];
      const subDurationSec =
        i === activeStage.subActivities.length - 1
          ? activeStageTotalSeconds - cursorSec
          : Math.round(activeStageTotalSeconds * sub.ratio);
      const subEndSec = cursorSec + subDurationSec;
      if (activeStageElapsedSeconds < subEndSec || i === activeStage.subActivities.length - 1) {
        return {
          index: i,
          sub,
          subRemainingSeconds: Math.max(0, subEndSec - activeStageElapsedSeconds),
          subTotalSeconds: subDurationSec
        };
      }
      cursorSec = subEndSec;
    }
    return null;
  }, [activeStage, activeStageTotalSeconds, activeStageElapsedSeconds]);

  // Notify gentle substage chime inside Hafalan when transitioning from Murojaah (3m) to Hafalan Baru (7m)
  useEffect(() => {
    if (!isRunning || !activeSubActivityInfo) return;
    const key = `${currentStageIndex}-${activeSubActivityInfo.index}`;
    if (activeSubActivityInfo.index > 0 && lastSubstageNotifiedRef.current !== key) {
      lastSubstageNotifiedRef.current = key;
      playChime('substage', isMuted);
      setStageTransitionToast(`Memasuki sub-alur: ${activeSubActivityInfo.sub.label}`);
    }
  }, [isRunning, activeSubActivityInfo, currentStageIndex, isMuted, playChime]);

  // Clear transition banner after 5 seconds
  useEffect(() => {
    if (!stageTransitionToast) return;
    const t = setTimeout(() => setStageTransitionToast(null), 5000);
    return () => clearTimeout(t);
  }, [stageTransitionToast]);

  // Main high-precision countdown loop (uses wall-clock delta so browser throttling never drifts)
  useEffect(() => {
    if (!isRunning || isSessionCompleted) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      const prev = lastTickRef.current ?? now;
      const deltaSec = Math.floor((now - prev) / 1000);
      if (deltaSec < 1) return;
      lastTickRef.current = prev + deltaSec * 1000;

      setStageRemainingSeconds(currentRem => {
        if (currentRem - deltaSec > 0) {
          return currentRem - deltaSec;
        }
        // Stage completed! Advance or complete
        return 0;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isRunning, isSessionCompleted]);

  // Handle stage completion -> automatically advance to next stage when timer reaches 0
  useEffect(() => {
    if (!isRunning || isSessionCompleted || stageRemainingSeconds > 0) return;

    if (currentStageIndex < stages.length - 1) {
      const nextIndex = currentStageIndex + 1;
      const nextStage = stages[nextIndex];
      playChime('stage', isMuted);
      if (autoAdvance) {
        setCurrentStageIndex(nextIndex);
        setStageRemainingSeconds(Math.max(1, nextStage.minutes) * 60);
        lastTickRef.current = Date.now();
        lastSubstageNotifiedRef.current = '';
        setStageTransitionToast(
          `Alur "${activeStage?.name}" selesai — otomatis beralih ke "${nextStage.name}" (${nextStage.minutes} menit)`
        );
      } else {
        setIsRunning(false);
        setStageTransitionToast(
          `Alur "${activeStage?.name}" selesai! Klik Lanjut untuk masuk ke "${nextStage.name}".`
        );
      }
    } else {
      playChime('complete', isMuted);
      setIsRunning(false);
      setIsSessionCompleted(true);
      setStageTransitionToast('Alhamdulillah, seluruh rangkaian alur pembelajaran halaqah telah selesai!');
    }
  }, [
    stageRemainingSeconds,
    isRunning,
    isSessionCompleted,
    currentStageIndex,
    stages,
    autoAdvance,
    isMuted,
    activeStage,
    playChime
  ]);

  // Mode / Duration Change Handlers
  const applyModeAndDuration = (nextMode: SessionMode, targetMinutes: number, preset: DurationPreset) => {
    const nextStages = getDefaultStagesForMode(nextMode, targetMinutes);
    setSessionMode(nextMode);
    setDurationPreset(preset);
    if (preset === 'custom') setCustomMinutes(targetMinutes);
    setStages(nextStages);
    setCurrentStageIndex(0);
    setStageRemainingSeconds(nextStages[0].minutes * 60);
    setIsRunning(false);
    setHasStarted(false);
    setIsSessionCompleted(false);
    lastSubstageNotifiedRef.current = '';
  };

  const handleStageMinutesChange = (stageId: string, newMinutes: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(newMinutes) || 1));
    setStages(prev =>
      prev.map((st, idx) => {
        if (st.id !== stageId) return st;
        if (idx === currentStageIndex && !isRunning && !hasStarted) {
          setStageRemainingSeconds(clamped * 60);
        }
        return { ...st, minutes: clamped };
      })
    );
    setDurationPreset('custom');
    const updatedSum = stages.reduce((s, st) => s + (st.id === stageId ? clamped : st.minutes), 0);
    setCustomMinutes(updatedSum);
  };

  const handleEndTimeManualChange = (newEndTime: string) => {
    if (!newEndTime) return;
    const diff = getMinutesDiff(startTimeStr, newEndTime);
    if (diff >= 10 && diff <= 240) {
      applyModeAndDuration(sessionMode, diff, 'custom');
    }
  };

  const handleClickStartOrToggle = () => {
    // Unlock AudioContext on click
    if (!isMuted && typeof window !== 'undefined' && !audioCtxRef.current) {
      const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextCtor) {
        try {
          audioCtxRef.current = new AudioContextCtor();
        } catch {}
      }
    }

    if (isSessionCompleted) {
      setCurrentStageIndex(0);
      setStageRemainingSeconds(stages[0].minutes * 60);
      setIsSessionCompleted(false);
      setHasStarted(true);
      setIsRunning(true);
      lastSubstageNotifiedRef.current = '';
      return;
    }

    if (!hasStarted) {
      setHasStarted(true);
      setStartTimeStr(getNowTimeString());
      playChime('substage', isMuted);
    }
    setIsRunning(prev => !prev);
  };

  const handleJumpToStage = (targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= stages.length) return;
    setCurrentStageIndex(targetIndex);
    setStageRemainingSeconds(stages[targetIndex].minutes * 60);
    setIsSessionCompleted(false);
    lastTickRef.current = Date.now();
    lastSubstageNotifiedRef.current = '';
  };

  const handleResetSession = () => {
    setIsRunning(false);
    setHasStarted(false);
    setIsSessionCompleted(false);
    setCurrentStageIndex(0);
    setStageRemainingSeconds(stages[0].minutes * 60);
    setStageTransitionToast(null);
    lastSubstageNotifiedRef.current = '';
  };

  const handleAdjustCurrentSeconds = (deltaSeconds: number) => {
    setStageRemainingSeconds(prev => Math.max(5, prev + deltaSeconds));
  };

  // ==========================
  // 3. FILTERED STUDENTS & CAPAIAN STATE
  // ==========================
  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true })),
    [classes]
  );

  const filteredStudents = useMemo(() => {
    return students
      .filter(s => {
        if (selectedClassId !== 'all' && s.classId !== selectedClassId) {
          return false;
        }
        if (selectedHalaqahId === 'my-halaqah' && resolvedTeacher) {
          return isStudentInTeacherHalaqah(s, resolvedTeacher.id, halaqahGroups, teachers);
        }
        if (selectedHalaqahId !== 'all' && selectedHalaqahId !== 'my-halaqah') {
          const info = getStudentHalaqahInfo(s, halaqahGroups, teachers);
          return info.groupId === selectedHalaqahId;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [students, selectedClassId, selectedHalaqahId, resolvedTeacher, halaqahGroups, teachers]);

  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');
  const visibleStudents = useMemo(() => {
    const q = studentSearchQuery.trim().toLowerCase();
    if (!q) return filteredStudents;
    return filteredStudents.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        (s.nis || '').toLowerCase().includes(q)
    );
  }, [filteredStudents, studentSearchQuery]);

  // Attendance map for today
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() =>
    storageService.getAttendanceRecords()
  );
  const todayAttendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    attendanceRecords.forEach(a => {
      if (a.date === todayStr) {
        map.set(a.studentId, a.status);
      }
    });
    return map;
  }, [attendanceRecords, todayStr]);

  // Setoran today quick lookup
  const todayHafalanSet = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => {
      if (r.date === todayStr) set.add(r.studentId);
    });
    return set;
  }, [records, todayStr]);

  const todayUmmiSet = useMemo(() => {
    const set = new Set<string>();
    ummiRecords.forEach(u => {
      if (u.date === todayStr) set.add(u.studentId);
    });
    return set;
  }, [ummiRecords, todayStr]);

  const handleQuickAttendance = (student: Student, status: AttendanceStatus) => {
    const teacherId = resolvedTeacher?.id || student.teacherId || teachers[0]?.id || 't-1';
    const record: AttendanceRecord = {
      id: `att-${student.id}-${todayStr}`,
      studentId: student.id,
      teacherId,
      date: todayStr,
      status,
      notes: `Presensi Sesi Halaqah (${sessionMode === 'tartil' ? 'Kelas Tartil' : 'Kelas Takhosus'})`
    };
    storageService.addAttendanceRecord(record);
    setAttendanceRecords(storageService.getAttendanceRecords());
    onRefreshData();
  };

  // Inline Capaian Editor State (1 expanded student at a time)
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [inputTab, setInputTab] = useState<'hafalan' | 'ummi'>(() =>
    sessionMode === 'takhosus' ? 'hafalan' : 'ummi'
  );
  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Inline Hafalan form state
  const [hSetoranType, setHSetoranType] = useState<SetoranType>('Hafalan Baru');
  const [hStartSurah, setHStartSurah] = useState<number>(78);
  const [hStartAyah, setHStartAyah] = useState<number>(1);
  const [hEndSurah, setHEndSurah] = useState<number>(78);
  const [hEndAyah, setHEndAyah] = useState<number>(10);
  const [hScore, setHScore] = useState<number>(90);
  const [hNotes, setHNotes] = useState<string>('Alhamdulillah setoran lancar dan sesuai makhraj.');

  // Inline Ummi form state
  const [uJilid, setUJilid] = useState<string>('Jilid 1');
  const [uPage, setUPage] = useState<number>(1);
  const [uStartSurah, setUStartSurah] = useState<number>(2);
  const [uStartAyah, setUStartAyah] = useState<number>(1);
  const [uEndSurah, setUEndSurah] = useState<number>(2);
  const [uEndAyah, setUEndAyah] = useState<number>(15);
  const [uMaterial, setUMaterial] = useState<string>(
    UMMI_DROPDOWN_MATERIALS['Jilid 1']?.[0]?.value || ''
  );
  const [uScore, setUScore] = useState<number>(92);
  const [uStatus, setUStatus] = useState<UmmiStatus>('Lulus');
  const [uNotes, setUNotes] = useState<string>('Lancar sesuai kaidah tartil metode Ummi.');

  const openInlineStudentInput = (student: Student, preferredTab?: 'hafalan' | 'ummi') => {
    setFormFeedback(null);
    if (activeStudentId === student.id && !preferredTab) {
      setActiveStudentId(null);
      return;
    }
    setActiveStudentId(student.id);

    const isGrade89 = isGrade8or9Student(student, classes);
    const defaultTab =
      preferredTab || (sessionMode === 'takhosus' || isGrade89 ? 'hafalan' : 'ummi');
    setInputTab(defaultTab);

    // Prefill Hafalan from latest record if available
    const latestRec = records.find(r => r.studentId === student.id);
    if (latestRec) {
      const sNum = latestRec.endSurahNumber || latestRec.surahNumber || 78;
      const surahObj = SURAH_LIST.find(s => s.number === sNum);
      const nextStart = latestRec.endAyah ? Math.min(surahObj?.totalAyahs || 40, latestRec.endAyah + 1) : 1;
      const nextEnd = Math.min(surahObj?.totalAyahs || 40, nextStart + 9);
      setHStartSurah(sNum);
      setHEndSurah(sNum);
      setHStartAyah(nextStart);
      setHEndAyah(nextEnd);
    } else {
      setHStartSurah(78);
      setHEndSurah(78);
      setHStartAyah(1);
      setHEndAyah(10);
    }
    setHSetoranType('Hafalan Baru');
    setHScore(90);

    // Prefill Ummi Jilid & Materi
    const stJilid =
      student.currentUmmiJilid && student.currentUmmiJilid !== '-' && UMMI_JILIDS.includes(student.currentUmmiJilid)
        ? student.currentUmmiJilid
        : 'Jilid 1';
    setUJilid(stJilid);
    const curPage = Math.max(1, student.currentUmmiPage || 1);
    setUPage(curPage);
    if (isUmmiAlQuranLevel(stJilid)) {
      const parsed = parseTilawahRangeToSurahAyah(student.currentUmmiSurahAyah);
      setUStartSurah(parsed.startSurahNumber);
      setUStartAyah(parsed.startAyah);
      setUEndSurah(parsed.endSurahNumber);
      setUEndAyah(parsed.endAyah);
    }
    const opts = UMMI_DROPDOWN_MATERIALS[stJilid] || [];
    if (opts.length > 0) {
      const closestOpt =
        opts.find(o => o.defaultPage && curPage <= o.defaultPage + 3) || opts[0];
      setUMaterial(closestOpt.value);
    } else {
      setUMaterial(`${stJilid} Halaman ${curPage}`);
    }
    setUScore(92);
    setUStatus('Lulus');
  };

  const handleUJilidChange = (nextJilid: string) => {
    setUJilid(nextJilid);
    const opts = UMMI_DROPDOWN_MATERIALS[nextJilid] || [];
    if (opts.length > 0) {
      setUMaterial(opts[0].value);
      if (opts[0].defaultPage && !isUmmiAlQuranLevel(nextJilid)) {
        setUPage(opts[0].defaultPage);
      }
    } else {
      setUMaterial(`${nextJilid} Halaman 1`);
    }
  };

  const handleSaveInlineHafalan = (student: Student, advanceNext: boolean = false) => {
    const validation = validateMultiSurahRange(hStartSurah, hStartAyah, hEndSurah, hEndAyah);
    if (!validation.valid) {
      setFormFeedback({ type: 'error', text: validation.error || 'Rentang surat & ayat tidak valid.' });
      return;
    }

    const startS = SURAH_LIST.find(s => s.number === hStartSurah);
    const endS = SURAH_LIST.find(s => s.number === hEndSurah);
    if (!startS || !endS) return;

    const totalAyah = calculateMultiSurahAyahCount(hStartSurah, hStartAyah, hEndSurah, hEndAyah);
    const clampedScore = Math.max(0, Math.min(100, Math.round(hScore)));

    const rec: MemorizationRecord = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentId: student.id,
      teacherId: resolvedTeacher?.id || student.teacherId || teachers[0]?.id || 't-1',
      date: todayStr,
      juz: startS.juzNumber,
      surahNumber: startS.number,
      surahName: startS.name,
      startAyah: hStartAyah,
      endSurahNumber: endS.number,
      endSurahName: endS.name,
      endAyah: hEndAyah,
      totalAyah,
      type: hSetoranType,
      scores: {
        kelancaran: clampedScore,
        tajwid: clampedScore,
        makhraj: clampedScore,
        fashahah: clampedScore,
        adab: Math.min(100, clampedScore + 2),
        hafalan: clampedScore
      },
      finalScore: clampedScore,
      category: calculateCategory(clampedScore),
      notes: hNotes.trim() || `Setoran ${hSetoranType} pada sesi halaqah.`,
      verified: true
    };

    storageService.addMemorizationRecord(rec);
    onRefreshData();
    setFormFeedback({
      type: 'success',
      text: `Capaian hafalan ${student.name} (${startS.name}: ${hStartAyah}-${hEndAyah}, Nilai ${clampedScore}) berhasil disimpan!`
    });

    if (advanceNext) {
      const idx = visibleStudents.findIndex(s => s.id === student.id);
      if (idx >= 0 && idx + 1 < visibleStudents.length) {
        setTimeout(() => openInlineStudentInput(visibleStudents[idx + 1], 'hafalan'), 350);
      }
    }
  };

  const handleSaveInlineUmmi = (student: Student, advanceNext: boolean = false) => {
    const isAlQuran = isUmmiAlQuranLevel(uJilid);
    if (isAlQuran) {
      const val = validateMultiSurahRange(uStartSurah, uStartAyah, uEndSurah, uEndAyah);
      if (!val.valid) {
        setFormFeedback({ type: 'error', text: val.error || 'Rentang surat & ayat Al-Qur\'an tidak valid.' });
        return;
      }
    }

    const startS = SURAH_LIST.find(s => s.number === uStartSurah);
    const endS = SURAH_LIST.find(s => s.number === uEndSurah);
    const tilawahRange =
      isAlQuran && startS
        ? formatUmmiTilawahRange(startS.name, uStartAyah, endS?.name, uEndAyah)
        : undefined;

    const clampedScore = Math.max(0, Math.min(100, Math.round(uScore)));
    const rec: UmmiRecord = {
      id: `ummi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentId: student.id,
      teacherId: resolvedTeacher?.id || student.teacherId || teachers[0]?.id || 't-1',
      date: todayStr,
      jilid: uJilid,
      page: isAlQuran ? 1 : Math.max(1, uPage),
      ...(isAlQuran && startS
        ? {
            surahNumber: startS.number,
            surahName: startS.name,
            startAyah: uStartAyah,
            endSurahNumber: endS?.number || startS.number,
            endSurahName: endS?.name || startS.name,
            endAyah: uEndAyah,
            tilawahRange
          }
        : {}),
      materialName: uMaterial || (isAlQuran ? `Tilawah ${tilawahRange}` : `${uJilid} Halaman ${uPage}`),
      score: clampedScore,
      status: uStatus,
      notes: uNotes.trim() || 'Pembelajaran Metode Ummi sesi halaqah.'
    };

    storageService.addUmmiRecord(rec);
    onRefreshData();
    const gradeInfo = getGradeFromScore(clampedScore);
    setFormFeedback({
      type: 'success',
      text: `Capaian Ummi ${student.name} (${uJilid} ${isAlQuran ? tilawahRange : `Hal. ${uPage}`}, Nilai ${gradeInfo.letter}) berhasil disimpan!`
    });

    if (advanceNext) {
      const idx = visibleStudents.findIndex(s => s.id === student.id);
      if (idx >= 0 && idx + 1 < visibleStudents.length) {
        setTimeout(() => openInlineStudentInput(visibleStudents[idx + 1], 'ummi'), 350);
      }
    }
  };

  // Dropdown options grouped by category for selected uJilid
  const currentDropdownGroups = useMemo(() => {
    const list = UMMI_DROPDOWN_MATERIALS[uJilid] || [];
    const grouped: { groupName: string; items: UmmiDropdownMaterialOption[] }[] = [];
    list.forEach(item => {
      const gName = item.group || uJilid;
      let grp = grouped.find(g => g.groupName === gName);
      if (!grp) {
        grp = { groupName: gName, items: [] };
        grouped.push(grp);
      }
      grp.items.push(item);
    });
    return grouped;
  }, [uJilid]);

  const activeStageProgressPct = Math.min(
    100,
    Math.max(0, Math.round((activeStageElapsedSeconds / activeStageTotalSeconds) * 100))
  );
  const overallProgressPct = useMemo(() => {
    if (totalSessionSeconds <= 0) return 0;
    const elapsed = Math.max(0, totalSessionSeconds - totalRemainingSeconds);
    return Math.min(100, Math.max(0, Math.round((elapsed / totalSessionSeconds) * 100)));
  }, [totalSessionSeconds, totalRemainingSeconds]);

  const selectedHalaqahObj = useMemo(
    () => halaqahGroups.find(g => g.id === selectedHalaqahId),
    [halaqahGroups, selectedHalaqahId]
  );

  return (
    <div className="space-y-5">
      {/* Header Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Timer className="w-6 h-6 text-[#D4AF37]" />
            <span>Mulai Pembelajaran Halaqah</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pengaturan waktu mundur otomatis per alur Ummi &amp; Takhosus sekaligus input capaian hafalan dan jilid santri.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsMuted(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
              isMuted
                ? 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                : 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800'
            }`}
            title="Aktifkan/Matikan bel penanda perpindahan alur"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#D4AF37]" />}
            <span>{isMuted ? 'Bel Bisu' : 'Bel Alur Aktif'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowStageEditor(prev => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <span>{showStageEditor ? 'Tutup Edit Menit Alur' : 'Atur Menit Tiap Alur'}</span>
          </button>
        </div>
      </div>

      {/* Transition Toast Notice */}
      {stageTransitionToast && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold">{stageTransitionToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setStageTransitionToast(null)}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Session Configuration Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 floating-3d-card space-y-4">
        {/* Program Selector & Class/Halaqah Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Jenis Kelas Pembelajaran */}
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Program Kelas Pembelajaran
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() =>
                  applyModeAndDuration(
                    'tartil',
                    durationPreset === 'custom' ? customMinutes : durationPreset,
                    durationPreset
                  )
                }
                className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  sessionMode === 'tartil'
                    ? 'bg-[#1E293B] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kelas Tartil (Jilid 1–Gharib)
              </button>
              <button
                type="button"
                onClick={() =>
                  applyModeAndDuration(
                    'takhosus',
                    durationPreset === 'custom' ? customMinutes : durationPreset,
                    durationPreset
                  )
                }
                className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  sessionMode === 'takhosus'
                    ? 'bg-[#1E293B] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kelas Takhosus (Pasca Munaqosyah)
              </button>
            </div>
          </div>

          {/* Pilih Kelas */}
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Pilih Kelas
            </label>
            <select
              value={selectedClassId}
              onChange={e => {
                setSelectedClassId(e.target.value);
                setActiveStudentId(null);
              }}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-800/20"
            >
              <option value="all">Semua Kelas (Lintas Kelas)</option>
              {sortedClasses.map(cls => (
                <option key={cls.id} value={cls.id}>
                  Kelas {cls.name}
                </option>
              ))}
            </select>
          </div>

          {/* Pilih Halaqah */}
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Pilih Halaqah ({filteredStudents.length} Santri Terpilih)
            </label>
            <select
              value={selectedHalaqahId}
              onChange={e => {
                setSelectedHalaqahId(e.target.value);
                setActiveStudentId(null);
              }}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-800/20"
            >
              <option value="all">Semua Kelompok Halaqah</option>
              {resolvedTeacher && (
                <option value="my-halaqah">
                  Halaqah Saya ({resolvedTeacher.name})
                </option>
              )}
              {halaqahGroups.map(group => {
                const tch = teachers.find(t => t.id === group.teacherId);
                return (
                  <option key={group.id} value={group.id}>
                    {group.name} — {group.teacherName || tch?.name || 'Musyrif'}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Duration Presets & Start/End Times */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-3 border-t border-slate-100 items-end">
          {/* Waktu Pembelajaran Presets */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Waktu Pembelajaran (Total: <span className="text-slate-900 font-mono tabular-nums">{totalConfiguredMinutes} menit</span>)
              </label>
              {sessionMode === 'tartil' && (
                <button
                  type="button"
                  onClick={() => applyModeAndDuration('tartil', 70, 'custom')}
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer whitespace-nowrap"
                  title="Gunakan rincian mentah 5 + 10 + 10 + 40 + 5 = 70 menit"
                >
                  Pakai 70m (Baca Simak 40m)
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {([45, 60, 80] as const).map(mins => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => applyModeAndDuration(sessionMode, mins, mins)}
                  className={`h-10 px-4 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap font-mono tabular-nums ${
                    durationPreset === mins
                      ? 'bg-[#D4AF37] text-slate-950 border-[#c49f2a] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {mins} Menit
                </button>
              ))}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDurationPreset('custom');
                    applyModeAndDuration(sessionMode, customMinutes, 'custom');
                  }}
                  className={`h-10 px-3.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                    durationPreset === 'custom'
                      ? 'bg-[#D4AF37] text-slate-950 border-[#c49f2a] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Isi Sendiri
                </button>
                <div className="flex items-center h-10 rounded-xl border border-slate-300 bg-white px-2.5">
                  <input
                    type="number"
                    min={10}
                    max={240}
                    value={durationPreset === 'custom' ? customMinutes : totalConfiguredMinutes}
                    onChange={e => {
                      const val = Math.max(10, Math.min(240, parseInt(e.target.value, 10) || 10));
                      setCustomMinutes(val);
                      applyModeAndDuration(sessionMode, val, 'custom');
                    }}
                    className="w-12 text-xs sm:text-sm font-bold text-slate-900 font-mono tabular-nums focus:outline-none text-center"
                    aria-label="Durasi pembelajaran dalam menit"
                  />
                  <span className="text-[11px] font-semibold text-slate-500">mnt</span>
                </div>
              </div>
            </div>
          </div>

          {/* Waktu Mulai & Waktu Selesai */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Waktu Mulai
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={startTimeStr}
                  onChange={e => setStartTimeStr(e.target.value || getNowTimeString())}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-800/20"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Waktu Selesai
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={endTimeStr}
                  onChange={e => handleEndTimeManualChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm font-bold text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-800/20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Optional Custom Stage Minutes Editor */}
        {showStageEditor && (
          <div className="pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-bold text-slate-700">
                Sesuaikan Durasi Tiap Alur ({sessionMode === 'tartil' ? 'Kelas Tartil Jilid 1–Gharib' : 'Kelas Takhosus'}):
              </p>
              <span className="text-xs font-mono font-bold text-slate-600 tabular-nums">
                Total: {totalConfiguredMinutes} menit
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {stages.map((st, idx) => (
                <div
                  key={st.id}
                  className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[11px] font-bold text-slate-800">
                      {idx + 1}. {st.name}
                    </div>
                    <div className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                      {st.description}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStageMinutesChange(st.id, st.minutes - 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={st.minutes}
                      onChange={e => handleStageMinutesChange(st.id, parseInt(e.target.value, 10) || 1)}
                      className="w-12 h-7 text-center text-xs font-bold font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleStageMinutesChange(st.id, st.minutes + 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Two-Zone Interactive Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT / TOP ZONE: Interactive Countdown Stage & Alur Flow (5 cols on XL) */}
        <div className="xl:col-span-5 space-y-4">
          {/* Hero Countdown Card */}
          <div className="bg-[#1E293B] text-white rounded-2xl p-5 sm:p-6 shadow-xl border border-slate-700/80 space-y-5">
            {/* Top Meta */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-600 text-[11px] font-bold text-[#D4AF37]">
                    {sessionMode === 'tartil' ? 'Kelas Tartil (Jilid 1–Gharib)' : 'Kelas Takhosus (Setelah Munaqosyah)'}
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-300">
                    {startTimeStr} – {endTimeStr}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-white mt-2 truncate">
                  Alur {currentStageIndex + 1}/{stages.length}: {activeStage.name}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  {activeStage.description}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                  Sisa Total
                </span>
                <span className="text-sm font-mono font-bold tabular-nums text-slate-200">
                  {formatClockSeconds(totalRemainingSeconds)}
                </span>
              </div>
            </div>

            {/* Large Tabular Countdown Display */}
            <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-700/80 text-center space-y-3">
              <div className="flex items-center justify-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {isSessionCompleted
                    ? 'Sesi Selesai'
                    : isRunning
                    ? 'Sedang Berjalan'
                    : hasStarted
                    ? 'Dijeda'
                    : 'Siap Dimulai'}
                </span>
              </div>

              <div
                className={`text-5xl sm:text-6xl font-extrabold font-mono tabular-nums tracking-tight ${
                  isSessionCompleted
                    ? 'text-emerald-400'
                    : stageRemainingSeconds <= 30 && hasStarted
                    ? 'text-amber-400'
                    : 'text-white'
                }`}
              >
                {formatClockSeconds(stageRemainingSeconds)}
              </div>

              {/* Active Sub-Activity Highlight (especially for Hafalan: 3m Ba'id/Qorib + 7m Hafalan Baru) */}
              {activeSubActivityInfo && !isSessionCompleted && (
                <div className="mt-2 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2 text-left">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] block">
                      Fokus Sub-Alur ({activeSubActivityInfo.index + 1}/{activeStage.subActivities?.length})
                    </span>
                    <span className="text-xs font-semibold text-slate-100 block truncate">
                      {activeSubActivityInfo.sub.label}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-xs font-mono font-bold tabular-nums text-[#D4AF37] shrink-0">
                    {formatClockSeconds(activeSubActivityInfo.subRemainingSeconds)}
                  </span>
                </div>
              )}

              {/* Stage Progress Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#D4AF37] transition-all duration-300"
                    style={{ width: `${activeStageProgressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>Alur ini: {activeStageProgressPct}%</span>
                  <span>Keseluruhan sesi: {overallProgressPct}%</span>
                </div>
              </div>
            </div>

            {/* Primary Click-to-Start & Transport Controls */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClickStartOrToggle}
                  className={`flex-1 h-12 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer btn-3d ${
                    isRunning
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-[#D4AF37] hover:bg-[#e1be49] text-slate-950 btn-3d-gold'
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-5 h-5 fill-current" />
                      <span>Jeda Timer</span>
                    </>
                  ) : isSessionCompleted ? (
                    <>
                      <RotateCcw className="w-5 h-5" />
                      <span>Mulai Ulang Sesi</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" />
                      <span>{hasStarted ? 'Lanjutkan Pembelajaran' : 'Mulai Pembelajaran'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleAdjustCurrentSeconds(60)}
                  className="h-12 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold font-mono tabular-nums text-white transition cursor-pointer whitespace-nowrap"
                  title="Tambah +1 menit pada alur aktif"
                >
                  +1m
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={currentStageIndex === 0}
                  onClick={() => handleJumpToStage(currentStageIndex - 1)}
                  className="h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <SkipBack className="w-4 h-4" />
                  <span>Alur Sblm</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={currentStageIndex >= stages.length - 1}
                  onClick={() => handleJumpToStage(currentStageIndex + 1)}
                  className="h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <span>Alur Lanjut</span>
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Auto-advance Toggle */}
              <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/60 border border-slate-700/70 cursor-pointer">
                <span className="text-xs text-slate-200 font-medium">
                  Otomatis beralih ke alur selanjutnya saat waktu habis
                </span>
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={e => setAutoAdvance(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Stage Flow Stepper List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 floating-3d-card space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Alur Pembelajaran ({stages.length} Tahap)
              </h3>
              <span className="text-xs font-semibold text-slate-600 font-mono tabular-nums">
                {totalConfiguredMinutes} Menit
              </span>
            </div>

            <div className="space-y-2">
              {stages.map((st, idx) => {
                const isDone = isSessionCompleted || idx < currentStageIndex;
                const isCurrent = !isSessionCompleted && idx === currentStageIndex;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleJumpToStage(idx)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-start justify-between gap-3 ${
                      isCurrent
                        ? 'bg-slate-900 text-white border-slate-800 shadow-sm'
                        : isDone
                        ? 'bg-emerald-50/70 text-slate-800 border-emerald-200 hover:bg-emerald-50'
                        : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                          isCurrent
                            ? 'bg-[#D4AF37] text-slate-950'
                            : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isDone ? '✓' : idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold">{st.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-[#D4AF37] border border-slate-700">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] mt-0.5 leading-snug ${isCurrent ? 'text-slate-300' : 'text-slate-500'}`}>
                          {st.description}
                        </p>
                        {st.subActivities && (
                          <div className="mt-1.5 space-y-0.5">
                            {st.subActivities.map((sub, sIdx) => (
                              <div
                                key={sIdx}
                                className={`text-[10px] flex items-center justify-between gap-2 ${
                                  isCurrent ? 'text-slate-300' : 'text-slate-500'
                                }`}
                              >
                                <span>• {sub.label}</span>
                                <span className="font-mono tabular-nums shrink-0">{sub.defaultMinutesHint}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-bold font-mono tabular-nums shrink-0 ${
                        isCurrent ? 'text-[#D4AF37]' : isDone ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      {st.minutes} mnt
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT / BOTTOM ZONE: Daftar Santri & Input Capaian Hafalan & Jilid (7 cols on XL) */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 floating-3d-card space-y-4">
          {/* Header & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-700" />
                <span>Santri &amp; Input Capaian Langsung</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedHalaqahObj
                  ? `${selectedHalaqahObj.name} (${selectedHalaqahObj.teacherName || 'Musyrif'})`
                  : selectedHalaqahId === 'my-halaqah' && resolvedTeacher
                  ? `Halaqah ${resolvedTeacher.name}`
                  : 'Semua Halaqah'}
                {' • '}
                {selectedClassId === 'all'
                  ? 'Semua Kelas'
                  : `Kelas ${classes.find(c => c.id === selectedClassId)?.name || ''}`}
              </p>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={studentSearchQuery}
                onChange={e => setStudentSearchQuery(e.target.value)}
                placeholder="Cari nama atau NIS santri..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-800/20"
              />
            </div>
          </div>

          {/* Summary Bar */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500">Total Santri</div>
              <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">
                {filteredStudents.length}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500">Setor Hafalan Hari Ini</div>
              <div className="text-lg font-extrabold text-emerald-700 font-mono tabular-nums">
                {filteredStudents.filter(s => todayHafalanSet.has(s.id)).length}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-semibold text-slate-500">Capaian Ummi Hari Ini</div>
              <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">
                {filteredStudents.filter(s => todayUmmiSet.has(s.id)).length}
              </div>
            </div>
          </div>

          {/* Empty Filter Fallback */}
          {visibleStudents.length === 0 ? (
            <div className="py-10 px-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 space-y-2.5">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Tidak ada santri pada kombinasi kelas &amp; halaqah ini.
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {selectedClassId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedClassId('all')}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Tampilkan Semua Kelas di Halaqah Ini
                  </button>
                )}
                {selectedHalaqahId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedHalaqahId('all')}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Tampilkan Semua Halaqah
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-[820px] overflow-y-auto pr-1">
              {visibleStudents.map(student => {
                const cls = classes.find(c => c.id === student.classId);
                const hlq = getStudentHalaqahInfo(student, halaqahGroups, teachers);
                const attStatus = todayAttendanceMap.get(student.id);
                const hasHafalanToday = todayHafalanSet.has(student.id);
                const hasUmmiToday = todayUmmiSet.has(student.id);
                const isExpanded = activeStudentId === student.id;
                const isGrade89 = isGrade8or9Student(student, classes);
                const ummiShort = getStudentUmmiFullCapaian(
                  student,
                  ummiRecords.find(u => u.studentId === student.id)
                );

                return (
                  <div
                    key={student.id}
                    className={`rounded-xl border transition ${
                      isExpanded
                        ? 'border-slate-800 bg-slate-50/70 shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    {/* Student Row Header */}
                    <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <AvatarBadge
                          name={student.name}
                          photoUrl={student.photo}
                          gender={student.gender}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onOpenStudentDetail(student.id)}
                              className="text-sm font-bold text-slate-900 hover:underline text-left cursor-pointer truncate"
                            >
                              {student.name}
                            </button>
                            {cls && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700 whitespace-nowrap">
                                {cls.name}
                              </span>
                            )}
                            {hasHafalanToday && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" /> Hafalan
                              </span>
                            )}
                            {hasUmmiToday && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[10px] font-bold text-blue-700 whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" /> Ummi
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                            <span className="truncate">{hlq.groupName}</span>
                            <span>•</span>
                            <span className="text-slate-700 font-medium">
                              Hafalan: {student.lastHafalan || '-'}
                            </span>
                            {!isGrade89 && (
                              <>
                                <span>•</span>
                                <span className="text-slate-700 font-medium">
                                  Ummi: {ummiShort}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Quick Attendance + Input Action */}
                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
                        {/* Quick H / S / I / A Attendance Buttons */}
                        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                          {(
                            [
                              { val: 'Hadir', short: 'H', activeClass: 'bg-emerald-600 text-white' },
                              { val: 'Sakit', short: 'S', activeClass: 'bg-amber-500 text-white' },
                              { val: 'Izin', short: 'I', activeClass: 'bg-blue-600 text-white' },
                              { val: 'Alfa', short: 'A', activeClass: 'bg-rose-600 text-white' }
                            ] as const
                          ).map(opt => {
                            const active = attStatus === opt.val;
                            return (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => handleQuickAttendance(student, opt.val)}
                                title={`Tandai ${opt.val} hari ini`}
                                className={`w-7 h-7 rounded-md text-[11px] font-extrabold transition cursor-pointer ${
                                  active ? opt.activeClass : 'text-slate-600 hover:bg-white'
                                }`}
                              >
                                {opt.short}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => openInlineStudentInput(student)}
                          className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                            isExpanded
                              ? 'bg-slate-900 text-white'
                              : 'bg-[#D4AF37]/20 hover:bg-[#D4AF37]/35 text-slate-900 border border-[#D4AF37]/60'
                          }`}
                        >
                          <span>{isExpanded ? 'Tutup Input' : 'Input Capaian'}</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Expanded Inline Capaian Input Form */}
                    {isExpanded && (
                      <div className="px-3.5 pb-4 pt-3 border-t border-slate-200 space-y-3.5 bg-white rounded-b-xl">
                        {/* Tabs: Capaian Hafalan vs Jilid & Materi Ummi */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setInputTab('hafalan');
                                setFormFeedback(null);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                inputTab === 'hafalan'
                                  ? 'bg-slate-900 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Capaian Hafalan Al-Qur&apos;an</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInputTab('ummi');
                                setFormFeedback(null);
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                                inputTab === 'ummi'
                                  ? 'bg-slate-900 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <BookMarked className="w-3.5 h-3.5" />
                              <span>Jilid &amp; Materi Ummi</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              onOpenDailyInput(student.id, inputTab === 'ummi' ? 'ummi' : 'quran')
                            }
                            className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer whitespace-nowrap"
                          >
                            Buka Form Penilaian 6 Aspek Lengkap
                          </button>
                        </div>

                        {formFeedback && (
                          <div
                            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 border ${
                              formFeedback.type === 'success'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-rose-50 border-rose-200 text-rose-800'
                            }`}
                          >
                            {formFeedback.type === 'success' ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            ) : (
                              <AlertCircle className="w-4 h-4 shrink-0" />
                            )}
                            <span>{formFeedback.text}</span>
                          </div>
                        )}

                        {inputTab === 'hafalan' ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Jenis Setoran
                                </label>
                                <select
                                  value={hSetoranType}
                                  onChange={e => setHSetoranType(e.target.value as SetoranType)}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                                >
                                  <option value="Hafalan Baru">Hafalan Baru (Ziyadah)</option>
                                  <option value="Murojaah">Murojaah (Pengulangan)</option>
                                  <option value="Tasmi'">Tasmi&apos;</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Surat Awal
                                </label>
                                <select
                                  value={hStartSurah}
                                  onChange={e => {
                                    const num = parseInt(e.target.value, 10);
                                    setHStartSurah(num);
                                    if (hEndSurah < num) setHEndSurah(num);
                                  }}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                                >
                                  {SURAH_LIST.map(s => (
                                    <option key={s.number} value={s.number}>
                                      {s.number}. {s.name} ({s.totalAyahs} ayat)
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Surat Akhir
                                </label>
                                <select
                                  value={hEndSurah}
                                  onChange={e => setHEndSurah(parseInt(e.target.value, 10))}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                                >
                                  {SURAH_LIST.filter(s => s.number >= hStartSurah).map(s => (
                                    <option key={s.number} value={s.number}>
                                      {s.number}. {s.name} ({s.totalAyahs} ayat)
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Ayat Mulai
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={SURAH_LIST.find(s => s.number === hStartSurah)?.totalAyahs || 286}
                                  value={hStartAyah}
                                  onChange={e => setHStartAyah(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Ayat Selesai
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={SURAH_LIST.find(s => s.number === hEndSurah)?.totalAyahs || 286}
                                  value={hEndAyah}
                                  onChange={e => setHEndAyah(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Nilai ({calculateCategory(hScore)})
                                </label>
                                <input
                                  type="number"
                                  min={50}
                                  max={100}
                                  value={hScore}
                                  onChange={e => setHScore(Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0)))}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Catatan Singkat
                                </label>
                                <input
                                  type="text"
                                  value={hNotes}
                                  onChange={e => setHNotes(e.target.value)}
                                  placeholder="Catatan guru..."
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleSaveInlineHafalan(student, false)}
                                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Simpan Hafalan</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveInlineHafalan(student, true)}
                                className="h-9 px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#c5a02c] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                              >
                                <span>Simpan &amp; Santri Berikutnya</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {isGrade89 && (
                              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
                                <GraduationCap className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>
                                  Catatan: Santri kelas 8/9 umumnya berfokus pada Tahfizh Al-Qur&apos;an atau Matrikulasi, namun pencatatan Ummi tetap dapat disimpan bila diperlukan.
                                </span>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Jilid / Tingkatan Ummi
                                </label>
                                <select
                                  value={uJilid}
                                  onChange={e => handleUJilidChange(e.target.value)}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                                >
                                  {UMMI_JILIDS.map(j => (
                                    <option key={j} value={j}>
                                      {j}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {isUmmiAlQuranLevel(uJilid) ? (
                                <>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      Surat Tilawah Awal &amp; Ayat
                                    </label>
                                    <div className="flex gap-1.5">
                                      <select
                                        value={uStartSurah}
                                        onChange={e => {
                                          const num = parseInt(e.target.value, 10);
                                          setUStartSurah(num);
                                          if (uEndSurah < num) setUEndSurah(num);
                                        }}
                                        className="flex-1 min-w-0 h-9 px-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                      >
                                        {SURAH_LIST.map(s => (
                                          <option key={s.number} value={s.number}>
                                            {s.number}. {s.name}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="number"
                                        min={1}
                                        value={uStartAyah}
                                        onChange={e => setUStartAyah(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                        className="w-16 h-9 px-2 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums text-center"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      Surat Tilawah Akhir &amp; Ayat
                                    </label>
                                    <div className="flex gap-1.5">
                                      <select
                                        value={uEndSurah}
                                        onChange={e => setUEndSurah(parseInt(e.target.value, 10))}
                                        className="flex-1 min-w-0 h-9 px-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                                      >
                                        {SURAH_LIST.filter(s => s.number >= uStartSurah).map(s => (
                                          <option key={s.number} value={s.number}>
                                            {s.number}. {s.name}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="number"
                                        min={1}
                                        value={uEndAyah}
                                        onChange={e => setUEndAyah(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                        className="w-16 h-9 px-2 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums text-center"
                                      />
                                    </div>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      Halaman Saat Ini
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={uPage}
                                        onChange={e => setUPage(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                        className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold font-mono tabular-nums"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => setUPage(p => p + 1)}
                                        className="h-9 px-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
                                      >
                                        +1 Hal
                                      </button>
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                      Status Capaian
                                    </label>
                                    <select
                                      value={uStatus}
                                      onChange={e => setUStatus(e.target.value as UmmiStatus)}
                                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                      <option value="Lulus">Lulus (Naik Halaman)</option>
                                      <option value="Lancar">Lancar</option>
                                      <option value="Sedang Dipelajari">Sedang Dipelajari</option>
                                      <option value="Perlu Mengulang">Perlu Mengulang</option>
                                    </select>
                                  </div>
                                </>
                              )}
                            </div>

                            {/* Materi Dropdown + Nilai + Catatan */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                              <div className="sm:col-span-6">
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Materi / Pokok Bahasan ({uJilid})
                                </label>
                                {currentDropdownGroups.length > 0 ? (
                                  <select
                                    value={uMaterial}
                                    onChange={e => setUMaterial(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 bg-white"
                                  >
                                    {currentDropdownGroups.map(grp => (
                                      <optgroup key={grp.groupName} label={grp.groupName}>
                                        {grp.items.map(opt => (
                                          <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </optgroup>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={uMaterial}
                                    onChange={e => setUMaterial(e.target.value)}
                                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                                  />
                                )}
                              </div>

                              <div className="sm:col-span-3">
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Nilai ({getGradeFromScore(uScore).letter} / {uScore})
                                </label>
                                <select
                                  value={getGradeFromScore(uScore).letter}
                                  onChange={e => {
                                    const g = getGradeFromLetter(e.target.value);
                                    setUScore(g.standardScore);
                                    setUStatus(g.canAdvance ? 'Lulus' : 'Perlu Mengulang');
                                  }}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-800 bg-white"
                                >
                                  {GRADE_CONVERSION_TABLE.map(g => (
                                    <option key={g.letter} value={g.letter}>
                                      {g.letter} ({g.scoreRange})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="sm:col-span-3">
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                  Catatan
                                </label>
                                <input
                                  type="text"
                                  value={uNotes}
                                  onChange={e => setUNotes(e.target.value)}
                                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
                              <button
                                type="button"
                                onClick={() => handleSaveInlineUmmi(student, false)}
                                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Simpan Capaian Ummi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveInlineUmmi(student, true)}
                                className="h-9 px-3.5 rounded-lg bg-[#D4AF37] hover:bg-[#c5a02c] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                              >
                                <span>Simpan &amp; Santri Berikutnya</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
