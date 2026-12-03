import React, { useState, useMemo, useCallback } from 'react';
import { 
  Target, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  Search, 
  Calendar, 
  X,
  Sparkles,
  GraduationCap,
  Clock,
  Edit3,
  Layers,
  BookOpen,
  BookMarked,
  Check,
  RefreshCw,
  Info,
  ChevronRight,
  ShieldCheck,
  FileSpreadsheet,
  Users,
  CheckSquare,
  Square,
  ListChecks
} from 'lucide-react';
import { TargetProgress, Student, ClassItem, Role, TermName, TargetCategory, Teacher, User, HalaqahGroup } from '../types';
import { storageService } from '../services/storageService';
import { AvatarBadge } from './AvatarBadge';
import { 
  TERM_DEFINITIONS, 
  HAFALAN_TERM_STANDARDS, 
  UMMI_TERM_STANDARDS,
  getStudentStandardTermTarget,
  evaluateHafalanTerm,
  evaluateUmmiTerm
} from '../data/targetTermData';
import { isGrade7Class, isUmmiEnrolledStudent, isClass7Bto7E } from '../utils/gradeHelper';
import { isUmmiAlQuranLevel, getStudentUmmiSurahAyah } from '../utils/ummiHelper';
import { HalaqahFilterBar } from './HalaqahFilterBar';
import { resolveCurrentTeacher, filterStudentsByHalaqah, groupStudentsByHalaqah, getStudentHalaqahInfo } from '../utils/halaqahHelper';

interface TargetsViewProps {
  targets: TargetProgress[];
  students: Student[];
  classes: ClassItem[];
  teachers?: Teacher[];
  currentUser?: User | null;
  halaqahGroups?: HalaqahGroup[];
  userRole: Role;
  onRefreshData: () => void;
  onOpenStudentDetail: (studentId: string) => void;
}

