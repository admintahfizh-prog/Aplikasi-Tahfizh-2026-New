import React, { useMemo, useState } from 'react';
import {
  Award,
  Search,
  Filter,
  Sparkles,
  ArrowUpRight,
  BookOpen,
  BookMarked,
  ArrowUpDown,
  Trophy,
  Users,
  Layers
} from 'lucide-react';
import { Student, MemorizationRecord, UmmiRecord, Teacher, ClassItem } from '../types';
import { AvatarBadge } from './AvatarBadge';
import { storageService } from '../services/storageService';
import { isGrade8or9Student } from '../utils/gradeHelper';
import { getGradeFromScore } from '../utils/gradeConversion';
import {
  normalizeUmmiJilidName,
  isUmmiAlQuranLevel,
  getStudentUmmiShortCapaian
} from '../utils/ummiHelper';

interface ScoresViewProps {
  students: Student[];
  records: MemorizationRecord[];
  ummiRecords?: UmmiRecord[];
  classes?: ClassItem[];
  teachers: Teacher[];
  onOpenStudentDetail: (studentId: string) => void;
  onOpenDailyInputWithStudent: (studentId: string, initialTab?: 'quran' | 'ummi') => void;
}

type TrackMode = 'tahfizh' | 'ummi' | 'separated';
type StatusFilter = 'all' | 'top' | 'remedial';
type SortMode =
  | 'score-desc'
  | 'class-asc'
  | 'class-desc'
  | 'jilid-asc'
  | 'jilid-desc'
  | 'name-asc'
  | 'juz-desc';

const JILID_ORDER: string[] = [
  'Pra-TK',
  'Jilid 1',
  'Jilid 2',
  'Jilid 3',
  'Jilid 4',
  'Jilid 5',
  'Jilid 6',
  "Al-Qur'an",
  'Gharib',
  'Tajwid',
  'Turjuman',
  'Munaqosyah',
  'Tahfizh',
  '-'
];

const getJilidRankIndex = (jilid: string): number => {
  const norm = normalizeUmmiJilidName(jilid);
  const idx = JILID_ORDER.findIndex((item) => item.toLowerCase() === norm.toLowerCase());
  return idx >= 0 ? idx : 99;
};

const getTahfizhPredicate = (score: number) => {
  if (score >= 90) return { label: 'MUMTAZ (Sangat Baik)', color: 'text-emerald-700' };
  if (score >= 80) return { label: 'JAYYID JIDDAN (Baik)', color: 'text-blue-700' };
  if (score >= 70) return { label: 'JAYYID (Cukup)', color: 'text-[#8C7015]' };
  if (score > 0) return { label: 'PERLU BIMBINGAN', color: 'text-red-600' };
  return { label: 'BELUM ADA NILAI', color: 'text-slate-400' };
};