export const TargetsView: React.FC<TargetsViewProps> = ({
  targets,
  students,
  classes = [],
  teachers,
  currentUser,
  halaqahGroups,
  userRole,
  onRefreshData,
  onOpenStudentDetail
}) => {
  // Primary Tabs: Hafalan per Term, Ummi per Term, Standar Kurikulum Term
  const [activeTab, setActiveTab] = useState<'hafalan' | 'ummi' | 'kurikulum'>('hafalan');
  
  // Halaqah filter and grouping state
  const [selectedHalaqahFilter, setSelectedHalaqahFilter] = useState<string>('all');
  const [viewGroupingMode, setViewGroupingMode] = useState<'halaqah' | 'class'>('halaqah');

  const activeTeachers = useMemo(() => {
    if (teachers && teachers.length > 0) return teachers;
    return storageService.getTeachers();
  }, [teachers]);

  const activeHalaqahGroups = useMemo(() => {
    if (halaqahGroups && halaqahGroups.length > 0) return halaqahGroups;
    return storageService.getHalaqahGroups();
  }, [halaqahGroups]);

  const currentTeacher = useMemo(() => {
    return resolveCurrentTeacher(currentUser, activeTeachers);
  }, [currentUser, activeTeachers]);
  
  // Term filter (Term 1, Term 2, Term 3, Term 4, atau all)
  const [selectedTerm, setSelectedTerm] = useState<TermName | 'all'>('Term 1');
  
  // Class & search filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'on-track' | 'needs-attention' | 'behind'>('all');
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Modal for editing/adding individual target
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [modalCategory, setModalCategory] = useState<TargetCategory>('Hafalan');
  const [targetFormData, setTargetFormData] = useState<{
    id?: string;
    studentId: string;
    category: TargetCategory;
    term: TermName;
    targetType: 'Term' | 'Tahunan';
    targetJuz: number;
    targetSuratAyat: string;
    targetUmmiJilid: string;
    targetUmmiPage: number;
    targetUmmiSuratAyat: string;
    deadline: string;
    notes: string;
  }>({
    studentId: students[0]?.id || '',
    category: 'Hafalan',
    term: 'Term 1',
    targetType: 'Term',
    targetJuz: 0.5,
    targetSuratAyat: '',
    targetUmmiJilid: 'Jilid 1',
    targetUmmiPage: 40,
    targetUmmiSuratAyat: 'Al-Baqarah : 1-141',
    deadline: '2026-09-30',
    notes: ''
  });

  // Bulk Target Update State (Checkbox Selection per Class)
  const [selectedTableStudentIds, setSelectedTableStudentIds] = useState<string[]>([]);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkClassId, setBulkClassId] = useState<string>('');
  const [bulkSearchQuery, setBulkSearchQuery] = useState<string>('');
  const [bulkSelectedStudentIds, setBulkSelectedStudentIds] = useState<string[]>([]);
  const [bulkFormData, setBulkFormData] = useState<{
    category: TargetCategory;
    term: TermName;
    targetType: 'Term' | 'Tahunan';
    targetJuz: number;
    targetSuratAyat: string;
    syncToRaport: boolean;
    targetUmmiJilid: string;
    targetUmmiPage: number;
    targetUmmiSuratAyat: string;
    deadline: string;
    notes: string;
  }>({
    category: 'Hafalan',
    term: 'Term 1',
    targetType: 'Term',
    targetJuz: 0.5,
    targetSuratAyat: '',
    syncToRaport: true,
    targetUmmiJilid: 'Jilid 1',
    targetUmmiPage: 40,
    targetUmmiSuratAyat: 'Al-Baqarah : 1-141',
    deadline: '2026-09-30',
    notes: ''
  });

  // Handle Sync Standar Otomatis
  const handleGenerateDefaultTargets = () => {
    setIsSyncing(true);
    try {
      const res = storageService.generateDefaultTermTargets();
      setSyncFeedback(res.message);
      onRefreshData();
      setTimeout(() => setSyncFeedback(null), 6000);
    } catch (err: any) {
      console.error(err);
      setSyncFeedback('Terjadi kesalahan saat menyinkronkan target standar.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Open modal prefilled for a student
  const handleOpenEditTarget = (studentId: string, category: TargetCategory, term: TermName) => {
    const std = students.find(s => s.id === studentId);
    const existing = targets.find(t => 
      t.studentId === studentId && 
      (t.category === category || (!t.category && category === 'Hafalan')) && 
      (t.term === term || (t.targetType === 'Term' && t.period?.includes(term)))
    );

    const stdStandard = std ? getStudentStandardTermTarget(std, term, category, classes) : null;
    const defaultSurat = std && isClass7Bto7E(std, classes) && term === 'Term 1' ? 'Al-Kautsar : 3' : '';

    setModalCategory(category);
    setTargetFormData({
      id: existing?.id,
      studentId,
      category,
      term,
      targetType: 'Term',
      targetJuz: existing?.targetJuz ?? (stdStandard?.targetNumber || 0.5),
      targetSuratAyat: existing?.targetSuratAyat ?? defaultSurat,
      targetUmmiJilid: existing?.targetUmmiJilid || stdStandard?.targetJilid || 'Jilid 1',
      targetUmmiPage: existing?.targetUmmiPage || stdStandard?.targetPage || 40,
      targetUmmiSuratAyat: existing?.targetUmmiSuratAyat || stdStandard?.targetSuratAyat || 'Al-Baqarah : 1-141',
      deadline: existing?.deadline || stdStandard?.deadline || '2026-09-30',
      notes: existing?.notes || ''
    });
    setShowTargetModal(true);
  };

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const std = students.find(s => s.id === targetFormData.studentId);
    if (!std) return;

    if (targetFormData.category === 'Hafalan') {
      const achievedJuz = std.totalJuzHafal || 0;
      const evalRes = evaluateHafalanTerm(achievedJuz, targetFormData.targetJuz);
      const cleanSuratAyat = (targetFormData.targetSuratAyat || '').trim();
      
      const item: TargetProgress = {
        id: targetFormData.id || `tgt-hfl-${std.id}-${targetFormData.term.toLowerCase().replace(' ', '')}`,
        studentId: std.id,
        category: 'Hafalan',
        targetType: targetFormData.targetType,
        term: targetFormData.term,
        academicYear: '2026/2027',
        period: `${targetFormData.term} (${targetFormData.term === 'Term 1' ? 'Juli - Sep' : targetFormData.term === 'Term 2' ? 'Okt - Des' : targetFormData.term === 'Term 3' ? 'Jan - Mar' : 'Apr - Jun'} 2026/2027)`,
        targetJuz: Number(targetFormData.targetJuz),
        targetSuratAyat: cleanSuratAyat || undefined,
        achievedJuz,
        currentAchievement: achievedJuz,
        remainingJuz: evalRes.remainingJuz,
        percentage: evalRes.percentage,
        status: evalRes.status,
        deadline: targetFormData.deadline,
        notes: targetFormData.notes
      };
      storageService.saveTarget(item);

      if (cleanSuratAyat && targetFormData.term === 'Term 1') {
        storageService.saveStudentsBulk([{
          ...std,
          raportTargetHafalan: cleanSuratAyat,
          targetSuratAyat: cleanSuratAyat
        }]);
      }
    } else {
      // Ummi target
      const currentJilid = std.currentUmmiJilid || 'Jilid 1';
      const currentPage = std.currentUmmiPage || 1;
      const evalRes = evaluateUmmiTerm(currentJilid, currentPage, targetFormData.targetUmmiJilid, targetFormData.targetUmmiPage);
      const isTargetAlQuran = isUmmiAlQuranLevel(targetFormData.targetUmmiJilid);
      const isCurAlQuran = isUmmiAlQuranLevel(currentJilid);

      const item: TargetProgress = {
        id: targetFormData.id || `tgt-ummi-${std.id}-${targetFormData.term.toLowerCase().replace(' ', '')}`,
        studentId: std.id,
        category: 'Ummi',
        targetType: targetFormData.targetType,
        term: targetFormData.term,
        academicYear: '2026/2027',
        period: `${targetFormData.term} (${targetFormData.term === 'Term 1' ? 'Juli - Sep' : targetFormData.term === 'Term 2' ? 'Okt - Des' : targetFormData.term === 'Term 3' ? 'Jan - Mar' : 'Apr - Jun'} 2026/2027)`,
        targetJuz: 0,
        targetUmmiJilid: targetFormData.targetUmmiJilid,
        targetUmmiPage: Number(targetFormData.targetUmmiPage),
        targetUmmiSuratAyat: isTargetAlQuran ? (targetFormData.targetUmmiSuratAyat || 'Al-Baqarah : 1-141') : undefined,
        achievedUmmiJilid: currentJilid,
        achievedUmmiPage: currentPage,
        achievedUmmiSuratAyat: isCurAlQuran ? getStudentUmmiSurahAyah(std) : undefined,
        remainingJuz: 0,
        percentage: evalRes.percentage,
        status: evalRes.status,
        ummiStatus: evalRes.status,
        ummiPercentage: evalRes.percentage,
        deadline: targetFormData.deadline,
        notes: targetFormData.notes
      };
      storageService.saveTarget(item);
    }

    setShowTargetModal(false);
    onRefreshData();
  };

  // Build Target Lookup Maps
  const { hafalanTargetMap, ummiTargetMap } = useMemo(() => {
    const hMap = new Map<string, TargetProgress>();
    const uMap = new Map<string, TargetProgress>();

    for (const t of targets) {
      const termKey = t.term || (t.period?.includes('Term 1') ? 'Term 1' : t.period?.includes('Term 2') ? 'Term 2' : t.period?.includes('Term 3') ? 'Term 3' : t.period?.includes('Term 4') ? 'Term 4' : 'Tahunan');
      const cat = t.category || (t.targetUmmiJilid ? 'Ummi' : 'Hafalan');

      if (cat === 'Ummi') {
        uMap.set(`${t.studentId}_${termKey}`, t);
      } else {
        hMap.set(`${t.studentId}_${termKey}`, t);
      }
    }
    return { hafalanTargetMap: hMap, ummiTargetMap: uMap };
  }, [targets]);

  // Active Term Information
  const activeTermDef = useMemo(() => {
    if (selectedTerm === 'all') return null;
    return TERM_DEFINITIONS.find(t => t.term === selectedTerm) || TERM_DEFINITIONS[0];
  }, [selectedTerm]);

  // Smooth Tab Switch Handler to prevent blank view or conflicting filters
  const handleTabSwitch = (tab: 'hafalan' | 'ummi' | 'kurikulum') => {
    setActiveTab(tab);
    setStatusFilter('all');
    if (tab === 'ummi' && selectedClassFilter !== 'all') {
      const cls = classes.find(c => c.id === selectedClassFilter);
      if (cls && !isGrade7Class(cls)) {
        setSelectedClassFilter('all');
      }
    }
  };

  // Classes applicable for the current tab
  const availableClassesForTab = useMemo(() => {
    if (activeTab === 'ummi') {
      return classes.filter(c => isGrade7Class(c));
    }
    return classes;
  }, [classes, activeTab]);

  // Helper to map student to target evaluation
  const mapStudentToTarget = useCallback((std: Student, currentTermKey: TermName) => {
    if (activeTab === 'ummi') {
      // Target Ummi
      const storedTarget = ummiTargetMap.get(`${std.id}_${currentTermKey}`);
      const standard = getStudentStandardTermTarget(std, currentTermKey, 'Ummi');
      const curJilid = std.currentUmmiJilid || 'Jilid 1';
      const curPage = std.currentUmmiPage || 1;
      const isOldAutoJilid3 = currentTermKey === 'Term 1' && curJilid === 'Jilid 3' && storedTarget?.targetUmmiJilid === 'Al-Qur\'an' && (storedTarget?.notes || '').startsWith('Target Term 1: Pemantapan tilawah');
      const tgtJilid = (isOldAutoJilid3 ? standard.targetJilid : storedTarget?.targetUmmiJilid) || standard.targetJilid || 'Jilid 1';
      const tgtPage = (isOldAutoJilid3 ? standard.targetPage : storedTarget?.targetUmmiPage) || standard.targetPage || 40;
      const tgtSuratAyat = storedTarget?.targetUmmiSuratAyat || standard.targetSuratAyat || 'Al-Baqarah : 1-141';
      const evalRes = evaluateUmmiTerm(curJilid, curPage, tgtJilid, tgtPage);

      const target: TargetProgress = {
        ...(storedTarget || {}),
        id: storedTarget?.id || `temp-ummi-${std.id}-${currentTermKey}`,
        studentId: std.id,
        category: 'Ummi',
        targetType: 'Term',
        term: currentTermKey,
        academicYear: '2026/2027',
        targetJuz: 0,
        targetUmmiJilid: tgtJilid,
        targetUmmiPage: tgtPage,
        targetUmmiSuratAyat: isUmmiAlQuranLevel(tgtJilid) ? tgtSuratAyat : undefined,
        achievedUmmiJilid: curJilid,
        achievedUmmiPage: curPage,
        achievedUmmiSuratAyat: isUmmiAlQuranLevel(curJilid) ? getStudentUmmiSurahAyah(std) : undefined,
        remainingJuz: 0,
        percentage: evalRes.percentage,
        status: evalRes.status,
        deadline: storedTarget?.deadline || standard.deadline,
        notes: storedTarget?.notes || `${standard.notes} (${evalRes.summary})`
      };

      return {
        student: std,
        target,
        evalRes
      };
    } else {
      // Target Hafalan
      const storedTarget = hafalanTargetMap.get(`${std.id}_${currentTermKey}`);
      const standard = getStudentStandardTermTarget(std, currentTermKey, 'Hafalan');
      const achievedJuz = std.totalJuzHafal || 0;
      const tgtJuz = storedTarget?.targetJuz || standard.targetNumber || 1;
      const evalRes = evaluateHafalanTerm(achievedJuz, tgtJuz);

      const target: TargetProgress = {
        ...(storedTarget || {}),
        id: storedTarget?.id || `temp-hfl-${std.id}-${currentTermKey}`,
        studentId: std.id,
        category: 'Hafalan',
        targetType: 'Term',
        term: currentTermKey,
        academicYear: '2026/2027',
        targetJuz: tgtJuz,
        achievedJuz,
        remainingJuz: evalRes.remainingJuz,
        percentage: evalRes.percentage,
        status: evalRes.status,
        deadline: storedTarget?.deadline || standard.deadline,
        notes: storedTarget?.notes || standard.notes
      };

      return {
        student: std,
        target,
        evalRes
      };
    }
  }, [activeTab, ummiTargetMap, hafalanTargetMap]);

  // Filter and Enrich Student List per Class
  const enrichedClassList = useMemo(() => {
    const activeClasses = availableClassesForTab.length > 0 ? availableClassesForTab : classes;

    return activeClasses
      .filter(c => selectedClassFilter === 'all' || c.id === selectedClassFilter)
      .map(cls => {
        // Santri yang memenuhi kriteria program / rombel
        let eligibleStudents = students
          .filter(s => s.classId === cls.id)
          .filter(s => {
            if (activeTab === 'ummi') {
              return isUmmiEnrolledStudent(s, classes);
            }
            return true;
          });

        if (selectedHalaqahFilter !== 'all') {
          eligibleStudents = filterStudentsByHalaqah(eligibleStudents, selectedHalaqahFilter, currentTeacher?.id, activeHalaqahGroups, activeTeachers);
        }

        const mappedStudents = eligibleStudents
          .filter(s => {
            if (!searchTerm) return true;
            const term = searchTerm.toLowerCase();
            return s.name.toLowerCase().includes(term) || (s.nis || '').toLowerCase().includes(term);
          })
          .map(std => {
            const currentTermKey = selectedTerm === 'all' ? 'Term 1' : selectedTerm;
            return mapStudentToTarget(std, currentTermKey);
          });

        const totalInClass = mappedStudents.length;
        const onTrackInClass = mappedStudents.filter(item => item.target.status === 'on-track').length;
        const needsAttentionInClass = mappedStudents.filter(item => item.target.status === 'needs-attention').length;
        const behindInClass = mappedStudents.filter(item => item.target.status === 'behind').length;
        const avgPercentage = totalInClass > 0 
          ? Math.round(mappedStudents.reduce((sum, item) => sum + (item.target.percentage || 0), 0) / totalInClass) 
          : 0;

        const filteredStudents = mappedStudents.filter(item => {
          if (statusFilter !== 'all' && item.target.status !== statusFilter) return false;
          return true;
        });

        return {
          ...cls,
          allStudentsInClass: mappedStudents,
          studentsWithTarget: filteredStudents,
          stats: {
            total: totalInClass,
            onTrack: onTrackInClass,
            needsAttention: needsAttentionInClass,
            behind: behindInClass,
            avgPercentage
          }
        };
      });
  }, [classes, availableClassesForTab, students, selectedClassFilter, selectedHalaqahFilter, currentTeacher, activeHalaqahGroups, activeTeachers, searchTerm, activeTab, selectedTerm, mapStudentToTarget, statusFilter]);

  // Filter and Enrich Student List per Halaqah
  const enrichedHalaqahList = useMemo(() => {
    let eligibleStudents = students.filter(s => {
      if (activeTab === 'ummi') {
        return isUmmiEnrolledStudent(s, classes);
      }
      return true;
    });

    if (selectedClassFilter !== 'all') {
      eligibleStudents = eligibleStudents.filter(s => s.classId === selectedClassFilter);
    }

    if (selectedHalaqahFilter !== 'all') {
      eligibleStudents = filterStudentsByHalaqah(eligibleStudents, selectedHalaqahFilter, currentTeacher?.id, activeHalaqahGroups, activeTeachers);
    }

    const grouped = groupStudentsByHalaqah(
      eligibleStudents, 
      activeHalaqahGroups, 
      activeTeachers, 
      selectedHalaqahFilter, 
      currentTeacher?.id
    );

    const currentTermKey = selectedTerm === 'all' ? 'Term 1' : selectedTerm;

    return grouped.map(group => {
      const mappedStudents = group.students
        .filter(s => {
          if (!searchTerm) return true;
          const term = searchTerm.toLowerCase();
          return s.name.toLowerCase().includes(term) || (s.nis || '').toLowerCase().includes(term);
        })
        .map(std => mapStudentToTarget(std, currentTermKey));

      const totalInGroup = mappedStudents.length;
      const onTrackInGroup = mappedStudents.filter(item => item.target.status === 'on-track').length;
      const needsAttentionInGroup = mappedStudents.filter(item => item.target.status === 'needs-attention').length;
      const behindInGroup = mappedStudents.filter(item => item.target.status === 'behind').length;
      const avgPercentage = totalInGroup > 0 
        ? Math.round(mappedStudents.reduce((sum, item) => sum + (item.target.percentage || 0), 0) / totalInGroup) 
        : 0;

      const filteredStudents = mappedStudents.filter(item => {
        if (statusFilter !== 'all' && item.target.status !== statusFilter) return false;
        return true;
      });

      return {
        ...group,
        allStudentsInGroup: mappedStudents,
        studentsWithTarget: filteredStudents,
        stats: {
          total: totalInGroup,
          onTrack: onTrackInGroup,
          needsAttention: needsAttentionInGroup,
          behind: behindInGroup,
          avgPercentage
        }
      };
    });
  }, [students, classes, activeTab, selectedClassFilter, selectedHalaqahFilter, currentTeacher, activeHalaqahGroups, activeTeachers, searchTerm, selectedTerm, mapStudentToTarget, statusFilter]);

  // Global KPI Calculations (calculated before statusFilter so numbers stay stable when clicking badges)
  const allTabStudents = useMemo(() => {
    const rawList = viewGroupingMode === 'halaqah'
      ? enrichedHalaqahList.flatMap(g => g.allStudentsInGroup || g.studentsWithTarget)
      : enrichedClassList.flatMap(c => c.allStudentsInClass || c.studentsWithTarget);

    // Pastikan setiap santri dihitung tepat 1 kali (deduplikasi ketat)
    const uniqueMap = new Map<string, typeof rawList[0]>();
    rawList.forEach(item => {
      if (item && item.student && !uniqueMap.has(item.student.id)) {
        uniqueMap.set(item.student.id, item);
      }
    });
    return Array.from(uniqueMap.values());
  }, [viewGroupingMode, enrichedHalaqahList, enrichedClassList]);

  const allFilteredStudents = useMemo(() => {
    const rawList = viewGroupingMode === 'halaqah'
      ? enrichedHalaqahList.flatMap(g => g.studentsWithTarget)
      : enrichedClassList.flatMap(c => c.studentsWithTarget);

    const uniqueMap = new Map<string, typeof rawList[0]>();
    rawList.forEach(item => {
      if (item && item.student && !uniqueMap.has(item.student.id)) {
        uniqueMap.set(item.student.id, item);
      }
    });
    return Array.from(uniqueMap.values());
  }, [viewGroupingMode, enrichedHalaqahList, enrichedClassList]);

  const globalStats = useMemo(() => {
    const total = allTabStudents.length;
    const onTrack = allTabStudents.filter(s => s.target.status === 'on-track').length;
    const needsAttention = allTabStudents.filter(s => s.target.status === 'needs-attention').length;
    const behind = allTabStudents.filter(s => s.target.status === 'behind').length;
    const avgPct = total > 0 ? Math.round(allTabStudents.reduce((sum, s) => sum + (s.target.percentage || 0), 0) / total) : 0;
    return { total, onTrack, needsAttention, behind, avgPct };
  }, [allTabStudents]);

  // Students belonging to the currently selected class inside the Bulk Update Modal
  const bulkClassStudentsWithTarget = useMemo(() => {
    const activeTermKey = bulkFormData.term || (selectedTerm === 'all' ? 'Term 1' : selectedTerm);
    const targetClsId = bulkClassId || (selectedClassFilter !== 'all' ? selectedClassFilter : (availableClassesForTab[0]?.id || classes[0]?.id || ''));
    const eligible = students
      .filter(s => !targetClsId || s.classId === targetClsId)
      .filter(s => {
        if (bulkFormData.category === 'Ummi') {
          return isUmmiEnrolledStudent(s, classes);
        }
        return true;
      });

    return eligible.map(std => {
      const storedHfl = hafalanTargetMap.get(`${std.id}_${activeTermKey}`);
      const storedUmmi = ummiTargetMap.get(`${std.id}_${activeTermKey}`);
      const stdStandard = getStudentStandardTermTarget(std, activeTermKey, bulkFormData.category, classes);
      const currentTargetJuz = storedHfl?.targetJuz ?? stdStandard.targetNumber;
      const currentTargetSurat = storedHfl?.targetSuratAyat || (isClass7Bto7E(std, classes) && activeTermKey === 'Term 1' ? 'Al-Kautsar : 3' : '');
      const evalHfl = evaluateHafalanTerm(std.totalJuzHafal || 0, currentTargetJuz);

      const effUmmiTargetJilid = storedUmmi?.targetUmmiJilid || stdStandard.targetJilid || 'Jilid 1';
      const effUmmiTargetStr = isUmmiAlQuranLevel(effUmmiTargetJilid)
        ? `${effUmmiTargetJilid} (${storedUmmi?.targetUmmiSuratAyat || stdStandard.targetSuratAyat || 'Al-Baqarah : 1-141'})`
        : `${effUmmiTargetJilid} (Hal ${storedUmmi?.targetUmmiPage || stdStandard.targetPage || 40})`;

      return {
        student: std,
        currentTargetJuz,
        currentTargetSurat,
        currentUmmiTarget: effUmmiTargetStr,
        status: bulkFormData.category === 'Ummi' ? (storedUmmi?.status || 'on-track') : (storedHfl?.status || evalHfl.status)
      };
    });
  }, [bulkClassId, selectedClassFilter, availableClassesForTab, classes, students, bulkFormData.category, bulkFormData.term, selectedTerm, hafalanTargetMap, ummiTargetMap]);

  const filteredBulkClassStudents = useMemo(() => {
    if (!bulkSearchQuery.trim()) return bulkClassStudentsWithTarget;
    const q = bulkSearchQuery.toLowerCase().trim();
    return bulkClassStudentsWithTarget.filter(item =>
      item.student.name.toLowerCase().includes(q) ||
      (item.student.nis || '').toLowerCase().includes(q) ||
      (item.student.program || '').toLowerCase().includes(q)
    );
  }, [bulkClassStudentsWithTarget, bulkSearchQuery]);

  // Open Bulk Target Modal (optionally pre-selecting a class or specific checked students)
  const handleOpenBulkModal = (classIdOption?: string, preselectedIds?: string[]) => {
    const activeTermKey: TermName = selectedTerm === 'all' ? 'Term 1' : selectedTerm;
    const cat: TargetCategory = activeTab === 'ummi' ? 'Ummi' : 'Hafalan';
    const defaultClsId =
      classIdOption ||
      (preselectedIds && preselectedIds.length > 0
        ? students.find(s => s.id === preselectedIds[0])?.classId
        : undefined) ||
      (selectedClassFilter !== 'all' ? selectedClassFilter : undefined) ||
      availableClassesForTab[0]?.id ||
      classes[0]?.id ||
      '';

    const clsObj = classes.find(c => c.id === defaultClsId);
    const is7Bto7EClass = clsObj ? ['7b', '7c', '7d', '7e'].includes(clsObj.name.toLowerCase().trim()) : false;
    const termDef = TERM_DEFINITIONS.find(t => t.term === activeTermKey) || TERM_DEFINITIONS[0];

    const classStudents = students
      .filter(s => s.classId === defaultClsId)
      .filter(s => (cat === 'Ummi' ? isUmmiEnrolledStudent(s, classes) : true));

    const initialCheckedIds =
      preselectedIds && preselectedIds.length > 0
        ? preselectedIds
        : classStudents.map(s => s.id);

    setBulkClassId(defaultClsId);
    setBulkSearchQuery('');
    setBulkSelectedStudentIds(initialCheckedIds);
    setBulkFormData({
      category: cat,
      term: activeTermKey,
      targetType: 'Term',
      targetJuz: 0.5,
      targetSuratAyat: is7Bto7EClass && activeTermKey === 'Term 1' ? 'Al-Kautsar : 3' : '',
      syncToRaport: true,
      targetUmmiJilid: 'Jilid 1',
      targetUmmiPage: 40,
      targetUmmiSuratAyat: 'Al-Baqarah : 1-141',
      deadline: termDef.defaultDeadline,
      notes: ''
    });
    setShowBulkModal(true);
  };

  // Handle changing class inside the Bulk Modal
  const handleBulkClassChange = (newClassId: string) => {
    setBulkClassId(newClassId);
    setBulkSearchQuery('');
    const clsObj = classes.find(c => c.id === newClassId);
    const is7Bto7EClass = clsObj ? ['7b', '7c', '7d', '7e'].includes(clsObj.name.toLowerCase().trim()) : false;
    const classStudents = students
      .filter(s => s.classId === newClassId)
      .filter(s => (bulkFormData.category === 'Ummi' ? isUmmiEnrolledStudent(s, classes) : true));

    setBulkSelectedStudentIds(classStudents.map(s => s.id));
    setBulkFormData(prev => ({
      ...prev,
      targetSuratAyat: is7Bto7EClass && prev.term === 'Term 1' ? 'Al-Kautsar : 3' : prev.targetSuratAyat
    }));
  };

  // Toggle single student checkbox inside Bulk Modal
  const toggleBulkStudentSelection = (studentId: string) => {
    setBulkSelectedStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  // Toggle single student checkbox inside main table
  const toggleTableStudentSelection = (studentId: string) => {
    setSelectedTableStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  // Save Bulk Target Update for all selected students
  const handleSaveBulkTargets = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkSelectedStudentIds.length === 0) return;

    const selectedStudentsList = students.filter(s => bulkSelectedStudentIds.includes(s.id));
    if (selectedStudentsList.length === 0) return;

    const bulkTargetsToSave: TargetProgress[] = [];
    const studentsToUpdateRaport: Student[] = [];
    const cleanSuratAyat = (bulkFormData.targetSuratAyat || '').trim();
    const periodLabel = `${bulkFormData.term} (${
      bulkFormData.term === 'Term 1'
        ? 'Juli - Sep'
        : bulkFormData.term === 'Term 2'
        ? 'Okt - Des'
        : bulkFormData.term === 'Term 3'
        ? 'Jan - Mar'
        : 'Apr - Jun'
    } 2026/2027)`;

    for (const std of selectedStudentsList) {
      if (bulkFormData.category === 'Hafalan') {
        const achievedJuz = std.totalJuzHafal || 0;
        const evalRes = evaluateHafalanTerm(achievedJuz, Number(bulkFormData.targetJuz));
        const existing = hafalanTargetMap.get(`${std.id}_${bulkFormData.term}`);

        bulkTargetsToSave.push({
          id: existing?.id || `tgt-hfl-${std.id}-${bulkFormData.term.toLowerCase().replace(' ', '')}`,
          studentId: std.id,
          category: 'Hafalan',
          targetType: bulkFormData.targetType,
          term: bulkFormData.term,
          academicYear: '2026/2027',
          period: periodLabel,
          targetJuz: Number(bulkFormData.targetJuz),
          targetSuratAyat: cleanSuratAyat || undefined,
          achievedJuz,
          currentAchievement: achievedJuz,
          remainingJuz: evalRes.remainingJuz,
          percentage: evalRes.percentage,
          status: evalRes.status,
          deadline: bulkFormData.deadline,
          notes:
            bulkFormData.notes ||
            (cleanSuratAyat
              ? `Target ${bulkFormData.term}: ${cleanSuratAyat} (${bulkFormData.targetJuz} Juz)`
              : `Target ${bulkFormData.term}: ${bulkFormData.targetJuz} Juz`)
        });

        if (bulkFormData.syncToRaport && cleanSuratAyat) {
          studentsToUpdateRaport.push({
            ...std,
            raportTargetHafalan: cleanSuratAyat,
            targetSuratAyat: cleanSuratAyat
          });
        }
      } else {
        const currentJilid = std.currentUmmiJilid || 'Jilid 1';
        const currentPage = std.currentUmmiPage || 1;
        const evalRes = evaluateUmmiTerm(
          currentJilid,
          currentPage,
          bulkFormData.targetUmmiJilid,
          Number(bulkFormData.targetUmmiPage)
        );
        const existing = ummiTargetMap.get(`${std.id}_${bulkFormData.term}`);
        const isBulkTargetAlQuran = isUmmiAlQuranLevel(bulkFormData.targetUmmiJilid);
        const bulkSuratAyat = (bulkFormData.targetUmmiSuratAyat || '').trim() || 'Al-Baqarah : 1-141';

        bulkTargetsToSave.push({
          id: existing?.id || `tgt-ummi-${std.id}-${bulkFormData.term.toLowerCase().replace(' ', '')}`,
          studentId: std.id,
          category: 'Ummi',
          targetType: bulkFormData.targetType,
          term: bulkFormData.term,
          academicYear: '2026/2027',
          period: periodLabel,
          targetJuz: 0,
          targetUmmiJilid: bulkFormData.targetUmmiJilid,
          targetUmmiPage: Number(bulkFormData.targetUmmiPage),
          targetUmmiSuratAyat: isBulkTargetAlQuran ? bulkSuratAyat : undefined,
          achievedUmmiJilid: currentJilid,
          achievedUmmiPage: currentPage,
          achievedUmmiSuratAyat: isUmmiAlQuranLevel(currentJilid) ? getStudentUmmiSurahAyah(std) : undefined,
          remainingJuz: 0,
          percentage: evalRes.percentage,
          status: evalRes.status,
          ummiStatus: evalRes.status,
          ummiPercentage: evalRes.percentage,
          deadline: bulkFormData.deadline,
          notes:
            bulkFormData.notes ||
            (isBulkTargetAlQuran
              ? `Target ${bulkFormData.term}: ${bulkFormData.targetUmmiJilid} (${bulkSuratAyat})`
              : `Target ${bulkFormData.term}: ${bulkFormData.targetUmmiJilid} Hal ${bulkFormData.targetUmmiPage}`)
        });
      }
    }

    storageService.saveTargetsBulk(bulkTargetsToSave);
    if (studentsToUpdateRaport.length > 0) {
      storageService.saveStudentsBulk(studentsToUpdateRaport);
    }

    const selectedClassObj = classes.find(c => c.id === bulkClassId);
    const classLabel = selectedClassObj ? `Kelas ${selectedClassObj.name}` : 'terpilih';
    const targetDesc =
      bulkFormData.category === 'Hafalan'
        ? cleanSuratAyat
          ? `${cleanSuratAyat} (${bulkFormData.targetJuz} Juz)`
          : `${bulkFormData.targetJuz} Juz`
        : isUmmiAlQuranLevel(bulkFormData.targetUmmiJilid)
        ? `${bulkFormData.targetUmmiJilid} (${bulkFormData.targetUmmiSuratAyat || 'Al-Baqarah : 1-141'})`
        : `${bulkFormData.targetUmmiJilid} Hal ${bulkFormData.targetUmmiPage}`;

    setSyncFeedback(
      `Berhasil memperbarui target ${bulkFormData.category} (${bulkFormData.term}: ${targetDesc}) secara massal untuk ${bulkTargetsToSave.length} santri ${classLabel}!`
    );
    setTimeout(() => setSyncFeedback(null), 6000);
    setShowBulkModal(false);
    setSelectedTableStudentIds([]);
    onRefreshData();
  };

  const renderStudentTable = (studentsWithTarget: any[], contextClassId?: string) => {
    const tableStudentIds = studentsWithTarget.map(item => item.student.id);
    const allSelectedInTable =
      tableStudentIds.length > 0 && tableStudentIds.every(id => selectedTableStudentIds.includes(id));
    const someSelectedInTable =
      tableStudentIds.some(id => selectedTableStudentIds.includes(id)) && !allSelectedInTable;

    const handleToggleAllInTable = () => {
      if (allSelectedInTable) {
        setSelectedTableStudentIds(prev => prev.filter(id => !tableStudentIds.includes(id)));
      } else {
        setSelectedTableStudentIds(prev => Array.from(new Set([...prev, ...tableStudentIds])));
      }
    };

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
              {userRole !== 'wali' && (
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={allSelectedInTable}
                    ref={el => {
                      if (el) el.indeterminate = someSelectedInTable;
                    }}
                    onChange={handleToggleAllInTable}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-[#D4AF37] focus:ring-[#D4AF37] cursor-pointer accent-slate-900"
                    title="Pilih semua santri di tabel ini"
                  />
                </th>
              )}
              <th className="py-3 px-3.5 w-10 text-center">No</th>
              <th className="py-3 px-3.5">Santri</th>
              <th className="py-3 px-3.5">Program / Jenjang</th>
              <th className="py-3 px-3.5">
                {activeTab === 'ummi' ? 'Target Ummi Term' : 'Target Hafalan Term'}
              </th>
              <th className="py-3 px-3.5">Capaian Riil Saat Ini</th>
              <th className="py-3 px-3.5 w-52">Progress Ketercapaian</th>
              <th className="py-3 px-3.5 text-center">Status</th>
              {userRole !== 'wali' && <th className="py-3 px-3.5 text-center">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {studentsWithTarget.length === 0 ? (
              <tr>
                <td colSpan={userRole !== 'wali' ? 9 : 7} className="py-8 text-center text-slate-400">
                  Tidak ada data santri yang cocok dengan filter di kelompok ini.
                </td>
              </tr>
            ) : (
              studentsWithTarget.map((item, idx) => {
                const { student, target } = item;
                const isUmmi = activeTab === 'ummi';
                const isRowSelected = selectedTableStudentIds.includes(student.id);

                return (
                  <tr
                    key={student.id}
                    className={`transition ${
                      isRowSelected ? 'bg-amber-50/60 hover:bg-amber-50/90' : 'hover:bg-slate-50/90'
                    }`}
                  >
                    {/* Checkbox */}
                    {userRole !== 'wali' && (
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          onChange={() => toggleTableStudentSelection(student.id)}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-[#D4AF37] focus:ring-[#D4AF37] cursor-pointer accent-slate-900"
                        />
                      </td>
                    )}

                    {/* No */}
                    <td className="py-3 px-3.5 text-center text-slate-400 font-mono font-medium">
                      {idx + 1}
                    </td>

                    {/* Santri */}
                    <td className="py-3 px-3.5">
                      <div 
                        onClick={() => onOpenStudentDetail(student.id)}
                        className="flex items-center gap-2.5 cursor-pointer hover:text-[#D4AF37] transition group"
                      >
                        <AvatarBadge
                          name={student.name}
                          photoUrl={student.photo}
                          gender={student.gender}
                          role="santri"
                          size="sm"
                          className="shrink-0"
                        />
                        <div>
                          <span className="font-bold text-slate-900 group-hover:text-[#D4AF37] block">
                            {student.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            NIS: {student.nis || '-'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Program */}
                    <td className="py-3 px-3.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {student.program || 'Reguler Tahfizh'}
                      </span>
                    </td>

                    {/* Target Term */}
                    <td className="py-3 px-3.5 font-bold">
                      {isUmmi ? (
                        <div className="space-y-0.5">
                          <span className="text-emerald-800 font-black">
                            {target.targetUmmiJilid || 'Jilid 1'}{' '}
                            {isUmmiAlQuranLevel(target.targetUmmiJilid)
                              ? `(${target.targetUmmiSuratAyat || 'Al-Baqarah : 1-141'})`
                              : target.targetUmmiPage
                              ? `(Hal ${target.targetUmmiPage})`
                              : ''}
                          </span>
                          <div className="text-[10px] text-slate-500 font-normal">
                            {target.term || selectedTerm} • DL: {target.deadline || '30 Sep 2026'}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="text-slate-900 font-black">
                            {target.targetSuratAyat
                              ? `${target.targetSuratAyat} (${target.targetJuz} Juz)`
                              : isClass7Bto7E(student, classes) &&
                                (target.term === 'Term 1' || selectedTerm === 'Term 1') &&
                                (!target.id || target.id.startsWith('temp-') || target.targetJuz === 0.5)
                              ? 'Al-Kautsar : 3'
                              : `${target.targetJuz} Juz`}
                          </span>
                          <div className="text-[10px] text-slate-500 font-normal">
                            {target.term || selectedTerm} • DL: {target.deadline || '30 Sep 2026'}
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Capaian Riil */}
                    <td className="py-3 px-3.5">
                      {isUmmi ? (
                        <div>
                          <span className="font-extrabold text-slate-800">
                            {student.currentUmmiJilid || 'Jilid 1'}
                          </span>
                          <span className={`text-[11px] ml-1 ${isUmmiAlQuranLevel(student.currentUmmiJilid) ? 'text-emerald-700 font-semibold' : 'text-slate-500'}`}>
                            {isUmmiAlQuranLevel(student.currentUmmiJilid)
                              ? `— ${getStudentUmmiSurahAyah(student)}`
                              : `Hal ${student.currentUmmiPage || 1}`}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="font-extrabold text-slate-800">
                            {student.totalJuzHafal || 0} Juz
                          </span>
                          <span className="text-[10px] text-slate-400 block font-normal">
                            Sisa: {target.remainingJuz} Juz
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Progress Ketercapaian */}
                    <td className="py-3 px-3.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold">
                          <span className="text-slate-600">
                            {target.percentage}%
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {isUmmi ? (target.percentage >= 100 ? 'Tuntas Target' : `${target.percentage}% tuntas`) : `${student.totalJuzHafal || 0}/${target.targetJuz} Juz`}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              target.percentage >= 100 ? 'bg-emerald-500' :
                              target.percentage >= 70 ? 'bg-emerald-400' :
                              target.percentage >= 40 ? 'bg-[#D4AF37]' : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, target.percentage)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3.5 text-center">
                      {target.status === 'on-track' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Sesuai Target
                        </span>
                      ) : target.status === 'needs-attention' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-900">
                          <TrendingUp className="w-3 h-3 text-[#D4AF37]" />
                          Perlu Dorongan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          Tertinggal
                        </span>
                      )}
                    </td>

                    {/* Aksi */}
                    {userRole !== 'wali' && (
                      <td className="py-3 px-3.5 text-center">
                        <button
                          onClick={() => handleOpenEditTarget(
                            student.id, 
                            isUmmi ? 'Ummi' : 'Hafalan', 
                            (selectedTerm === 'all' ? 'Term 1' : selectedTerm)
                          )}
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
                          title="Atur target individual santri ini"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-10">
      
      {/* Header & Title Section */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-100 text-[#D4AF37]">
              <Target className="w-5 h-5 text-amber-700" />
            </span>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Target UMMI & Hafalan per Term (3 Bulan)
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Monitoring capaian berkala triwulan SMP Islam Al Azhar 21 Solo Baru (Tahun Ajaran 2026/2027).
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {userRole !== 'wali' && (
            <>
              <button
                onClick={handleGenerateDefaultTargets}
                disabled={isSyncing}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs transition flex items-center gap-2 cursor-pointer shadow-2xs disabled:opacity-50"
                title="Membuat dan menyinkronkan target standar 4 Term untuk seluruh santri sesuai program dan jenjangnya"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Target Standar Term'}</span>
              </button>

              <button
                onClick={() => handleOpenBulkModal(selectedClassFilter !== 'all' ? selectedClassFilter : undefined, selectedTableStudentIds)}
                className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-amber-500 text-slate-950 font-black text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                title="Atur target hafalan untuk banyak santri sekaligus dalam satu kelas menggunakan daftar centang (checkbox)"
              >
                <ListChecks className="w-4 h-4 text-slate-950" />
                <span>
                  Atur Target Massal per Kelas
                  {selectedTableStudentIds.length > 0 ? ` (${selectedTableStudentIds.length} Dipilih)` : ''}
                </span>
              </button>

              <button
                onClick={() => {
                  setModalCategory(activeTab === 'ummi' ? 'Ummi' : 'Hafalan');
                  setShowTargetModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#D4AF37]" />
                <span>+ Atur Target Individual</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sync Feedback Toast */}
      {syncFeedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{syncFeedback}</span>
          </div>
          <button onClick={() => setSyncFeedback(null)} className="text-emerald-700 hover:text-emerald-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => handleTabSwitch('hafalan')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shrink-0 ${
            activeTab === 'hafalan'
              ? 'bg-[#1E293B] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BookOpen className={`w-4 h-4 ${activeTab === 'hafalan' ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
          <span>Target Hafalan Al-Qur'an per Term</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
            activeTab === 'hafalan' ? 'bg-amber-400/20 text-[#D4AF37]' : 'bg-slate-100 text-slate-500'
          }`}>
            Kelas 7, 8, 9
          </span>
        </button>

        <button
          onClick={() => handleTabSwitch('ummi')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shrink-0 ${
            activeTab === 'ummi'
              ? 'bg-[#1E293B] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BookMarked className={`w-4 h-4 ${activeTab === 'ummi' ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span>Target Metode UMMI per Term</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
            activeTab === 'ummi' ? 'bg-emerald-400/20 text-emerald-300' : 'bg-slate-100 text-slate-500'
          }`}>
            Khusus Kelas 7 (Jilid & Munaqosyah)
          </span>
        </button>

        <button
          onClick={() => handleTabSwitch('kurikulum')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition cursor-pointer shrink-0 ${
            activeTab === 'kurikulum'
              ? 'bg-[#1E293B] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className={`w-4 h-4 ${activeTab === 'kurikulum' ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
          <span>Matriks Standar Kurikulum 4 Term (SOP Acuan)</span>
        </button>
      </div>

      {/* Term Selector Bar (Triwulan 1 s/d 4) */}
      {activeTab !== 'kurikulum' && (
        <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-sm border border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Pilih Periode Term / 3 Bulan:
              </span>
            </div>
            {activeTermDef && (
              <span className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Tenggat Evaluasi: <strong>{activeTermDef.defaultDeadline}</strong>
              </span>
            )}
          </div>

          {/* 4 Term Buttons */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {TERM_DEFINITIONS.map(td => {
              const isSelected = selectedTerm === td.term;
              return (
                <button
                  key={td.term}
                  onClick={() => setSelectedTerm(td.term)}
                  className={`p-3 rounded-xl text-left transition cursor-pointer border relative overflow-hidden ${
                    isSelected
                      ? 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 border-[#D4AF37] text-white shadow-xs ring-1 ring-[#D4AF37]'
                      : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-black ${isSelected ? 'text-[#D4AF37]' : 'text-slate-200'}`}>
                      {td.term}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-black/40 text-slate-300 font-mono">
                      {td.monthsRange}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold mt-1 text-slate-100">
                    {td.months}
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-1 mt-1">
                    {td.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB KURIKULUM: Matriks Standar Target Term */}
      {activeTab === 'kurikulum' ? (
        <div className="space-y-6 animate-in fade-in">
          
          {/* Overview Banner */}
          <div className="p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl border border-slate-700 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-base font-bold text-white">
                Struktur Target Berkala Kurikulum UMMI & Tahfizh per Term (3 Bulan)
              </h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
              Pembagian 1 tahun ajaran menjadi 4 Term (Triwulan) menjamin pencapaian target santri terukur secara bertahap, mudah dievaluasi setiap 3 bulan bersama orang tua, dan mencegah keterlambatan materi di akhir tahun.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
              {TERM_DEFINITIONS.map(td => (
                <div key={td.term} className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#D4AF37] text-xs">{td.term}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{td.monthsRange}</span>
                  </div>
                  <div className="text-xs font-semibold text-white mt-1">{td.months}</div>
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug">{td.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Matriks Standar Hafalan Al-Qur'an */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-bold text-slate-900 text-sm">
                  1. Standar Acuan Target Hafalan Al-Qur'an (Tahfizh) per Term
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-medium">Berlaku untuk Kelas 7, 8, dan 9</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="py-3 px-4 w-44">Program & Target Tahunan</th>
                    <th className="py-3 px-4">Term 1 (Jul - Sep)</th>
                    <th className="py-3 px-4">Term 2 (Okt - Des)</th>
                    <th className="py-3 px-4">Term 3 (Jan - Mar)</th>
                    <th className="py-3 px-4">Term 4 (Apr - Jun)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {HAFALAN_TERM_STANDARDS.map((std, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition">
                      <td className="py-4 px-4 align-top font-bold text-slate-900">
                        <div className="text-xs text-slate-900">{std.program}</div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-black">
                          {std.annualTarget}
                        </span>
                      </td>
                      {std.terms.map(t => (
                        <td key={t.term} className="py-4 px-4 align-top space-y-1">
                          <div className="font-black text-[#8C7015] text-xs">
                            {t.targetValue}
                          </div>
                          <div className="text-slate-800 font-medium text-[11px] leading-snug">
                            {t.materialSummary}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-snug pt-1">
                            <em>Indikator:</em> {t.competencyIndicator}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matriks Standar Metode UMMI (Khusus Kelas 7) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-emerald-50/50 border-b border-emerald-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  2. Standar Acuan Target Metode UMMI per Term (Khusus Jenjang Kelas 7)
                </h3>
              </div>
              <span className="text-xs text-emerald-800 font-bold bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
                Target Tuntas 1 Tahun & Lulus Munaqosyah
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="py-3 px-4 w-52">Jalur Penempatan & Target 1 Tahun</th>
                    <th className="py-3 px-4">Term 1 (Jul - Sep)</th>
                    <th className="py-3 px-4">Term 2 (Okt - Des)</th>
                    <th className="py-3 px-4">Term 3 (Jan - Mar)</th>
                    <th className="py-3 px-4">Term 4 (Apr - Jun)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {UMMI_TERM_STANDARDS.map((std, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition">
                      <td className="py-4 px-4 align-top font-bold text-slate-900">
                        <div className="text-xs text-slate-900">{std.program}</div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-black">
                          {std.annualTarget}
                        </span>
                      </td>
                      {std.terms.map(t => (
                        <td key={t.term} className="py-4 px-4 align-top space-y-1">
                          <div className="font-black text-emerald-700 text-xs">
                            {t.targetValue}
                          </div>
                          <div className="text-slate-800 font-medium text-[11px] leading-snug">
                            {t.materialSummary}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-snug pt-1">
                            <em>Kelulusan:</em> {t.competencyIndicator}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      ) : (
        /* TAB HAFALAN ATAU UMMI: Live Dashboard Monitoring Santri */
        <div className="space-y-6">

          {/* Global KPI Summary Cards for Active Tab & Term */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Total Santri Dipantau
                </span>
                <GraduationCap className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-2xl font-black text-slate-800 mt-1.5">{globalStats.total} Santri</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {activeTab === 'ummi' ? 'Kelas 7 & Rombel Ummi' : 'Seluruh Rombel & Jenjang'}
              </p>
            </div>

            <div 
              onClick={() => setStatusFilter(statusFilter === 'on-track' ? 'all' : 'on-track')}
              className={`p-4 rounded-2xl border cursor-pointer transition shadow-xs ${
                statusFilter === 'on-track' 
                  ? 'bg-emerald-100/90 border-emerald-400 ring-2 ring-emerald-500' 
                  : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
                  🟢 Sesuai Target (&gt;=70%)
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-emerald-950 mt-1.5">{globalStats.onTrack} Santri</p>
              <p className="text-[10px] text-emerald-700 mt-0.5">Capaian tuntas dan stabil</p>
            </div>

            <div 
              onClick={() => setStatusFilter(statusFilter === 'needs-attention' ? 'all' : 'needs-attention')}
              className={`p-4 rounded-2xl border cursor-pointer transition shadow-xs ${
                statusFilter === 'needs-attention' 
                  ? 'bg-amber-100/90 border-[#D4AF37] ring-2 ring-[#D4AF37]' 
                  : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                  🟡 Perlu Dorongan (40-69%)
                </span>
                <TrendingUp className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <p className="text-2xl font-black text-amber-950 mt-1.5">{globalStats.needsAttention} Santri</p>
              <p className="text-[10px] text-[#8C7015] mt-0.5">Memerlukan akselerasi target</p>
            </div>

            <div 
              onClick={() => setStatusFilter(statusFilter === 'behind' ? 'all' : 'behind')}
              className={`p-4 rounded-2xl border cursor-pointer transition shadow-xs ${
                statusFilter === 'behind' 
                  ? 'bg-rose-100/90 border-rose-400 ring-2 ring-rose-500' 
                  : 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider">
                  🔴 Tertinggal (&lt;40%)
                </span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-2xl font-black text-rose-950 mt-1.5">{globalStats.behind} Santri</p>
              <p className="text-[10px] text-rose-700 mt-0.5">Butuh bimbingan intensif</p>
            </div>
          </div>

          {/* Halaqah Filter Bar */}
          <HalaqahFilterBar
            selectedHalaqahFilter={selectedHalaqahFilter}
            onHalaqahFilterChange={(val) => {
              setSelectedHalaqahFilter(val);
              if (val === 'my-halaqah' || val !== 'all') {
                setViewGroupingMode('halaqah');
              }
            }}
            viewGroupingMode={viewGroupingMode}
            onViewGroupingModeChange={setViewGroupingMode}
            halaqahGroups={activeHalaqahGroups}
            teachers={activeTeachers}
            currentUser={currentUser}
            totalFilteredCount={allFilteredStudents.length}
            showGroupingToggle={true}
          />

          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            
            {/* Class Pill Navigator */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Filter Kelas:
                </span>
                <button
                  onClick={() => setSelectedClassFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedClassFilter === 'all'
                      ? 'bg-[#1E293B] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Semua Kelas ({availableClassesForTab.length})
                </button>
                {availableClassesForTab.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClassFilter(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedClassFilter === c.id
                        ? 'bg-[#D4AF37] text-slate-950 font-black shadow-2xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Search and Secondary Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input 
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama santri atau NIS..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full py-2 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none font-semibold text-slate-700"
                >
                  <option value="all">Semua Status Ketercapaian</option>
                  <option value="on-track">🟢 Sesuai Target (&gt;= 70%)</option>
                  <option value="needs-attention">🟡 Perlu Didorong (40 - 69%)</option>
                  <option value="behind">🔴 Tertinggal (&lt; 40%)</option>
                </select>
              </div>
            </div>

          </div>

          {/* Active Checkbox Selection Action Banner */}
          {userRole !== 'wali' && selectedTableStudentIds.length > 0 && (
            <div className="p-3.5 bg-slate-900 text-white rounded-2xl border border-[#D4AF37] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#D4AF37] text-slate-950 flex items-center justify-center font-black text-xs">
                  {selectedTableStudentIds.length}
                </span>
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {selectedTableStudentIds.length} Santri Dipilih dari Tabel
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Klik tombol di samping untuk mengatur target hafalan / Ummi secara massal.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setSelectedTableStudentIds([])}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
                >
                  Reset Pilihan
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleOpenBulkModal(
                      selectedClassFilter !== 'all' ? selectedClassFilter : undefined,
                      selectedTableStudentIds
                    )
                  }
                  className="px-4 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <ListChecks className="w-4 h-4" />
                  <span>Atur Target Massal ({selectedTableStudentIds.length} Santri)</span>
                </button>
              </div>
            </div>
          )}

          {/* Render Santri Tables */}
          <div className="space-y-6">
            {allFilteredStudents.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-xs">
                <div className="w-12 h-12 rounded-full bg-amber-50 text-[#D4AF37] flex items-center justify-center mx-auto border border-amber-200">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-800">
                    Tidak Ditemukan Data Santri Sesuai Kriteria Filter
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {activeTab === 'ummi'
                      ? 'Metode UMMI dikhususkan untuk jenjang Kelas 7. Coba reset filter status atau pilih kelas 7A / 7B.'
                      : 'Coba reset status target, filter halaqah, atau filter kelas untuk melihat seluruh daftar capaian santri.'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedClassFilter('all');
                    setSelectedHalaqahFilter('all');
                    setStatusFilter('all');
                    setSearchTerm('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Semua Filter</span>
                </button>
              </div>
            ) : viewGroupingMode === 'halaqah' ? (
              enrichedHalaqahList.map((group) => {
                if (group.studentsWithTarget.length === 0 && selectedHalaqahFilter === 'all') return null;

                return (
                  <div key={group.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {/* Header Halaqah */}
                    <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-[#1E293B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-slate-950 flex items-center justify-center font-black text-sm shadow-xs shrink-0">
                          <Users className="w-5 h-5 text-slate-950" />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <span>
                              {activeTab === 'ummi' ? 'Target UMMI' : 'Target Hafalan'} - {group.name}
                            </span>
                            {selectedHalaqahFilter === 'my-halaqah' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                                ⭐ Halaqah Saya
                              </span>
                            )}
                            <span className="text-xs font-normal text-slate-300">
                              ({selectedTerm === 'all' ? 'Semua Term' : selectedTerm})
                            </span>
                          </h2>
                          <p className="text-xs text-[#D4AF37] flex items-center gap-2 flex-wrap">
                            <span>Pembimbing: {group.teacherName}</span>
                            {group.room && <span>• Ruang: {group.room}</span>}
                            {group.schedule && <span>• Jadwal: {group.schedule}</span>}
                          </p>
                        </div>
                      </div>

                      {/* Stats Bar per Halaqah */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold">
                          {group.stats.total} Santri
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-950/70 text-emerald-300 border border-emerald-800 text-xs font-bold">
                          ✓ {group.stats.onTrack} Tuntas
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-amber-950/70 text-amber-300 border border-amber-800 text-xs font-bold">
                          ⚡ {group.stats.needsAttention} Perlu Dorongan
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 text-xs font-extrabold">
                          Avg: {group.stats.avgPercentage}%
                        </span>
                      </div>
                    </div>

                    {/* Table Santri Halaqah */}
                    {renderStudentTable(group.studentsWithTarget)}
                  </div>
                );
              })
            ) : (
              enrichedClassList.map((cls) => {
                if (cls.studentsWithTarget.length === 0 && selectedClassFilter === 'all') return null;

                return (
                  <div key={cls.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {/* Header Kelas */}
                    <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-[#1E293B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-slate-950 flex items-center justify-center font-black text-sm shadow-xs">
                          {cls.name}
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <span>
                              {activeTab === 'ummi' ? 'Target UMMI' : 'Target Hafalan'} Kelas {cls.name}
                            </span>
                            <span className="text-xs font-normal text-slate-300">
                              ({selectedTerm === 'all' ? 'Semua Term' : selectedTerm})
                            </span>
                          </h2>
                          <p className="text-xs text-[#D4AF37]">
                            Tingkat {cls.level} SMP Islam Al Azhar 21 • TP 2026/2027
                          </p>
                        </div>
                      </div>

                      {/* Stats Bar per Kelas */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold">
                          {cls.stats.total} Santri
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-950/70 text-emerald-300 border border-emerald-800 text-xs font-bold">
                          ✓ {cls.stats.onTrack} Tuntas
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-amber-950/70 text-amber-300 border border-amber-800 text-xs font-bold">
                          ⚡ {cls.stats.needsAttention} Perlu Dorongan
                        </span>
                        <span className="px-2.5 py-1 rounded-md bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 text-xs font-extrabold">
                          Avg: {cls.stats.avgPercentage}%
                        </span>
                        {userRole !== 'wali' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenBulkModal(
                                cls.id,
                                cls.studentsWithTarget.map((item: any) => item.student.id)
                              )
                            }
                            className="px-3 py-1 rounded-lg bg-[#D4AF37] hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                            title={`Atur target massal untuk santri Kelas ${cls.name}`}
                          >
                            <ListChecks className="w-3.5 h-3.5" />
                            <span>Target Massal {cls.name}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Table Santri Kelas */}
                    {renderStudentTable(cls.studentsWithTarget, cls.id)}
                  </div>
                );
              })
            )}
          </div>

        </div>
      )}

      {/* MODAL ATUR TARGET (HAFALAN & UMMI PER TERM) */}
      {showTargetModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Target className="w-5 h-5 text-[#D4AF37]" />
                <span>Atur Target Santri per Term (3 Bulan)</span>
              </h3>
              <button 
                onClick={() => setShowTargetModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTarget} className="space-y-4 text-xs">
              
              {/* Pilihan Kategori Target: Hafalan vs Ummi */}
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">Jenis Target:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormData({
                        ...targetFormData,
                        category: 'Hafalan',
                        targetJuz: 0.5
                      });
                    }}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition cursor-pointer border ${
                      targetFormData.category === 'Hafalan'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Hafalan Al-Qur'an</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormData({
                        ...targetFormData,
                        category: 'Ummi',
                        targetUmmiJilid: 'Jilid 1',
                        targetUmmiPage: 40
                      });
                    }}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-2 transition cursor-pointer border ${
                      targetFormData.category === 'Ummi'
                        ? 'bg-emerald-800 text-white border-emerald-800'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <BookMarked className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Metode UMMI</span>
                  </button>
                </div>
              </div>

              {/* Pilih Santri */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Pilih Santri:</label>
                <select
                  value={targetFormData.studentId}
                  onChange={(e) => {
                    const stdId = e.target.value;
                    const std = students.find(s => s.id === stdId);
                    if (std) {
                      const stdStd = getStudentStandardTermTarget(std, targetFormData.term, targetFormData.category);
                      setTargetFormData({
                        ...targetFormData,
                        studentId: stdId,
                        targetJuz: stdStd.targetNumber,
                        targetUmmiJilid: stdStd.targetJilid || 'Jilid 1',
                        targetUmmiPage: stdStd.targetPage || 40,
                        deadline: stdStd.deadline
                      });
                    }
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                >
                  {students.map(s => {
                    const cls = classes.find(c => c.id === s.classId);
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name} ({cls?.name || 'Kelas'}) - Hafal: {s.totalJuzHafal || 0} Juz • Ummi: {s.currentUmmiJilid || 'Jilid 1'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Pilih Periode Term (3 Bulanan) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Periode Term:</label>
                  <select
                    value={targetFormData.term}
                    onChange={(e) => {
                      const term = e.target.value as TermName;
                      const std = students.find(s => s.id === targetFormData.studentId);
                      const stdStd = std ? getStudentStandardTermTarget(std, term, targetFormData.category) : null;
                      setTargetFormData({
                        ...targetFormData,
                        term,
                        targetJuz: stdStd?.targetNumber ?? targetFormData.targetJuz,
                        targetUmmiJilid: stdStd?.targetJilid ?? targetFormData.targetUmmiJilid,
                        targetUmmiPage: stdStd?.targetPage ?? targetFormData.targetUmmiPage,
                        deadline: stdStd?.deadline || targetFormData.deadline
                      });
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  >
                    <option value="Term 1">Term 1 (Jul - Sep)</option>
                    <option value="Term 2">Term 2 (Okt - Des)</option>
                    <option value="Term 3">Term 3 (Jan - Mar)</option>
                    <option value="Term 4">Term 4 (Apr - Jun)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Tenggat Waktu (Deadline):</label>
                  <input
                    type="date"
                    value={targetFormData.deadline}
                    onChange={(e) => setTargetFormData({ ...targetFormData, deadline: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Form Input Spesifik Kategori */}
              {targetFormData.category === 'Hafalan' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Target Jumlah Juz Term Ini:</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="30"
                      value={targetFormData.targetJuz}
                      onChange={(e) => setTargetFormData({ ...targetFormData, targetJuz: parseFloat(e.target.value) || 0.5 })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      Standar acuan Term 1: 0.5 Juz (Reguler) / 1.0 Juz (Unggulan).
                    </span>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Target Surat / Ayat Spesifik (Opsional):
                    </label>
                    <input
                      type="text"
                      value={targetFormData.targetSuratAyat}
                      onChange={(e) => setTargetFormData({ ...targetFormData, targetSuratAyat: e.target.value })}
                      placeholder="Contoh: Al-Kautsar : 3 atau An-Naba : 1-40"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Target Jilid Ummi:</label>
                    <select
                      value={targetFormData.targetUmmiJilid}
                      onChange={(e) => setTargetFormData({ ...targetFormData, targetUmmiJilid: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    >
                      <option value="Jilid 1">Jilid 1</option>
                      <option value="Jilid 2">Jilid 2</option>
                      <option value="Jilid 3">Jilid 3</option>
                      <option value="Al-Qur'an">Al-Qur'an Remaja</option>
                      <option value="Gharib">Gharibul Qur'an</option>
                      <option value="Tajwid">Tajwid Praktis</option>
                      <option value="Munaqosyah">Munaqosyah</option>
                    </select>
                  </div>

                  {isUmmiAlQuranLevel(targetFormData.targetUmmiJilid) ? (
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Target Tilawah (Surat &amp; Ayat):</label>
                      <input
                        type="text"
                        value={targetFormData.targetUmmiSuratAyat}
                        onChange={(e) => setTargetFormData({ ...targetFormData, targetUmmiSuratAyat: e.target.value })}
                        placeholder="Contoh: Al-Baqarah : 1-141"
                        className="w-full p-2.5 bg-slate-50 border border-emerald-300 rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Target Halaman:</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={targetFormData.targetUmmiPage}
                        onChange={(e) => setTargetFormData({ ...targetFormData, targetUmmiPage: parseInt(e.target.value) || 40 })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Catatan Pembinaan */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Catatan Target / Bimbingan Ustadz:</label>
                <textarea
                  rows={2}
                  value={targetFormData.notes}
                  onChange={(e) => setTargetFormData({ ...targetFormData, notes: e.target.value })}
                  placeholder="Contoh: Fokus pada ziyadah surat An-Naba dan pemantapan mad thabi'i..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:bg-white focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowTargetModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1E293B] hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Target className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Simpan Target Term</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ATUR TARGET MASSAL PER KELAS (BULK UPDATE DENGAN CHECKBOX SANTRI) */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 border border-slate-200 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 shrink-0">
              <div>
                <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-[#D4AF37]" />
                  <span>Atur Target Hafalan Massal per Kelas</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih kelas, centang daftar santri yang diinginkan, lalu tetapkan target hafalan sekaligus.
                </p>
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBulkTargets} className="space-y-4 text-xs overflow-y-auto pr-1 flex-1">
              {/* Top Controls: Pilih Kelas, Jenis Target, & Periode Term */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                {/* Pilih Kelas */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">1. Pilih Kelas:</label>
                  <select
                    value={bulkClassId}
                    onChange={(e) => handleBulkClassChange(e.target.value)}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-extrabold focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  >
                    {classes.map(c => {
                      const countInClass = students.filter(s => s.classId === c.id).length;
                      return (
                        <option key={c.id} value={c.id}>
                          Kelas {c.name} ({countInClass} Santri)
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Jenis Target */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">2. Kategori Target:</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBulkFormData(prev => ({ ...prev, category: 'Hafalan' }))}
                      className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer border ${
                        bulkFormData.category === 'Hafalan'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Hafalan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkFormData(prev => ({ ...prev, category: 'Ummi' }))}
                      className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer border ${
                        bulkFormData.category === 'Ummi'
                          ? 'bg-emerald-800 text-white border-emerald-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <BookMarked className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Ummi</span>
                    </button>
                  </div>
                </div>

                {/* Periode Term */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">3. Periode Term:</label>
                  <select
                    value={bulkFormData.term}
                    onChange={(e) => {
                      const newTerm = e.target.value as TermName;
                      const termDef = TERM_DEFINITIONS.find(t => t.term === newTerm) || TERM_DEFINITIONS[0];
                      const clsObj = classes.find(c => c.id === bulkClassId);
                      const is7Bto7EClass = clsObj ? ['7b', '7c', '7d', '7e'].includes(clsObj.name.toLowerCase().trim()) : false;
                      setBulkFormData(prev => ({
                        ...prev,
                        term: newTerm,
                        deadline: termDef.defaultDeadline,
                        targetSuratAyat: is7Bto7EClass && newTerm === 'Term 1' ? 'Al-Kautsar : 3' : prev.targetSuratAyat
                      }));
                    }}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                  >
                    <option value="Term 1">Term 1 (Jul - Sep)</option>
                    <option value="Term 2">Term 2 (Okt - Des)</option>
                    <option value="Term 3">Term 3 (Jan - Mar)</option>
                    <option value="Term 4">Term 4 (Apr - Jun)</option>
                  </select>
                </div>
              </div>

              {/* Daftar Pilihan Santri (Checkbox Selection List) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="p-3 bg-slate-100 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        filteredBulkClassStudents.length > 0 &&
                        filteredBulkClassStudents.every(item => bulkSelectedStudentIds.includes(item.student.id))
                      }
                      onChange={() => {
                        const visibleIds = filteredBulkClassStudents.map(item => item.student.id);
                        const allChecked =
                          visibleIds.length > 0 &&
                          visibleIds.every(id => bulkSelectedStudentIds.includes(id));
                        if (allChecked) {
                          setBulkSelectedStudentIds(prev => prev.filter(id => !visibleIds.includes(id)));
                        } else {
                          setBulkSelectedStudentIds(prev => Array.from(new Set([...prev, ...visibleIds])));
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-[#D4AF37] cursor-pointer accent-slate-900"
                    />
                    <span className="font-extrabold text-slate-800">
                      Pilih Santri ({bulkSelectedStudentIds.length} dari {bulkClassStudentsWithTarget.length} dipilih)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        setBulkSelectedStudentIds(bulkClassStudentsWithTarget.map(item => item.student.id))
                      }
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold text-[11px] cursor-pointer transition"
                    >
                      Pilih Semua Kelas
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkSelectedStudentIds(
                          bulkClassStudentsWithTarget
                            .filter(item => item.status !== 'on-track')
                            .map(item => item.student.id)
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] cursor-pointer transition"
                    >
                      Hanya yang Belum Tuntas
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkSelectedStudentIds([])}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-slate-200 font-bold text-[11px] cursor-pointer transition"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                {/* Search inside Class Checkbox List */}
                <div className="p-2.5 border-b border-slate-100 bg-slate-50/60">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={bulkSearchQuery}
                      onChange={(e) => setBulkSearchQuery(e.target.value)}
                      placeholder="Cari nama santri atau NIS di kelas ini..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Scrollable Checkbox List */}
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                  {filteredBulkClassStudents.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs">
                      Tidak ada santri yang ditemukan di kelas ini.
                    </div>
                  ) : (
                    filteredBulkClassStudents.map((item, idx) => {
                      const { student, currentTargetJuz, currentTargetSurat, currentUmmiTarget } = item;
                      const isChecked = bulkSelectedStudentIds.includes(student.id);
                      return (
                        <label
                          key={student.id}
                          className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer transition select-none ${
                            isChecked ? 'bg-amber-50/70 hover:bg-amber-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleBulkStudentSelection(student.id)}
                              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-[#D4AF37] cursor-pointer accent-slate-900 shrink-0"
                            />
                            <span className="text-[11px] text-slate-400 font-mono w-5">{idx + 1}.</span>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{student.name}</div>
                              <div className="text-[10px] text-slate-500 flex items-center gap-2">
                                <span>NIS: {student.nis || '-'}</span>
                                <span>•</span>
                                <span>{student.program || 'Reguler Tahfizh'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 ml-2">
                            {bulkFormData.category === 'Hafalan' ? (
                              <>
                                <div className="text-[11px] font-extrabold text-slate-800">
                                  Target Saat Ini: {currentTargetSurat ? `${currentTargetSurat} (${currentTargetJuz} Juz)` : `${currentTargetJuz} Juz`}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  Capaian: {student.totalJuzHafal || 0} Juz
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-[11px] font-extrabold text-emerald-800">
                                  Target: {currentUmmiTarget}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  Capaian: {student.currentUmmiJilid || 'Jilid 1'}{' '}
                                  {isUmmiAlQuranLevel(student.currentUmmiJilid)
                                    ? `— ${getStudentUmmiSurahAyah(student)}`
                                    : `Hal ${student.currentUmmiPage || 1}`}
                                </div>
                              </>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Detail Target yang Akan Diterapkan */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="font-extrabold text-slate-800 text-xs flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-[#D4AF37]" />
                  <span>Parameter Target Baru untuk {bulkSelectedStudentIds.length} Santri Terpilih:</span>
                </div>

                {bulkFormData.category === 'Hafalan' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        Target Jumlah Juz ({bulkFormData.term}):
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="30"
                        value={bulkFormData.targetJuz}
                        onChange={(e) =>
                          setBulkFormData({ ...bulkFormData, targetJuz: parseFloat(e.target.value) || 0.5 })
                        }
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-black focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {[0.5, 1.0, 1.5, 2.0, 3.0, 4.0].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setBulkFormData(prev => ({ ...prev, targetJuz: preset }))}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                              bulkFormData.targetJuz === preset
                                ? 'bg-slate-900 text-[#D4AF37] border-slate-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset} Juz
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        Target Surat / Ayat Spesifik (Opsional):
                      </label>
                      <input
                        type="text"
                        value={bulkFormData.targetSuratAyat}
                        onChange={(e) =>
                          setBulkFormData({ ...bulkFormData, targetSuratAyat: e.target.value })
                        }
                        placeholder="Contoh: Al-Kautsar : 3 atau An-Naba : 40"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {['Al-Kautsar : 3', "Al-A'la : 19", "An-Naba' : 40", 'Al-Mulk : 30'].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setBulkFormData(prev => ({ ...prev, targetSuratAyat: preset }))}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                              bulkFormData.targetSuratAyat === preset
                                ? 'bg-amber-100 text-amber-950 border-[#D4AF37]'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Target Jilid Ummi:</label>
                      <select
                        value={bulkFormData.targetUmmiJilid}
                        onChange={(e) => setBulkFormData({ ...bulkFormData, targetUmmiJilid: e.target.value })}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                      >
                        <option value="Jilid 1">Jilid 1</option>
                        <option value="Jilid 2">Jilid 2</option>
                        <option value="Jilid 3">Jilid 3</option>
                        <option value="Al-Qur'an">Al-Qur'an Remaja</option>
                        <option value="Gharib">Gharibul Qur'an</option>
                        <option value="Tajwid">Tajwid Praktis</option>
                        <option value="Munaqosyah">Munaqosyah</option>
                      </select>
                    </div>
                    {isUmmiAlQuranLevel(bulkFormData.targetUmmiJilid) ? (
                      <div>
                        <label className="block text-slate-700 font-bold mb-1">Target Tilawah (Surat &amp; Ayat):</label>
                        <input
                          type="text"
                          value={bulkFormData.targetUmmiSuratAyat}
                          onChange={(e) =>
                            setBulkFormData({ ...bulkFormData, targetUmmiSuratAyat: e.target.value })
                          }
                          placeholder="Contoh: Al-Baqarah : 1-141"
                          className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-slate-700 font-bold mb-1">Target Halaman:</label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={bulkFormData.targetUmmiPage}
                          onChange={(e) =>
                            setBulkFormData({ ...bulkFormData, targetUmmiPage: parseInt(e.target.value) || 40 })
                          }
                          className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Tenggat Waktu (Deadline):</label>
                    <input
                      type="date"
                      value={bulkFormData.deadline}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, deadline: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-xl text-slate-800 font-medium focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Catatan Target / Bimbingan:</label>
                    <input
                      type="text"
                      value={bulkFormData.notes}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, notes: e.target.value })}
                      placeholder="Catatan pembinaan untuk santri terpilih..."
                      className="w-full p-2 bg-white border border-slate-300 rounded-xl text-slate-800 focus:ring-2 focus:ring-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {bulkFormData.category === 'Hafalan' && bulkFormData.targetSuratAyat.trim() !== '' && (
                  <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bulkFormData.syncToRaport}
                      onChange={(e) => setBulkFormData({ ...bulkFormData, syncToRaport: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-[#D4AF37] accent-slate-900"
                    />
                    <span className="text-slate-700 font-semibold">
                      Sinkronkan juga target surat/ayat (<strong>{bulkFormData.targetSuratAyat}</strong>) ke kolom Target Raport Tahfizh santri terpilih
                    </span>
                  </label>
                )}
              </div>

              {/* Modal Footer */}
              <div className="pt-3 flex items-center justify-between gap-2 border-t border-slate-200 shrink-0">
                <span className="text-xs font-bold text-slate-600">
                  Total terpilih: <strong className="text-slate-900">{bulkSelectedStudentIds.length} santri</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={bulkSelectedStudentIds.length === 0}
                    className="px-5 py-2 bg-[#1E293B] hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckSquare className="w-4 h-4 text-[#D4AF37]" />
                    <span>Terapkan ke {bulkSelectedStudentIds.length} Santri</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