export const ScoresView: React.FC<ScoresViewProps> = ({
  students,
  records,
  ummiRecords,
  classes,
  teachers,
  onOpenStudentDetail,
  onOpenDailyInputWithStudent
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTrack, setActiveTrack] = useState<TrackMode>('tahfizh');
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedJilid, setSelectedJilid] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortMode>('score-desc');

  const resolvedClasses = useMemo(() => {
    const raw = classes && classes.length > 0 ? classes : storageService.getClasses();
    return [...raw].sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }));
  }, [classes]);

  const resolvedUmmiRecords = useMemo(() => {
    return ummiRecords !== undefined ? ummiRecords : storageService.getUmmiRecords();
  }, [ummiRecords]);

  // Compute strictly separated Tahfizh & Ummi accumulated stats per student
  const enrichedStudents = useMemo(() => {
    const classMap = new Map<string, ClassItem>();
    resolvedClasses.forEach((c) => classMap.set(c.id, c));

    const teacherMap = new Map<string, Teacher>();
    teachers.forEach((t) => teacherMap.set(t.id, t));

    return students.map((std) => {
      const cls = classMap.get(std.classId);
      const className = cls?.name || '-';
      const teacher = teacherMap.get(std.teacherId);
      const isNonUmmi = isGrade8or9Student(std, resolvedClasses);

      // 1. Akumulasi Nilai Tahfizh (khusus setoran Al-Qur'an)
      const studentTahfizhRecs = records.filter((r) => r.studentId === std.id);
      const tahfizhCount = studentTahfizhRecs.length;
      const tahfizhAvg =
        tahfizhCount > 0
          ? Math.round(
              (studentTahfizhRecs.reduce((sum, r) => sum + (Number(r.finalScore) || 0), 0) /
                tahfizhCount) *
                10
            ) / 10
          : std.avgScore > 0
          ? Math.round(std.avgScore * 10) / 10
          : 0;

      // 2. Akumulasi Nilai Metode Ummi (khusus kelas 7 / peserta Ummi)
      const studentUmmiRecs = resolvedUmmiRecords
        .filter(
          (r) =>
            r &&
            (r.studentId === std.id ||
              (std.nis && r.studentId === std.nis) ||
              (std.name &&
                (r as any).studentName &&
                String((r as any).studentName).toLowerCase().trim() === std.name.toLowerCase().trim()))
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      const latestUmmiRec = studentUmmiRecs[0] || null;
      const ummiCount = studentUmmiRecs.length;
      const ummiAvg: number | null = isNonUmmi
        ? null
        : ummiCount > 0
        ? Math.round(
            (studentUmmiRecs.reduce((sum, r) => sum + (Number(r.score) || 0), 0) / ummiCount) * 10
          ) / 10
        : null;

      const normalizedJilid = isNonUmmi
        ? '-'
        : normalizeUmmiJilidName(std.currentUmmiJilid || latestUmmiRec?.jilid || 'Jilid 1');
      const jilidOrder = getJilidRankIndex(normalizedJilid);
      const ummiCapaianLabel = isNonUmmi
        ? 'Non-Ummi (Kls 8/9)'
        : `${normalizedJilid} • ${getStudentUmmiShortCapaian(std, latestUmmiRec)}`;
      const ummiGrade = ummiAvg !== null ? getGradeFromScore(ummiAvg) : null;

      return {
        student: std,
        className,
        teacherName: teacher?.name || '-',
        isNonUmmi,
        tahfizhAvg,
        tahfizhCount,
        ummiAvg,
        ummiCount,
        ummiGrade,
        normalizedJilid,
        jilidOrder,
        ummiCapaianLabel
      };
    });
  }, [students, records, resolvedUmmiRecords, resolvedClasses, teachers]);

  // Available Jilids present in student data + standard curriculum order
  const availableJilids = useMemo(() => {
    const present = new Set<string>();
    enrichedStudents.forEach((item) => {
      if (!item.isNonUmmi && item.normalizedJilid && item.normalizedJilid !== '-') {
        present.add(item.normalizedJilid);
      }
    });
    const ordered = JILID_ORDER.filter((j) => j !== '-' && present.has(j));
    // Include any unexpected custom jilid names at the end
    present.forEach((j) => {
      if (!ordered.includes(j)) ordered.push(j);
    });
    return ordered;
  }, [enrichedStudents]);

  // Apply Class, Jilid, & Search filters BEFORE track splitting & leaderboard computation
  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return enrichedStudents.filter((item) => {
      if (selectedClassId !== 'all' && item.student.classId !== selectedClassId) {
        return false;
      }
      if (selectedJilid !== 'all') {
        if (selectedJilid === 'non-ummi') {
          if (!item.isNonUmmi) return false;
        } else {
          if (item.isNonUmmi || item.normalizedJilid.toLowerCase() !== selectedJilid.toLowerCase()) {
            return false;
          }
        }
      }
      if (q) {
        const matchName = item.student.name.toLowerCase().includes(q);
        const matchNis = (item.student.nis || '').toLowerCase().includes(q);
        const matchClass = item.className.toLowerCase().includes(q);
        const matchJilid = item.normalizedJilid.toLowerCase().includes(q);
        if (!matchName && !matchNis && !matchClass && !matchJilid) return false;
      }
      return true;
    });
  }, [enrichedStudents, selectedClassId, selectedJilid, searchTerm]);

  // Separate Top Leaderboards for Tahfizh and Ummi
  const topTahfizhLeaders = useMemo(() => {
    return [...baseFiltered]
      .filter((item) => item.tahfizhAvg > 0)
      .sort((a, b) => {
        if (b.tahfizhAvg !== a.tahfizhAvg) return b.tahfizhAvg - a.tahfizhAvg;
        if (b.student.totalJuzHafal !== a.student.totalJuzHafal) {
          return b.student.totalJuzHafal - a.student.totalJuzHafal;
        }
        return b.tahfizhCount - a.tahfizhCount;
      })
      .slice(0, 5);
  }, [baseFiltered]);

  const topUmmiLeaders = useMemo(() => {
    return [...baseFiltered]
      .filter((item) => !item.isNonUmmi && item.ummiAvg !== null)
      .sort((a, b) => {
        const scoreA = a.ummiAvg ?? -1;
        const scoreB = b.ummiAvg ?? -1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        if (b.jilidOrder !== a.jilidOrder) return b.jilidOrder - a.jilidOrder;
        return b.ummiCount - a.ummiCount;
      })
      .slice(0, 5);
  }, [baseFiltered]);

  // Summary averages per track (completely separated)
  const trackSummary = useMemo(() => {
    const tahfizhWithScore = baseFiltered.filter((i) => i.tahfizhAvg > 0);
    const tahfizhMean =
      tahfizhWithScore.length > 0
        ? Math.round(
            (tahfizhWithScore.reduce((s, i) => s + i.tahfizhAvg, 0) / tahfizhWithScore.length) * 10
          ) / 10
        : 0;

    const ummiParticipants = baseFiltered.filter((i) => !i.isNonUmmi);
    const ummiWithScore = ummiParticipants.filter((i) => i.ummiAvg !== null);
    const ummiMean =
      ummiWithScore.length > 0
        ? Math.round(
            (ummiWithScore.reduce((s, i) => s + (i.ummiAvg || 0), 0) / ummiWithScore.length) * 10
          ) / 10
        : 0;

    return {
      tahfizhCountStudents: tahfizhWithScore.length,
      tahfizhMean,
      ummiParticipantsCount: ummiParticipants.length,
      ummiScoredCount: ummiWithScore.length,
      ummiMean
    };
  }, [baseFiltered]);

  // Helper to get active track score for filtering & sorting
  const getPrimaryScore = (item: (typeof enrichedStudents)[number]): number => {
    if (activeTrack === 'ummi') return item.ummiAvg ?? -1;
    if (activeTrack === 'tahfizh') return item.tahfizhAvg;
    // When 'separated' comparison mode is active, prioritize highest score across tracks for tie-breaking
    return Math.max(item.tahfizhAvg, item.ummiAvg ?? -1);
  };

  // Counts for status filter pills based on active track
  const statusCounts = useMemo(() => {
    const pool = activeTrack === 'ummi' ? baseFiltered.filter((i) => !i.isNonUmmi) : baseFiltered;
    const top = pool.filter((i) => {
      const s = activeTrack === 'ummi' ? i.ummiAvg ?? -1 : i.tahfizhAvg;
      return s >= 85;
    });
    const remedial = pool.filter((i) => {
      const s = activeTrack === 'ummi' ? i.ummiAvg : i.tahfizhAvg > 0 ? i.tahfizhAvg : null;
      return s !== null && s < 75;
    });
    return {
      all: pool.length,
      top: top.length,
      remedial: remedial.length
    };
  }, [baseFiltered, activeTrack]);

  // Final filtered & sorted list
  const displayedList = useMemo(() => {
    let list = activeTrack === 'ummi' ? baseFiltered.filter((i) => !i.isNonUmmi) : [...baseFiltered];

    if (selectedFilter === 'top') {
      list = list.filter((i) => {
        const s = activeTrack === 'ummi' ? i.ummiAvg ?? -1 : i.tahfizhAvg;
        return s >= 85;
      });
    } else if (selectedFilter === 'remedial') {
      list = list.filter((i) => {
        const s = activeTrack === 'ummi' ? i.ummiAvg : i.tahfizhAvg > 0 ? i.tahfizhAvg : null;
        return s !== null && s < 75;
      });
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'score-desc') {
        const diff = getPrimaryScore(b) - getPrimaryScore(a);
        if (diff !== 0) return diff;
        return b.student.totalJuzHafal - a.student.totalJuzHafal;
      }
      if (sortBy === 'class-asc') {
        const clsDiff = a.className.localeCompare(b.className, 'id', { numeric: true });
        if (clsDiff !== 0) return clsDiff;
        const scoreDiff = getPrimaryScore(b) - getPrimaryScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        return a.student.name.localeCompare(b.student.name, 'id');
      }
      if (sortBy === 'class-desc') {
        const clsDiff = b.className.localeCompare(a.className, 'id', { numeric: true });
        if (clsDiff !== 0) return clsDiff;
        const scoreDiff = getPrimaryScore(b) - getPrimaryScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        return a.student.name.localeCompare(b.student.name, 'id');
      }
      if (sortBy === 'jilid-asc') {
        if (a.jilidOrder !== b.jilidOrder) return a.jilidOrder - b.jilidOrder;
        const scoreDiff = (b.ummiAvg ?? b.tahfizhAvg) - (a.ummiAvg ?? a.tahfizhAvg);
        if (scoreDiff !== 0) return scoreDiff;
        return a.student.name.localeCompare(b.student.name, 'id');
      }
      if (sortBy === 'jilid-desc') {
        // Keep Non-Ummi ('-', order 13/99) at the bottom even when sorting highest Jilid first
        if (a.isNonUmmi !== b.isNonUmmi) return a.isNonUmmi ? 1 : -1;
        if (b.jilidOrder !== a.jilidOrder) return b.jilidOrder - a.jilidOrder;
        const scoreDiff = (b.ummiAvg ?? b.tahfizhAvg) - (a.ummiAvg ?? a.tahfizhAvg);
        if (scoreDiff !== 0) return scoreDiff;
        return a.student.name.localeCompare(b.student.name, 'id');
      }
      if (sortBy === 'juz-desc') {
        if (b.student.totalJuzHafal !== a.student.totalJuzHafal) {
          return b.student.totalJuzHafal - a.student.totalJuzHafal;
        }
        return getPrimaryScore(b) - getPrimaryScore(a);
      }
      return a.student.name.localeCompare(b.student.name, 'id');
    });
  }, [baseFiltered, activeTrack, selectedFilter, sortBy]);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header & Track Switcher */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 floating-3d-panel">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D4AF37]" />
              Evaluasi, Peringkat & Akumulasi Nilai
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Akumulasi nilai terbaik Tahfizh Al-Qur'an dan Metode Ummi dipisahkan secara independen, dilengkapi sortir per kelas &amp; per jilid.
            </p>
          </div>

          {/* Track Mode Tabs (Disendirikan) */}
          <div className="inline-flex flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTrack('tahfizh');
                setSelectedFilter('all');
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                activeTrack === 'tahfizh'
                  ? 'bg-[#1E293B] text-[#D4AF37] shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Akumulasi Tahfizh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTrack('ummi');
                setSelectedFilter('all');
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                activeTrack === 'ummi'
                  ? 'bg-emerald-700 text-white shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" />
              <span>Akumulasi Ummi (Kls 7)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTrack('separated');
                setSelectedFilter('all');
              }}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                activeTrack === 'separated'
                  ? 'bg-amber-500 text-slate-950 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Berdampingan (Terpisah)</span>
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls: Per Kelas, Per Jilid, Sort Mode, & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          {/* Filter Per Kelas */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Users className="w-3 h-3 text-slate-400" />
              Filter Per Kelas:
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
            >
              <option value="all">Semua Kelas ({resolvedClasses.length} Rombel)</option>
              {resolvedClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  Kelas {cls.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Per Jilid Ummi */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <Filter className="w-3 h-3 text-slate-400" />
              Filter Per Jilid Ummi:
            </label>
            <select
              value={selectedJilid}
              onChange={(e) => setSelectedJilid(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
            >
              <option value="all">Semua Jilid / Tingkatan</option>
              {availableJilids.map((jilid) => (
                <option key={jilid} value={jilid}>
                  {isUmmiAlQuranLevel(jilid) ? `${jilid} (Tilawah)` : jilid}
                </option>
              ))}
              <option value="non-ummi">Non-Ummi (Kelas 8 &amp; 9)</option>
            </select>
          </div>

          {/* Sortir */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-slate-400" />
              Urutkan / Sortir:
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
            >
              <option value="score-desc">Nilai Terbaik Akumulasi</option>
              <option value="class-asc">Per Kelas (7A → 9E)</option>
              <option value="class-desc">Per Kelas (9E → 7A)</option>
              <option value="jilid-asc">Per Jilid Ummi (Pra-TK → Tahfizh)</option>
              <option value="jilid-desc">Per Jilid Ummi (Tertinggi → Awal)</option>
              <option value="juz-desc">Total Juz Hafal (Tertinggi)</option>
              <option value="name-asc">Nama Santri (A → Z)</option>
            </select>
          </div>

          {/* Search Santri */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Cari Santri / NIS:
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nama santri, NIS, kelas..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* NILAI TERBAIK AKUMULASI UMMI & TAHFIZH (DISENDIRIKAN / TERPISAH) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Panel 1: Nilai Terbaik Akumulasi Tahfizh Al-Qur'an */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3 floating-3d-card">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#1E293B] text-[#D4AF37] flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Nilai Terbaik Akumulasi Tahfizh Al-Qur'an
                </h2>
                <p className="text-[11px] text-slate-500">
                  Khusus akumulasi nilai setoran hafalan ({trackSummary.tahfizhCountStudents} santri bernilai)
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Rata-rata</span>
              <span className="text-base font-black text-slate-900">{trackSummary.tahfizhMean}</span>
            </div>
          </div>

          {topTahfizhLeaders.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              Belum ada akumulasi nilai Tahfizh pada filter kelas/jilid ini.
            </p>
          ) : (
            <div className="space-y-2">
              {topTahfizhLeaders.map((item, idx) => (
                <div
                  key={`top-tahfizh-${item.student.id}`}
                  onClick={() => onOpenStudentDetail(item.student.id)}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-100 hover:border-amber-200 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 ${
                        idx === 0
                          ? 'bg-[#D4AF37] text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <AvatarBadge
                      name={item.student.name}
                      photoUrl={item.student.photo}
                      gender={item.student.gender}
                      role="santri"
                      size="sm"
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.student.name}</p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        Kelas {item.className} • {item.student.totalJuzHafal} Juz • {item.tahfizhCount} setoran
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-black text-slate-900">{item.tahfizhAvg}</span>
                    <span className="block text-[10px] font-bold text-emerald-700">Tahfizh</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Panel 2: Nilai Terbaik Akumulasi Metode Ummi */}
        <div className="bg-white p-5 rounded-xl border border-emerald-200/80 shadow-xs space-y-3 floating-3d-card">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-100">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <BookMarked className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Nilai Terbaik Akumulasi Metode Ummi
                </h2>
                <p className="text-[11px] text-slate-500">
                  Khusus akumulasi nilai pembelajaran Ummi Kelas 7 ({trackSummary.ummiScoredCount} santri bernilai)
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase text-emerald-600 block">Rata-rata</span>
              <span className="text-base font-black text-emerald-900">{trackSummary.ummiMean}</span>
            </div>
          </div>

          {topUmmiLeaders.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              Belum ada akumulasi nilai Metode Ummi pada filter kelas/jilid ini (Kelas 8 &amp; 9 Non-Ummi).
            </p>
          ) : (
            <div className="space-y-2">
              {topUmmiLeaders.map((item, idx) => (
                <div
                  key={`top-ummi-${item.student.id}`}
                  onClick={() => onOpenStudentDetail(item.student.id)}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50/40 hover:bg-emerald-50 border border-emerald-100 hover:border-emerald-300 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 ${
                        idx === 0
                          ? 'bg-emerald-600 text-white'
                          : idx === 1
                          ? 'bg-emerald-200 text-emerald-950'
                          : idx === 2
                          ? 'bg-teal-700 text-white'
                          : 'bg-white border border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <AvatarBadge
                      name={item.student.name}
                      photoUrl={item.student.photo}
                      gender={item.student.gender}
                      role="santri"
                      size="sm"
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.student.name}</p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        Kelas {item.className} • {item.ummiCapaianLabel} • {item.ummiCount} evaluasi
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-black text-emerald-900">{item.ummiAvg}</span>
                    <span className="block text-[10px] font-bold text-emerald-700">
                      Grade {item.ummiGrade?.letter || '-'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rubrik Penilaian Guide Box */}
      <div className="bg-[#1E293B] text-white p-5 rounded-xl border border-slate-800 shadow-xs">
        <h3 className="text-sm font-bold flex items-center gap-2 text-[#D4AF37] mb-3">
          <Sparkles className="w-4 h-4" />
          Standar Rubrik &amp; Bobot Penilaian Tahfizh SMPIA21 (100 Poin)
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">1. Kelancaran (25%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Tanpa jeda panjang atau terbata-bata.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">2. Tajwid (20%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Hukum nun sukun, mim, mad, ghunnah.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">3. Makhorijul Huruf (20%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Ketepatan artikulasi huruf hijaiyyah.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">4. Fashahah (15%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Waqaf, ibtida', dan keindahan tartil.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">5. Adab &amp; Khusyu' (10%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Sikap duduk tegak, busana, &amp; sopan.</p>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
            <span className="text-[#D4AF37] font-bold block">6. Hafalan (10%)</span>
            <p className="text-[11px] text-slate-300 mt-1">Ketepatan awal &amp; akhir ayat tanpa salah.</p>
          </div>
        </div>
      </div>

      {/* Student Ranking & Accumulated Score List */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 floating-3d-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              {activeTrack === 'tahfizh'
                ? 'Daftar Akumulasi Nilai & Peringkat Tahfizh Al-Qur\'an'
                : activeTrack === 'ummi'
                ? 'Daftar Akumulasi Nilai & Peringkat Metode Ummi (Khusus Kelas 7)'
                : 'Daftar Akumulasi Nilai Tahfizh & Metode Ummi (Terpisah Berdampingan)'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Menampilkan {displayedList.length} santri • Urutan:{' '}
              <strong className="text-slate-700">
                {sortBy === 'score-desc'
                  ? 'Nilai Akumulasi Terbaik'
                  : sortBy === 'class-asc'
                  ? 'Per Kelas (7A → 9E)'
                  : sortBy === 'class-desc'
                  ? 'Per Kelas (9E → 7A)'
                  : sortBy === 'jilid-asc'
                  ? 'Per Jilid Ummi (Pra-TK → Tahfizh)'
                  : sortBy === 'jilid-desc'
                  ? 'Per Jilid Ummi (Tertinggi → Awal)'
                  : sortBy === 'juz-desc'
                  ? 'Total Juz Hafal'
                  : 'Nama Santri (A → Z)'}
              </strong>
            </p>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-semibold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                selectedFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-500'
              }`}
            >
              Semua ({statusCounts.all})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('top')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                selectedFilter === 'top' ? 'bg-[#1E293B] text-[#D4AF37] shadow-2xs font-bold' : 'text-slate-600'
              }`}
            >
              🏆 Mumtaz ({statusCounts.top})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('remedial')}
              className={`px-3 py-1.5 rounded-md transition cursor-pointer ${
                selectedFilter === 'remedial' ? 'bg-red-600 text-white shadow-2xs font-bold' : 'text-slate-600'
              }`}
            >
              ⚠️ Perlu Bimbingan ({statusCounts.remedial})
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {displayedList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Tidak ada data santri yang cocok dengan filter Kelas / Jilid / Pencarian saat ini.
            </div>
          ) : (
            displayedList.map((item, index) => {
              const { student: std, className, isNonUmmi, tahfizhAvg, tahfizhCount, ummiAvg, ummiCount, ummiGrade, ummiCapaianLabel } = item;
              const rankNumber = index + 1;
              const tahfizhPred = getTahfizhPredicate(tahfizhAvg);

              return (
                <div
                  key={std.id}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 rounded-lg px-2 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        rankNumber === 1
                          ? 'bg-[#D4AF37] text-slate-950 shadow-2xs font-bold'
                          : rankNumber === 2
                          ? 'bg-slate-300 text-slate-800'
                          : rankNumber === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {rankNumber}
                    </div>

                    <AvatarBadge
                      name={std.name}
                      photoUrl={std.photo}
                      gender={std.gender}
                      role="santri"
                      size="sm"
                      className="shrink-0"
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4
                          onClick={() => onOpenStudentDetail(std.id)}
                          className="font-bold text-xs text-slate-900 hover:text-[#D4AF37] cursor-pointer truncate"
                        >
                          {std.name}
                        </h4>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                          Kelas {className}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        NIS: {std.nis} • Hafal: <strong className="text-slate-800">{std.totalJuzHafal} Juz</strong> •{' '}
                        <span className={isNonUmmi ? 'text-slate-400 italic' : 'text-emerald-700 font-semibold'}>
                          {ummiCapaianLabel}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
                    {/* Separated Accumulated Score Columns */}
                    {activeTrack === 'separated' ? (
                      <div className="flex items-center gap-3">
                        <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-right min-w-[115px]">
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            Akumulasi Tahfizh
                          </span>
                          <div className="flex items-baseline justify-end gap-1">
                            <span className="text-base font-black text-slate-900">{tahfizhAvg}</span>
                            <span className="text-[10px] text-slate-400">({tahfizhCount}x)</span>
                          </div>
                          <span className={`block text-[10px] font-bold ${tahfizhPred.color}`}>
                            {tahfizhPred.label.split(' ')[0]}
                          </span>
                        </div>

                        <div className="px-3 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-right min-w-[115px]">
                          <span className="block text-[10px] font-bold uppercase text-emerald-700">
                            Akumulasi Ummi
                          </span>
                          {isNonUmmi ? (
                            <span className="text-[11px] font-semibold text-slate-400 italic block py-1">
                              Non-Ummi (8/9)
                            </span>
                          ) : ummiAvg !== null ? (
                            <>
                              <div className="flex items-baseline justify-end gap-1">
                                <span className="text-base font-black text-emerald-900">{ummiAvg}</span>
                                <span className="text-[10px] text-emerald-700">({ummiCount}x)</span>
                              </div>
                              <span className="block text-[10px] font-bold text-emerald-800">
                                Grade {ummiGrade?.letter || '-'}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic block py-1">
                              Belum ada nilai
                            </span>
                          )}
                        </div>
                      </div>
                    ) : activeTrack === 'ummi' ? (
                      <div className="text-right">
                        {ummiAvg !== null ? (
                          <>
                            <span className="text-lg font-bold text-emerald-900">{ummiAvg}</span>
                            <span className="text-xs text-slate-400 font-semibold"> / 100</span>
                            <span className="block text-[10px] font-bold text-emerald-700">
                              Grade {ummiGrade?.letter} ({ummiGrade?.predicate}) • {ummiCount} evaluasi
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 italic font-medium">
                            Belum ada evaluasi Ummi
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-right">
                        <span className="text-lg font-bold text-slate-900">{tahfizhAvg}</span>
                        <span className="text-xs text-slate-400 font-semibold"> / 100</span>
                        <span className={`block text-[10px] font-bold ${tahfizhPred.color}`}>
                          {tahfizhPred.label} • {tahfizhCount} setoran
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenDailyInputWithStudent(std.id, activeTrack === 'ummi' ? 'ummi' : 'quran')
                        }
                        className="px-3 py-1.5 bg-[#1E293B] hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition cursor-pointer btn-3d"
                      >
                        + Nilai
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStudentDetail(std.id)}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        title="Lihat Detail Santri"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
