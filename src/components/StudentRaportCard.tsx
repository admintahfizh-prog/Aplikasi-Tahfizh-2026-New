import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Printer, 
  Share2, 
  Download, 
  Edit3, 
  CheckCircle2, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Calendar,
  Layers,
  Award,
  BookOpen,
  BookMarked,
  Save,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  Square,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  FileText
} from 'lucide-react';
import { Student, Teacher, ClassItem, MemorizationRecord, UmmiRecord, AppSettings } from '../types';
import { storageService } from '../services/storageService';
import { LogoAlAzhar } from './LogoAlAzhar';
import html2pdf from 'html2pdf.js';
import { isGrade8or9Student, isClass7Bto7E, isClassA789, resolveRaportTargetHafalan } from '../utils/gradeHelper';
import { getGradeFromScore, GRADE_CONVERSION_TABLE, GradeLetter } from '../utils/gradeConversion';
import { SURAH_LIST } from '../data/quranData';
import {
  isUmmiAlQuranLevel,
  parseUmmiCapaianText,
  formatUmmiRaportCapaian,
  getUmmiRecordCapaianShort,
  getStudentUmmiSurahAyah
} from '../utils/ummiHelper';
import { useConfirm } from './ConfirmDialog';
import { escapeHtml } from '../utils/security';

interface StudentRaportCardProps {
  student: Student;
  teacher?: Teacher;
  studentClass?: ClassItem;
  records: MemorizationRecord[];
  ummiRecords: UmmiRecord[];
  settings: AppSettings;
  allStudents?: Student[];
  classes?: ClassItem[];
  userRole?: string;
  onSelectStudent?: (studentId: string) => void;
  onUpdateStudent?: (student: Student) => void;
  onClose?: () => void;
}

export const StudentRaportCard: React.FC<StudentRaportCardProps> = ({
  student,
  teacher,
  studentClass,
  records,
  ummiRecords,
  settings,
  allStudents = [],
  classes = [],
  userRole,
  onSelectStudent,
  onUpdateStudent,
  onClose
}) => {
  const confirmDialog = useConfirm();
  const isWali = userRole === 'wali';
  // Class Filter & Sort for Quick Student Navigation
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>(student.classId || '');
  const [sortBy, setSortBy] = useState<'class-asc' | 'name-asc' | 'nis-asc'>('class-asc');

  // Sorted and filtered students list for switcher
  const sortedNavStudents = useMemo(() => {
    const list = selectedClassFilter 
      ? allStudents.filter(s => s.classId === selectedClassFilter) 
      : allStudents;

    return [...list].sort((a, b) => {
      if (sortBy === 'class-asc') {
        const clsA = classes.find(c => c.id === a.classId)?.name || '';
        const clsB = classes.find(c => c.id === b.classId)?.name || '';
        const clsComp = clsA.localeCompare(clsB);
        if (clsComp !== 0) return clsComp;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'nis-asc') {
        return (a.nis || '').localeCompare(b.nis || '');
      }
      return 0;
    });
  }, [allStudents, selectedClassFilter, sortBy, classes]);
  // Period state
  const [periodTitle, setPeriodTitle] = useState<string>('TENGAH SEMESTER 1');
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  
  // Halaqah / Category (Akselerasi, Reguler, Khusus)
  const normalizeHalaqah = (prog?: string): string => {
    if (!prog) return 'Reguler';
    const p = prog.toLowerCase();
    if (p.includes('aksel') || p.includes('unggul')) return 'Akselerasi';
    if (p.includes('khusus') || p.includes('takhassus')) return 'Khusus';
    return 'Reguler';
  };

  const [halaqahType, setHalaqahType] = useState<string>(
    String(student.raportHalaqahType || normalizeHalaqah(student.program))
  );

  // Tahfizh Progress
  const isKelasA789 = isClassA789(student, classes, studentClass);
  const getDefaultJumlahHafalan = (s: Student) => {
    const rawHafalan = s.raportJumlahHafalan !== undefined && s.raportJumlahHafalan !== null ? String(s.raportJumlahHafalan).trim() : '';
    if (rawHafalan !== '') {
      return rawHafalan;
    }
    const juzVal = Number(s.totalJuzHafal || 0);
    return juzVal > 0 ? `${juzVal} Juz` : '0 Juz';
  };

  const [suratAyatCapaian, setSuratAyatCapaian] = useState<string>(
    student.lastHafalan && String(student.lastHafalan).trim() !== '-' && String(student.lastHafalan).trim() !== ''
      ? String(student.lastHafalan)
      : 'Al-Muzzammil : 9'
  );
  const [targetSuratAyat, setTargetSuratAyat] = useState<string>(
    String(resolveRaportTargetHafalan(student, classes, studentClass, 'TENGAH SEMESTER 1') ?? '')
  );
  const [keteranganTahfizh, setKeteranganTahfizh] = useState<string>(
    student.raportKeteranganTahfizh !== undefined && student.raportKeteranganTahfizh !== null && String(student.raportKeteranganTahfizh).trim() !== ''
      ? String(student.raportKeteranganTahfizh)
      : 'Tercapai / Sesuai Target'
  );
  const [jumlahHafalanText, setJumlahHafalanText] = useState<string>(
    getDefaultJumlahHafalan(student)
  );

  // Attendance / Disiplin
  const initialAttCounts = storageService.getAttendanceCounts(student.id);
  const [alphaCount, setAlphaCount] = useState<number>(
    student.raportAlpha !== undefined ? student.raportAlpha : initialAttCounts.alfa
  );
  const [izinCount, setIzinCount] = useState<number>(
    student.raportIzin !== undefined ? student.raportIzin : initialAttCounts.izin
  );
  const [sakitCount, setSakitCount] = useState<number>(
    student.raportSakit !== undefined ? student.raportSakit : initialAttCounts.sakit
  );
  
  const studentViolations = storageService.getViolationsByStudent(student.id);
  const violationSummaryText = () => {
    if (!studentViolations || studentViolations.length === 0) {
      return '-';
    }
    const grouped: { [key: string]: number } = {};
    studentViolations.forEach(v => {
      grouped[v.typeName] = (grouped[v.typeName] || 0) + 1;
    });
    return Object.entries(grouped)
      .map(([name, count]) => `${name} (${count}x)`)
      .join(', ');
  };

  const [pelanggaranNotes, setPelanggaranNotes] = useState<string>(violationSummaryText());

  // =========================================================================
  // DUA PILIHAN FORMAT RAPORT: FORMAT 1 (KELAS 7) & FORMAT 2 (KELAS 8-9 PDF)
  // =========================================================================
  const isDefaultGrade89 = isGrade8or9Student(student, classes);
  const [raportTemplateMode, setRaportTemplateMode] = useState<'kelas7' | 'kelas8_9'>(
    (student as any).raportTemplate || (isDefaultGrade89 ? 'kelas8_9' : 'kelas7')
  );

  useEffect(() => {
    if ((student as any).raportTemplate) {
      setRaportTemplateMode((student as any).raportTemplate);
    } else {
      setRaportTemplateMode(isGrade8or9Student(student, classes) ? 'kelas8_9' : 'kelas7');
    }
  }, [student.id, student.classId, classes]);

  // Nilai Praktik Ibadah Harian (Khusus Format Kelas 8 & 9 Sesuai Contoh PDF)
  const [ibadahShalatScore, setIbadahShalatScore] = useState<number>(() => {
    return (student as any).raportIbadahShalat || 90;
  });
  const [ibadahDzikirScore, setIbadahDzikirScore] = useState<number>(() => {
    return (student as any).raportIbadahDzikir || 88;
  });
  const [ibadahDoaScore, setIbadahDoaScore] = useState<number>(() => {
    return (student as any).raportIbadahDoa || 92;
  });

  // Data Wali Kelas untuk Tanda Tangan Format Kelas 8 & 9 (Sesuai PDF)
  const defaultWaliName = studentClass?.teacherName || teacher?.name || 'Musyrif / Wali Kelas';
  const defaultWaliNik = studentClass?.teacherNik || teacher?.nip || '03.0298';
  const [waliKelasName, setWaliKelasName] = useState<string>(
    (student as any).raportWaliKelasName || defaultWaliName
  );
  const [waliKelasNik, setWaliKelasNik] = useState<string>(
    (student as any).raportWaliKelasNik || defaultWaliNik
  );
  const [waliKelasSignatureUrl, setWaliKelasSignatureUrl] = useState<string | null>(
    (student as any).raportWaliKelasSignature || null
  );

  const handleWaliKelasSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setWaliKelasSignatureUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveWaliKelasSignature = async () => {
    const ok = await confirmDialog({
      title: 'Hapus Tanda Tangan Wali Kelas?',
      message: 'Apakah Anda yakin ingin menghapus gambar tanda tangan wali kelas ini?',
      confirmLabel: 'Ya, Hapus'
    });
    if (!ok) return;
    setWaliKelasSignatureUrl(null);
  };

  // Query all Ummi records for this student (sorted by date descending)
  const studentUmmiRecords = useMemo(() => {
    const allRecords = [
      ...(ummiRecords || []),
      ...storageService.getUmmiRecords()
    ];
    const uniqueMap = new Map<string, UmmiRecord>();
    allRecords.forEach(r => {
      if (r && r.id) uniqueMap.set(r.id, r);
    });
    const combined = Array.from(uniqueMap.values());

    const isAfiya = (student.name || '').toLowerCase().includes('afiya') || student.id.includes('1788551716146');

    const rawList = combined.filter(r => {
      if (!r) return false;
      if (r.studentId === student.id || r.studentId === student.nis) return true;
      if (student.name && (r as any).studentName && (r as any).studentName.toLowerCase().trim() === student.name.toLowerCase().trim()) return true;
      if (isAfiya && (r.studentId === 'std-1788551716146' || ((r as any).studentName || '').toLowerCase().includes('afiya'))) return true;
      return false;
    });
    
    return [...rawList].sort((a, b) => {
      const timeB = a?.date ? new Date(b.date).getTime() : 0;
      const timeA = b?.date ? new Date(a.date).getTime() : 0;
      if (!isNaN(timeB) && !isNaN(timeA) && timeB !== timeA) {
        return timeB - timeA;
      }
      const updB = (b as any)._updatedAt || 0;
      const updA = (a as any)._updatedAt || 0;
      if (updB !== updA) return updB - updA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }, [ummiRecords, student.id, student.nis, student.name, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah]);

  const latestUmmiRecord = studentUmmiRecords[0];

  const parseUmmiCapaian = (desc: string, fallbackJilid?: string, fallbackPage?: number, fallbackSurahAyah?: string) => {
    return parseUmmiCapaianText(desc, fallbackJilid, fallbackPage, fallbackSurahAyah);
  };

  // Derive initial values based on student record and latest Ummi input
  const computeUmmiCapaian = (std: Student, rec?: UmmiRecord) => {
    if (isGrade8or9Student(std, classes)) {
      return '- (Tidak Mengikuti Ummi)';
    }
    const savedCapaian = std.raportUmmiCapaian !== undefined && std.raportUmmiCapaian !== null ? String(std.raportUmmiCapaian).trim() : '';
    const currentJilid = std.currentUmmiJilid !== undefined && std.currentUmmiJilid !== null ? String(std.currentUmmiJilid).trim() : '';
    if (currentJilid && currentJilid !== '-') {
      if (isUmmiAlQuranLevel(currentJilid)) {
        const surahAyah = getStudentUmmiSurahAyah(std, rec);
        return formatUmmiRaportCapaian("Al-Qur'an", undefined, surahAyah);
      }
      if (savedCapaian !== '') {
        const parsedCapaian = parseUmmiCapaian(savedCapaian, currentJilid, std.currentUmmiPage, std.currentUmmiSurahAyah);
        if (parsedCapaian.jilid.toLowerCase() === currentJilid.toLowerCase()) {
          return savedCapaian;
        }
      }
      return `${currentJilid} halaman ${std.currentUmmiPage || 1}`;
    }
    if (savedCapaian !== '') {
      return savedCapaian;
    }
    if (rec && rec.jilid) {
      if (isUmmiAlQuranLevel(rec.jilid)) {
        return formatUmmiRaportCapaian(rec.jilid, rec.page, getUmmiRecordCapaianShort(rec));
      }
      if (rec.page) {
        return `${rec.jilid} halaman ${rec.page}`;
      }
    }
    return 'Jilid 1 halaman 1';
  };

  const computeUmmiNilai = (std: Student, rec?: UmmiRecord): string => {
    if (isGrade8or9Student(std, classes)) {
      return '-';
    }
    const rawSavedNilai =
      std.raportUmmiNilai !== undefined && std.raportUmmiNilai !== null
        ? String(std.raportUmmiNilai).trim()
        : '';
    if (rawSavedNilai !== '') {
      const num = Number(rawSavedNilai);
      if (!isNaN(num) && num > 0) {
        return getGradeFromScore(num).letter;
      }
      return rawSavedNilai;
    }
    if (rec && rec.score !== undefined && rec.score !== null) {
      const num = Number(rec.score);
      if (!isNaN(num)) {
        return getGradeFromScore(num).letter;
      }
      return String(rec.score);
    }
    if (std.avgScore) {
      const num = Number(std.avgScore);
      if (!isNaN(num) && num > 0) {
        return getGradeFromScore(num).letter;
      }
    }
    return 'B+';
  };

  // Capaian UMMI (Format tabel: Capaian UMMI -> Jilid/Tilawah/Gharib/Tajwid & Nilai Huruf)
  const [ummiCapaianDescription, setUmmiCapaianDescription] = useState<string>(
    computeUmmiCapaian(student, latestUmmiRecord)
  );
  const [ummiNilaiScore, setUmmiNilaiScore] = useState<string>(
    computeUmmiNilai(student, latestUmmiRecord)
  );

  // Helper to ensure student name is NOT all capital letters ("tidak kapital semua"),
  // matching Title Case / student data format: e.g. "Afiya Yumna Fajriya"
  const formatStudentDisplayName = (rawName: string) => {
    if (rawName === undefined || rawName === null) return '';
    const trimmed = String(rawName).trim();
    if (!trimmed) return '';
    // Jika nama di data tersimpan dalam huruf BESAR SEMUA (misal "AFIYA YUMNA FAJRIYA" atau "AHMAD RAYHAN"),
    // ubah menjadi Title Case agar tidak kapital semua sesuai etika raport resmi Al Azhar
    const isAllUpper = trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase();
    if (isAllUpper) {
      return trimmed
        .toLowerCase()
        .split(' ')
        .map(word => {
          if (!word) return '';
          if (word.startsWith('al-')) {
            return 'Al-' + word.charAt(3).toUpperCase() + word.slice(4);
          }
          return word.charAt(0).toUpperCase() + word.slice(1);
        })
        .join(' ');
    }
    return trimmed;
  };

  const [studentNameInput, setStudentNameInput] = useState<string>(
    formatStudentDisplayName(student.name || '')
  );

  // Teacher Notes: Nama di catatan raport disesuaikan dengan nama lengkap santri
  const getDefaultNotesForStudent = (s: Student, nameOverride?: string) => {
    const displayName = formatStudentDisplayName(nameOverride || s.name);
    return `Alhamdulillah ananda ${displayName} menunjukkan kedisiplinan dan semangat yang sangat baik dalam halaqah tahfizh dan pembiasaan tartil metode Ummi. Pertahankan kelancaran muraja'ah di rumah dan tingkatkan pengulangan ayat baru.`;
  };

  const formatPersonalizedNotes = (notes: string | undefined, s: Student, nameOverride?: string) => {
    const displayName = formatStudentDisplayName(nameOverride || s.name);
    const notesStr = notes !== undefined && notes !== null ? String(notes) : '';
    if (notesStr.trim() === '') {
      return getDefaultNotesForStudent(s, displayName);
    }
    // Jika catatan menggunakan format default tapi nama santri tidak cocok, perbarui dengan nama santri saat ini
    if (notesStr.includes('menunjukkan kedisiplinan dan semangat yang sangat baik dalam halaqah tahfizh') && !notesStr.includes(displayName)) {
      return getDefaultNotesForStudent(s, displayName);
    }
    return notesStr;
  };

  const [teacherNotes, setTeacherNotes] = useState<string>(
    formatPersonalizedNotes(student.raportNotes, student)
  );

  // Feedback status
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string>('');

  // Sync state when student or Ummi records change
  useEffect(() => {
    // 0. Sinkronkan nama santri (tidak huruf kapital semua)
    setStudentNameInput(formatStudentDisplayName(student.name || ''));

    // 1. Ummi Capaian & Nilai Huruf
    setUmmiCapaianDescription(computeUmmiCapaian(student, latestUmmiRecord));
    setUmmiNilaiScore(computeUmmiNilai(student, latestUmmiRecord));
    
    // 2. Hafalan & Target
    const lastHaf = student.lastHafalan !== undefined && student.lastHafalan !== null ? String(student.lastHafalan).trim() : '';
    setSuratAyatCapaian(lastHaf && lastHaf !== '-' ? lastHaf : 'Al-Muzzammil : 9');
    setTargetSuratAyat(String(resolveRaportTargetHafalan(student, classes, studentClass, periodTitle) ?? ''));
    setHalaqahType(String(student.raportHalaqahType || normalizeHalaqah(student.program)));
    const rawKet = student.raportKeteranganTahfizh !== undefined && student.raportKeteranganTahfizh !== null ? String(student.raportKeteranganTahfizh).trim() : '';
    setKeteranganTahfizh(rawKet || 'Tercapai / Sesuai Target');
    setJumlahHafalanText(getDefaultJumlahHafalan(student));

    // 3. Nama di catatan raport disesuaikan dengan nama lengkap santri
    setTeacherNotes(formatPersonalizedNotes(student.raportNotes, student));

    // 4. Presensi / Kehadiran (Sakit / Izin / Alfa)
    const attCounts = storageService.getAttendanceCounts(student.id);
    setSakitCount(student.raportSakit !== undefined ? student.raportSakit : attCounts.sakit);
    setIzinCount(student.raportIzin !== undefined ? student.raportIzin : attCounts.izin);
    setAlphaCount(student.raportAlpha !== undefined ? student.raportAlpha : attCounts.alfa);
  }, [student.id, student.name, student.classId, student.raportTargetHafalan, student.targetSuratAyat, student.raportJumlahHafalan, student.raportKeteranganTahfizh, student.totalJuzHafal, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah, student.raportUmmiCapaian, student.raportUmmiNilai, studentClass?.id, studentClass?.name, periodTitle, latestUmmiRecord?.id, latestUmmiRecord?.jilid, latestUmmiRecord?.page, latestUmmiRecord?.tilawahRange, latestUmmiRecord?.surahName, latestUmmiRecord?.score]);

  // Quick-save helper for immediate Jumlah Hafalan / Keterangan Tahfizh persistence
  const persistTahfizhColumnChange = (nextJumlahHafalan: string, nextKeterangan: string) => {
    const finalName = studentNameInput.trim() || student.name;
    const updatedStudent: Student = {
      ...student,
      name: finalName,
      program: halaqahType,
      targetSuratAyat: targetSuratAyat.trim(),
      raportTargetHafalan: targetSuratAyat.trim(),
      raportHalaqahType: halaqahType,
      lastHafalan: suratAyatCapaian.trim(),
      raportJumlahHafalan: nextJumlahHafalan.trim(),
      raportKeteranganTahfizh: nextKeterangan.trim(),
      raportNotes: teacherNotes.trim(),
      raportUmmiCapaian: ummiCapaianDescription.trim(),
      raportUmmiNilai: ummiNilaiScore.trim(),
      raportAlpha: alphaCount,
      raportIzin: izinCount,
      raportSakit: sakitCount
    };
    storageService.saveStudent(updatedStudent);
    onUpdateStudent?.(updatedStudent);
    setSaveSuccessMessage(
      isKelasA789
        ? `Jumlah Hafalan (${nextJumlahHafalan.trim() || '-'}) berhasil disimpan!`
        : `Keterangan capaian (${nextKeterangan.trim() || '-'}) berhasil disimpan!`
    );
    setTimeout(() => setSaveSuccessMessage(''), 3500);
  };

  // Quick-save helper for immediate Ummi Jilid / Page / Tilawah / Nilai persistence
  const persistUmmiQuickChange = (newDesc: string, newNilai: string) => {
    const finalName = studentNameInput.trim() || student.name;
    const is89 = isGrade8or9Student(student, classes);
    const parsedUmmi = parseUmmiCapaian(newDesc, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah);
    const isAlQuran = isUmmiAlQuranLevel(parsedUmmi.jilid);
    const updatedStudent: Student = {
      ...student,
      name: finalName,
      program: halaqahType,
      targetSuratAyat: targetSuratAyat.trim(),
      raportTargetHafalan: targetSuratAyat.trim(),
      raportHalaqahType: halaqahType,
      lastHafalan: suratAyatCapaian.trim(),
      raportJumlahHafalan: jumlahHafalanText.trim(),
      raportKeteranganTahfizh: keteranganTahfizh.trim(),
      raportNotes: teacherNotes.trim(),
      currentUmmiJilid: is89 ? '-' : parsedUmmi.jilid,
      currentUmmiPage: is89 ? 0 : parsedUmmi.page,
      currentUmmiSurahAyah: is89 ? '' : (isAlQuran ? parsedUmmi.surahAyah : student.currentUmmiSurahAyah),
      raportUmmiCapaian: newDesc.trim(),
      raportUmmiNilai: newNilai.trim(),
      raportAlpha: alphaCount,
      raportIzin: izinCount,
      raportSakit: sakitCount
    };
    storageService.saveStudent(updatedStudent);
    onUpdateStudent?.(updatedStudent);
    const descSummary = isAlQuran
      ? `${updatedStudent.currentUmmiJilid} — ${updatedStudent.currentUmmiSurahAyah}`
      : `${updatedStudent.currentUmmiJilid} halaman ${updatedStudent.currentUmmiPage}`;
    setSaveSuccessMessage(`Tersimpan otomatis: ${descSummary} (Grade ${updatedStudent.raportUmmiNilai})`);
    setTimeout(() => setSaveSuccessMessage(''), 4000);
  };

  // Method to persist student raport changes (Target hafalan, jenis halaqoh, catatan, nilai Ummi, dll)
  const handleSaveStudentRaport = () => {
    const finalName = studentNameInput.trim() || student.name;
    const is89 = isGrade8or9Student(student, classes);
    const parsedUmmi = parseUmmiCapaian(ummiCapaianDescription, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah);
    const isAlQuran = isUmmiAlQuranLevel(parsedUmmi.jilid);
    const updatedStudent: Student = {
      ...student,
      name: finalName,
      program: halaqahType,
      targetSuratAyat: targetSuratAyat.trim(),
      raportTargetHafalan: targetSuratAyat.trim(),
      raportHalaqahType: halaqahType,
      lastHafalan: suratAyatCapaian.trim(),
      raportJumlahHafalan: jumlahHafalanText.trim(),
      raportKeteranganTahfizh: keteranganTahfizh.trim(),
      raportNotes: teacherNotes.trim(),
      currentUmmiJilid: is89 ? '-' : parsedUmmi.jilid,
      currentUmmiPage: is89 ? 0 : parsedUmmi.page,
      currentUmmiSurahAyah: is89 ? '' : (isAlQuran ? parsedUmmi.surahAyah : student.currentUmmiSurahAyah),
      raportUmmiCapaian: ummiCapaianDescription.trim(),
      raportUmmiNilai: ummiNilaiScore.trim(),
      raportAlpha: alphaCount,
      raportIzin: izinCount,
      raportSakit: sakitCount,
      raportTemplate: raportTemplateMode,
      raportIbadahShalat: ibadahShalatScore,
      raportIbadahDzikir: ibadahDzikirScore,
      raportIbadahDoa: ibadahDoaScore,
      raportWaliKelasName: waliKelasName,
      raportWaliKelasNik: waliKelasNik,
      raportWaliKelasSignature: waliKelasSignatureUrl
    } as any;

    storageService.saveStudent(updatedStudent);
    onUpdateStudent?.(updatedStudent);
    setSaveSuccessMessage(`Data raport (${raportTemplateMode === 'kelas8_9' ? 'Format Kls 8-9 PDF' : 'Format Kls 7'}) untuk ${finalName} berhasil disimpan & disinkronkan!`);
    setTimeout(() => setSaveSuccessMessage(''), 5000);
  };

  // Signatures & Settings (Synced with Admin Settings)
  const [headmasterName, setHeadmasterName] = useState<string>(
    settings.headmasterName || settings.principalName || 'Muh Saifuddin,S.Si'
  );
  const [headmasterNik, setHeadmasterNik] = useState<string>(
    settings.headmasterNik || '01.0125'
  );
  const [tahfizhCoordinatorName, setTahfizhCoordinatorName] = useState<string>(
    (settings.tahfizhCoordinator && !settings.tahfizhCoordinator.toLowerCase().includes('fauzan') && !settings.tahfizhCoordinator.toLowerCase().includes('sekar'))
      ? settings.tahfizhCoordinator
      : 'Ustadz Muhammad Yusrie Alfian, S.Ag.'
  );
  const [tahfizhCoordinatorNik, setTahfizhCoordinatorNik] = useState<string>(
    (settings.tahfizhCoordinatorNik && settings.tahfizhCoordinatorNik !== '02.0367')
      ? settings.tahfizhCoordinatorNik
      : '04.0413'
  );
  const [cityDate, setCityDate] = useState<string>(
    settings.raportDate || `Sukoharjo, 20 Desember 2026`
  );
  const [yayasanLogoUrl, setYayasanLogoUrl] = useState<string>(
    settings.yayasanLogoUrl || ''
  );
  const [raportFrameUrl, setRaportFrameUrl] = useState<string>(
    settings.raportFrameUrl || ''
  );
  const [bismillahImgUrl, setBismillahImgUrl] = useState<string>(
    settings.bismillahImgUrl || ''
  );
  const [headmasterSignatureUrl, setHeadmasterSignatureUrl] = useState<string>(
    settings.headmasterSignatureUrl || ''
  );
  const [tahfizhCoordinatorSignatureUrl, setTahfizhCoordinatorSignatureUrl] = useState<string>(
    settings.tahfizhCoordinatorSignatureUrl || ''
  );

  // Sync when settings change from outside
  useEffect(() => {
    if (settings.headmasterName || settings.principalName) {
      setHeadmasterName(settings.headmasterName || settings.principalName || '');
    }
    if (settings.headmasterNik) {
      setHeadmasterNik(settings.headmasterNik);
    }
    if (settings.tahfizhCoordinator) {
      setTahfizhCoordinatorName(settings.tahfizhCoordinator);
    }
    if (settings.tahfizhCoordinatorNik) {
      setTahfizhCoordinatorNik(settings.tahfizhCoordinatorNik);
    }
    if (settings.raportDate) {
      setCityDate(settings.raportDate);
    }
    if (settings.yayasanLogoUrl !== undefined) {
      setYayasanLogoUrl(settings.yayasanLogoUrl || '');
    }
    if (settings.raportFrameUrl !== undefined) {
      setRaportFrameUrl(settings.raportFrameUrl || '');
    }
    if (settings.bismillahImgUrl !== undefined) {
      setBismillahImgUrl(settings.bismillahImgUrl || '');
    }
    if (settings.headmasterSignatureUrl !== undefined) {
      setHeadmasterSignatureUrl(settings.headmasterSignatureUrl || '');
    }
    if (settings.tahfizhCoordinatorSignatureUrl !== undefined) {
      setTahfizhCoordinatorSignatureUrl(settings.tahfizhCoordinatorSignatureUrl || '');
    }
  }, [settings]);

  const handleYayasanLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.9);
          setYayasanLogoUrl(compressed);
          const current = storageService.getSettings();
          storageService.saveSettings({ ...current, yayasanLogoUrl: compressed });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveYayasanLogo = async () => {
    const ok = await confirmDialog({
      title: 'Hapus Logo Yayasan?',
      message: 'Apakah Anda yakin ingin menghapus Logo Yayasan dari pengaturan raport?',
      confirmLabel: 'Ya, Hapus Logo'
    });
    if (!ok) return;
    setYayasanLogoUrl('');
    const current = storageService.getSettings();
    storageService.saveSettings({ ...current, yayasanLogoUrl: '' });
  };

  const handleRaportFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 1200;
        const maxHeight = 1800;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png');
          setRaportFrameUrl(compressed);
          const current = storageService.getSettings();
          storageService.saveSettings({ ...current, raportFrameUrl: compressed });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveRaportFrame = async () => {
    const ok = await confirmDialog({
      title: 'Hapus Bingkai Raport?',
      message: 'Apakah Anda yakin ingin menghapus gambar Bingkai Raport (PNG)?',
      confirmLabel: 'Ya, Hapus Bingkai'
    });
    if (!ok) return;
    setRaportFrameUrl('');
    const current = storageService.getSettings();
    storageService.saveSettings({ ...current, raportFrameUrl: '' });
  };

  const handleBismillahUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 700;
        const maxH = 250;
        let width = img.width;
        let height = img.height;

        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.95);
          setBismillahImgUrl(compressed);
          const current = storageService.getSettings();
          storageService.saveSettings({ ...current, bismillahImgUrl: compressed });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBismillah = async () => {
    const ok = await confirmDialog({
      title: 'Hapus Kaligrafi Bismillah?',
      message: 'Apakah Anda yakin ingin menghapus gambar Kaligrafi Bismillah (PNG)?',
      confirmLabel: 'Ya, Hapus'
    });
    if (!ok) return;
    setBismillahImgUrl('');
    const current = storageService.getSettings();
    storageService.saveSettings({ ...current, bismillahImgUrl: '' });
  };

  const handleHeadmasterSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 500;
        const maxH = 250;
        let width = img.width;
        let height = img.height;

        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.95);
          setHeadmasterSignatureUrl(compressed);
          const current = storageService.getSettings();
          storageService.saveSettings({ ...current, headmasterSignatureUrl: compressed });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveHeadmasterSignature = async () => {
    const ok = await confirmDialog({
      title: 'Hapus TTD Kepala Sekolah?',
      message: 'Apakah Anda yakin ingin menghapus gambar tanda tangan Kepala Sekolah?',
      confirmLabel: 'Ya, Hapus TTD'
    });
    if (!ok) return;
    setHeadmasterSignatureUrl('');
    const current = storageService.getSettings();
    storageService.saveSettings({ ...current, headmasterSignatureUrl: '' });
  };

  const handleTahfizhCoordinatorSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 500;
        const maxH = 250;
        let width = img.width;
        let height = img.height;

        if (width > maxW || height > maxH) {
          const ratio = Math.min(maxW / width, maxH / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png', 0.95);
          setTahfizhCoordinatorSignatureUrl(compressed);
          const current = storageService.getSettings();
          storageService.saveSettings({ ...current, tahfizhCoordinatorSignatureUrl: compressed });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveTahfizhCoordinatorSignature = async () => {
    const ok = await confirmDialog({
      title: 'Hapus TTD Koordinator Tahfizh?',
      message: 'Apakah Anda yakin ingin menghapus gambar tanda tangan Koordinator Tahfizh?',
      confirmLabel: 'Ya, Hapus TTD'
    });
    if (!ok) return;
    setTahfizhCoordinatorSignatureUrl('');
    const current = storageService.getSettings();
    storageService.saveSettings({ ...current, tahfizhCoordinatorSignatureUrl: '' });
  };

  const handleSaveRaportConfig = () => {
    const current = storageService.getSettings();
    storageService.saveSettings({
      ...current,
      headmasterName,
      principalName: headmasterName,
      headmasterNik,
      tahfizhCoordinator: tahfizhCoordinatorName,
      tahfizhCoordinatorNik,
      raportDate: cityDate,
      yayasanLogoUrl,
      raportFrameUrl,
      bismillahImgUrl,
      headmasterSignatureUrl,
      tahfizhCoordinatorSignatureUrl
    });
  };

  // Edit Mode toggle in UI
  const [isCustomizing, setIsCustomizing] = useState<boolean>(false);

  // PDF & Print States
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfSuccessMessage, setPdfSuccessMessage] = useState<string>('');
  const [printStatusMessage, setPrintStatusMessage] = useState<string>('');

  const printAreaRef = useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current) return;
    setIsGeneratingPdf(true);
    setPdfSuccessMessage('');
    setPrintStatusMessage('');

    try {
      const element = printAreaRef.current;
      const cleanStudentName = (student.name || 'Siswa')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .substring(0, 40);
      const cleanNis = (student.nis || 'NIS').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Raport_Tahfizh_${cleanStudentName}_${cleanNis}.pdf`;

      const opt = {
        margin: 5.5,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          scrollX: 0,
          scrollY: 0,
          onclone: (clonedDoc: Document) => {
            const noPrintEls = clonedDoc.querySelectorAll('.no-print');
            noPrintEls.forEach((el) => {
              (el as HTMLElement).style.display = 'none';
            });
            const printOnlyInlineEls = clonedDoc.querySelectorAll('.print-only-inline');
            printOnlyInlineEls.forEach((el) => {
              (el as HTMLElement).style.display = 'inline';
            });
            const sheetEl = clonedDoc.querySelector('.raport-sheet') as HTMLElement | null;
            if (sheetEl) {
              sheetEl.style.width = '204mm';
              sheetEl.style.maxWidth = '204mm';
              sheetEl.style.height = '318mm';
              sheetEl.style.minHeight = '318mm';
              sheetEl.style.maxHeight = '318mm';
              sheetEl.style.padding = '15mm 17mm 13mm 17mm';
              sheetEl.style.margin = '0';
              sheetEl.style.boxShadow = 'none';
            }
            const innerEl = clonedDoc.querySelector('.raport-inner-content') as HTMLElement | null;
            if (innerEl) {
              innerEl.style.height = '100%';
              innerEl.style.display = 'flex';
              innerEl.style.flexDirection = 'column';
              innerEl.style.justifyContent = 'space-between';
            }
          }
        },
        jsPDF: {
          unit: 'mm',
          format: [215, 330] as [number, number],
          orientation: 'portrait' as const
        }
      };

      // @ts-ignore
      await html2pdf().set(opt).from(element).save();

      setPdfSuccessMessage(`Alhamdulillah! Berkas PDF ${filename} berhasil diunduh.`);
      setTimeout(() => setPdfSuccessMessage(''), 6000);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      setPrintStatusMessage('Gagal membuat PDF otomatis. Mengalihkan ke jendela cetak browser...');
      setTimeout(() => setPrintStatusMessage(''), 6000);
      handlePrint();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const openPrintWindow = () => {
    if (!printAreaRef.current) {
      window.print();
      return;
    }

    const content = printAreaRef.current.outerHTML;
    const printWin = window.open('', '_blank', 'width=950,height=900');

    if (!printWin) {
      // Browser popup blocked! Fallback to direct PDF download
      setPrintStatusMessage('Pop-up cetak diblokir browser. Mengalihkan ke unduhan file PDF langsung...');
      setTimeout(() => setPrintStatusMessage(''), 6000);
      handleDownloadPdf();
      return;
    }
    try {
      printWin.opener = null;
    } catch {
      // ignore cross-origin restriction
    }

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(el => el.outerHTML)
      .join('\n');

    printWin.document.open();
    printWin.document.write(`
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>Raport Tahfizh - ${escapeHtml(student.name)}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          ${styles}
          <style>
            @page {
              size: 215mm 330mm;
              margin: 5.5mm;
            }
            html, body {
              width: 100%;
              height: auto;
              margin: 0;
              padding: 0;
              background: #ffffff;
              font-family: 'Times New Roman', Times, serif;
            }
            .raport-sheet {
              box-sizing: border-box !important;
              width: 215mm !important;
              max-width: 100% !important;
              height: 319mm !important;
              min-height: 319mm !important;
              max-height: 319mm !important;
              margin: 0 auto !important;
              padding: 15mm 17mm 13mm 17mm !important;
              box-shadow: none !important;
              overflow: hidden !important;
            }
            @media print {
              html, body {
                width: 100% !important;
                height: auto !important;
                min-height: 0 !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
              }
              .raport-sheet {
                width: 100% !important;
                max-width: 100% !important;
                height: calc(100vh - 1px) !important;
                min-height: calc(100vh - 1px) !important;
                max-height: calc(100vh - 1px) !important;
                margin: 0 !important;
                padding: 15mm 17mm 13mm 17mm !important;
              }
            }
            .raport-inner-content {
              height: 100% !important;
              display: flex !important;
              flex-direction: column !important;
              justify-content: space-between !important;
            }
            .raport-signature-grid {
              display: grid !important;
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              width: 100% !important;
            }
            .no-print {
              display: none !important;
            }
            .print-only-inline {
              display: inline !important;
            }
          </style>
        </head>
        <body>
          <div style="width:100%;padding:0;margin:0;">
            ${content}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
              }, 400);
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handlePrint = () => {
    try {
      const isInIframe = window.self !== window.top;
      if (isInIframe) {
        openPrintWindow();
      } else {
        window.print();
      }
    } catch (err) {
      console.warn('Direct print failed, attempting popup window...', err);
      openPrintWindow();
    }
  };

  const handleShareWhatsApp = () => {
    const phone = student.parentPhone.replace(/[^0-9]/g, '');
    const cleanPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
    const isGrade8or9 = isGrade8or9Student(student, classes);
    const msg = encodeURIComponent(
      `*LAPORAN PERKEMBANGAN TAHFIZH & METODE UMMI*\n` +
      `*SMP ISLAM AL AZHAR 21 SUKOHARJO*\n` +
      `Periode: ${periodTitle} (${academicYear})\n\n` +
      `*Nama Santri:* ${formatStudentDisplayName(studentNameInput || student.name)}\n` +
      `*NIS/NISN:* ${student.nis} / ${student.nisn}\n` +
      `*Kelas:* ${studentClass?.name || '8 E'}\n` +
      `*Halaqah:* ${halaqahType}\n\n` +
      `*I. Ketercapaian Tahfizh:* ${suratAyatCapaian} (Target: ${targetSuratAyat}${isKelasA789 ? ` | Jumlah Hafalan: ${jumlahHafalanText || '-'}` : ''})\n` +
      (isGrade8or9 
        ? `*II. Status Pembelajaran UMMI:* Tidak Mengikuti (Khusus Kelas 7)\n`
        : `*II. Capaian UMMI:* ${ummiCapaianDescription} (Nilai: ${ummiNilaiScore || '-'})\n`) +
      `*III. Kedisiplinan:* A: ${alphaCount}, I: ${izinCount}, S: ${sakitCount}\n\n` +
      `*Catatan Guru Pembimbing:* "${teacherNotes}"\n\n` +
      `_Laporan lengkap dapat diunduh di Portal Wali Santri SMPI Al Azhar 21._`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  // Find next and prev student index within sortedNavStudents
  const currentIndex = sortedNavStudents.findIndex(s => s.id === student.id);
  const prevStudent = currentIndex > 0 ? sortedNavStudents[currentIndex - 1] : null;
  const nextStudent = currentIndex >= 0 && currentIndex < sortedNavStudents.length - 1 ? sortedNavStudents[currentIndex + 1] : null;

  return (
    <div className="space-y-6 print:space-y-0 print:m-0 print:p-0">
      
      {/* SCREEN CONTROLS BAR (Hidden during print) */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer text-xs font-bold"
            >
              ← Kembali
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold">
                Format Resmi Sekolah
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Raport Individu: {student.name}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              NIS: <strong className="text-slate-700">{student.nis}</strong> • Kelas: <strong className="text-slate-700">{studentClass?.name || 'Kelas'}</strong> • Wali: {student.parentName}
            </p>
          </div>
        </div>

        {/* Student Switcher & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Wali with single child: Show badge */}
          {isWali && allStudents.length <= 1 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Raport Resmi Santri Pribadi</span>
            </div>
          )}

          {/* Wali with multiple children (siblings): Allow switching only between siblings */}
          {isWali && allStudents.length > 1 && onSelectStudent && (
            <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl p-1.5 border border-slate-200">
              <span className="text-[11px] font-bold text-slate-600 pl-1.5">Pilih Ananda:</span>
              <select
                value={student.id}
                onChange={(e) => onSelectStudent(e.target.value)}
                className="bg-white text-xs font-bold text-slate-800 px-2 py-1 rounded-lg border border-slate-200 focus:outline-none"
              >
                {allStudents.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.nis})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Admin / Guru: Full switcher across classes and students */}
          {!isWali && allStudents.length > 1 && onSelectStudent && (
            <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl p-1.5 border border-slate-200">
              {/* Filter Rombel Kelas */}
              {classes.length > 0 && (
                <select
                  value={selectedClassFilter}
                  onChange={(e) => {
                    const newClassId = e.target.value;
                    setSelectedClassFilter(newClassId);
                    const firstInClass = allStudents.find(s => !newClassId || s.classId === newClassId);
                    if (firstInClass) onSelectStudent(firstInClass.id);
                  }}
                  className="bg-white text-[11px] font-bold text-slate-800 px-2 py-1 rounded-lg border border-slate-200 focus:outline-none max-w-[130px]"
                >
                  <option value="">Semua Kelas</option>
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>Kelas {c.name}</option>
                  ))}
                </select>
              )}

              {/* Prev / Next & Student Select */}
              <div className="flex items-center bg-white rounded-lg border border-slate-200">
                <button
                  disabled={!prevStudent}
                  onClick={() => prevStudent && onSelectStudent(prevStudent.id)}
                  className="p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  title="Siswa Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                <select
                  value={student.id}
                  onChange={(e) => onSelectStudent(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 px-2 py-1 focus:outline-none max-w-[170px] truncate"
                >
                  {sortedNavStudents.map(s => {
                    const cls = classes.find(c => c.id === s.classId);
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name} {cls ? `(${cls.name})` : ''}
                      </option>
                    );
                  })}
                </select>

                <button
                  disabled={!nextStudent}
                  onClick={() => nextStudent && onSelectStudent(nextStudent.id)}
                  className="p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  title="Siswa Selanjutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 2 Pilihan Raport: Format 1 (Kelas 7 - Tahfizh & Ummi) & Format 2 (Kelas 8-9 - Tahfizh & Ibadah Sesuai PDF) */}
          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-300 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setRaportTemplateMode('kelas7')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                raportTemplateMode === 'kelas7'
                  ? 'bg-[#1E293B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
              title="Template Raport Tahfizh & Metode Ummi (Standar Kelas 7)"
            >
              <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Format 1: Kelas 7 (Tahfizh & Ummi)</span>
            </button>
            <button
              type="button"
              onClick={() => setRaportTemplateMode('kelas8_9')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                raportTemplateMode === 'kelas8_9'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
              title="Template Raport Tahfizh & Praktik Ibadah Harian Sesuai Lampiran PDF (Kelas 8 & 9)"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              <span>Format 2: Kelas 8-9 (Sesuai PDF)</span>
            </button>
          </div>

          {!isWali && (
            <button
              onClick={() => setIsCustomizing(!isCustomizing)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                isCustomizing 
                  ? 'bg-amber-500 text-slate-950 border-amber-600' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isCustomizing ? 'Tutup Editor' : 'Sesuaikan Nilai'}</span>
            </button>
          )}

          <button
            onClick={handleShareWhatsApp}
            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Kirim Ringkasan ke WhatsApp Wali"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Kirim ke WA</span>
          </button>

          {/* Tombol Cetak & Simpan PDF Terpisah & Handal */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveStudentRaport}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              title="Simpan target hafalan, jenis halaqah, dan seluruh data raport santri ini ke database"
            >
              <Save className="w-4 h-4 text-emerald-100" />
              <span>Simpan Data Raport</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadPdf}
              className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 disabled:bg-slate-600 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              title="Unduh file raport dalam format PDF Folio/F4 langsung ke perangkat"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 text-[#D4AF37] animate-spin" />
              ) : (
                <Download className="w-4 h-4 text-[#D4AF37]" />
              )}
              <span>{isGeneratingPdf ? 'Membuat PDF...' : 'Simpan PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              title="Buka dialog pencetakan printer dokumen raport"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Cetak Raport</span>
            </button>
          </div>
        </div>
      </div>

      {/* NOTIFIKASI STATUS PROSES PDF / CETAK */}
      {(isGeneratingPdf || pdfSuccessMessage || printStatusMessage) && (
        <div className="no-print space-y-2 animate-in fade-in transition-all">
          {isGeneratingPdf && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold flex items-center gap-2.5 shadow-xs">
              <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
              <div>
                <p className="font-bold">Sedang Merender Raport ke Dokumen PDF Folio/F4...</p>
                <p className="text-[11px] text-blue-700">Menyiapkan layout 215 × 330 mm, menyematkan bingkai, dan data santri {student.name}. File akan otomatis terunduh.</p>
              </div>
            </div>
          )}

          {pdfSuccessMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{pdfSuccessMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setPdfSuccessMessage('')}
                className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {printStatusMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{printStatusMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setPrintStatusMessage('')}
                className="text-amber-800 hover:text-amber-950 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* CUSTOMIZATION DRAWER / FORM (If teacher wants to customize values before printing) */}
      {isCustomizing && (
        <div className="bg-amber-50/80 border border-amber-200 p-5 rounded-2xl text-xs space-y-4 no-print animate-in fade-in">
          <div className="flex items-center justify-between border-b border-amber-200/80 pb-2">
            <h3 className="font-bold text-amber-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Editor Data Raport (Tersimpan Permanen ke Database)
            </h3>
            <span className="text-[11px] text-amber-800">Ubah nilai, target hafalan & jenis halaqah langsung di sini</span>
          </div>

          {/* Quick Action Save Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-emerald-50 border border-emerald-300 rounded-xl shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-950 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Target hafalan, jenis halaqah, dan evaluasi raport tersimpan ke database santri {student.name}</span>
            </div>
            <button
              type="button"
              onClick={handleSaveStudentRaport}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Perubahan Raport</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Santri (Data Murid):</label>
              <input
                type="text"
                value={studentNameInput}
                onChange={(e) => setStudentNameInput(e.target.value)}
                placeholder="Nama santri"
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[10px] text-slate-500 italic mt-0.5 block">Format rapi, tidak huruf kapital semua</span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Periode Semester / Term:</label>
              <select
                value={periodTitle}
                onChange={(e) => setPeriodTitle(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              >
                <option value="TENGAH SEMESTER 1">TENGAH SEMESTER 1 (Term 1 / PTS 1)</option>
                <option value="AKHIR SEMESTER 1">AKHIR SEMESTER 1 (Term 2 / PAS 1)</option>
                <option value="TENGAH SEMESTER 2">TENGAH SEMESTER 2 (Term 3 / PTS 2)</option>
                <option value="AKHIR SEMESTER 2">AKHIR SEMESTER 2 (Term 4 / PAS 2)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Tahun Ajaran:</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Halaqah Tahfizh:</label>
              <select
                value={halaqahType}
                onChange={(e) => {
                  const newType = e.target.value;
                  setHalaqahType(newType);
                  const updatedStudent: Student = {
                    ...student,
                    program: newType,
                    raportHalaqahType: newType,
                    targetSuratAyat: targetSuratAyat.trim(),
                    raportTargetHafalan: targetSuratAyat.trim(),
                    lastHafalan: suratAyatCapaian.trim(),
                    raportNotes: teacherNotes.trim(),
                    raportUmmiCapaian: ummiCapaianDescription.trim(),
                    raportUmmiNilai: ummiNilaiScore.trim(),
                    raportAlpha: alphaCount,
                    raportIzin: izinCount,
                    raportSakit: sakitCount
                  };
                  storageService.saveStudent(updatedStudent);
                  onUpdateStudent?.(updatedStudent);
                }}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Akselerasi">Akselerasi</option>
                <option value="Reguler">Reguler</option>
                <option value="Khusus">Khusus</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Capaian Surat / Ayat:</label>
              <input
                type="text"
                value={suratAyatCapaian}
                onChange={(e) => setSuratAyatCapaian(e.target.value)}
                onBlur={() => {
                  const updatedStudent: Student = {
                    ...student,
                    program: halaqahType,
                    raportHalaqahType: halaqahType,
                    targetSuratAyat: targetSuratAyat.trim(),
                    raportTargetHafalan: targetSuratAyat.trim(),
                    lastHafalan: suratAyatCapaian.trim(),
                    raportNotes: teacherNotes.trim(),
                    raportUmmiCapaian: ummiCapaianDescription.trim(),
                    raportUmmiNilai: ummiNilaiScore.trim(),
                    raportAlpha: alphaCount,
                    raportIzin: izinCount,
                    raportSakit: sakitCount
                  };
                  storageService.saveStudent(updatedStudent);
                  onUpdateStudent?.(updatedStudent);
                }}
                placeholder="Contoh: Al-Muzzammil : 9"
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>
          </div>

          {/* Row 2: Target, Jumlah Hafalan / Keterangan, & Ketidakhadiran */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-slate-700">Target Hafalan:</label>
                {isClass7Bto7E(student, classes, studentClass) && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Term 1 Kelas 7B–7E: Al-Kautsar : 3
                  </span>
                )}
              </div>
              <input
                type="text"
                value={targetSuratAyat}
                onChange={(e) => setTargetSuratAyat(e.target.value)}
                onBlur={() => {
                  const updatedStudent: Student = {
                    ...student,
                    program: halaqahType,
                    raportHalaqahType: halaqahType,
                    targetSuratAyat: targetSuratAyat.trim(),
                    raportTargetHafalan: targetSuratAyat.trim(),
                    lastHafalan: suratAyatCapaian.trim(),
                    raportJumlahHafalan: jumlahHafalanText.trim(),
                    raportKeteranganTahfizh: keteranganTahfizh.trim(),
                    raportNotes: teacherNotes.trim(),
                    raportUmmiCapaian: ummiCapaianDescription.trim(),
                    raportUmmiNilai: ummiNilaiScore.trim(),
                    raportAlpha: alphaCount,
                    raportIzin: izinCount,
                    raportSakit: sakitCount
                  };
                  storageService.saveStudent(updatedStudent);
                  onUpdateStudent?.(updatedStudent);
                }}
                placeholder="Contoh: Al-Kautsar : 3"
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-emerald-500"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextTarget = 'Al-Kautsar : 3';
                    setTargetSuratAyat(nextTarget);
                    const updatedStudent: Student = {
                      ...student,
                      program: halaqahType,
                      raportHalaqahType: halaqahType,
                      targetSuratAyat: nextTarget,
                      raportTargetHafalan: nextTarget,
                      lastHafalan: suratAyatCapaian.trim(),
                      raportJumlahHafalan: jumlahHafalanText.trim(),
                      raportKeteranganTahfizh: keteranganTahfizh.trim(),
                      raportNotes: teacherNotes.trim(),
                      raportUmmiCapaian: ummiCapaianDescription.trim(),
                      raportUmmiNilai: ummiNilaiScore.trim(),
                      raportAlpha: alphaCount,
                      raportIzin: izinCount,
                      raportSakit: sakitCount
                    };
                    storageService.saveStudent(updatedStudent);
                    onUpdateStudent?.(updatedStudent);
                  }}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition cursor-pointer"
                >
                  Set Al-Kautsar : 3
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const count = storageService.applyTargetHafalan7Bto7E('Al-Kautsar : 3');
                    if (isClass7Bto7E(student, classes, studentClass)) {
                      setTargetSuratAyat('Al-Kautsar : 3');
                      onUpdateStudent?.({
                        ...student,
                        targetSuratAyat: 'Al-Kautsar : 3',
                        raportTargetHafalan: 'Al-Kautsar : 3'
                      });
                    }
                    setSaveSuccessMessage(`Target Hafalan Term 1 "Al-Kautsar : 3" diterapkan untuk ${count} santri Kelas 7B–7E!`);
                    setTimeout(() => setSaveSuccessMessage(''), 4000);
                  }}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition cursor-pointer"
                  title="Terapkan target hafalan Term 1 Al-Kautsar : 3 ke seluruh santri Kelas 7B s/d 7E"
                >
                  Terapkan ke Semua 7B–7E
                </button>
              </div>
            </div>

            {isKelasA789 ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">Jumlah Hafalan:</label>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                    Khusus 7A/8A/9A
                  </span>
                </div>
                <input
                  type="text"
                  value={jumlahHafalanText}
                  onChange={(e) => setJumlahHafalanText(e.target.value)}
                  onBlur={() => persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh);
                    }
                  }}
                  placeholder="Contoh: 2 Juz / Juz 30 & 29"
                  className="w-full p-2 bg-white border border-amber-400 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-amber-800 mt-0.5 block">
                  Menggantikan kolom Keterangan pada raport kelas {studentClass?.name || 'A'}.
                </span>
              </div>
            ) : (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan Capaian:</label>
                <input
                  type="text"
                  value={keteranganTahfizh}
                  onChange={(e) => setKeteranganTahfizh(e.target.value)}
                  onBlur={() => persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh);
                    }
                  }}
                  placeholder="Contoh: Tercapai / Sesuai Target"
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Alpha (A):</label>
              <input
                type="number"
                min="0"
                value={alphaCount}
                onChange={(e) => setAlphaCount(Number(e.target.value))}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Izin (I):</label>
              <input
                type="number"
                min="0"
                value={izinCount}
                onChange={(e) => setIzinCount(Number(e.target.value))}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Sakit (S):</label>
              <input
                type="number"
                min="0"
                value={sakitCount}
                onChange={(e) => setSakitCount(Number(e.target.value))}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
              />
            </div>
          </div>

          {/* Row 3: Capaian UMMI (Jilid/Tilawah/Gharib/Tajwid & Nilai Huruf) */}
          <div className="bg-white p-3.5 rounded-lg border border-amber-300 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BookMarked className="w-3.5 h-3.5 text-[#D4AF37]" />
                Capaian Metode Ummi Santri (Nilai Huruf Standar Ummi)
              </span>
              {isGrade8or9Student(student, classes) ? (
                <span className="text-[10px] bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded font-medium">
                  Kebijakan TP Ini: Kelas 8 & 9 Tidak Mengikuti Pembelajaran Ummi
                </span>
              ) : (student.currentUmmiJilid && student.currentUmmiJilid !== '-') || latestUmmiRecord ? (
                (() => {
                  const pSync = parseUmmiCapaian(ummiCapaianDescription, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah);
                  return (
                    <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                      ✓ Tersinkronisasi Otomatis: {pSync.jilid}{' '}
                      {isUmmiAlQuranLevel(pSync.jilid) ? `— ${pSync.surahAyah}` : `hal. ${pSync.page}`} (Grade {ummiNilaiScore})
                    </span>
                  );
                })()
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  Capaian UMMI (Jilid / Tilawah Al-Qur'an / Gharib / Tajwid):
                </label>
                {!isGrade8or9Student(student, classes) && (() => {
                  const currentParsed = parseUmmiCapaian(ummiCapaianDescription, student.currentUmmiJilid, student.currentUmmiPage, student.currentUmmiSurahAyah);
                  const currentIsAlQuran = isUmmiAlQuranLevel(currentParsed.jilid);
                  return (
                    <div className="flex flex-wrap items-center gap-1">
                      {['Pra-TK', 'Jilid 1', 'Jilid 2', 'Jilid 3', 'Jilid 4', 'Jilid 5', 'Jilid 6', "Al-Qur'an", 'Gharib', 'Tajwid', 'Turjuman', 'Munaqosyah', 'Tahfizh'].map((j) => {
                        const isActive = currentParsed.jilid.toLowerCase() === j.toLowerCase();
                        return (
                          <button
                            key={j}
                            type="button"
                            onClick={() => {
                              if (isUmmiAlQuranLevel(j)) {
                                const curSurahAyah = currentParsed.surahAyah || getStudentUmmiSurahAyah(student, latestUmmiRecord);
                                const nextDesc = formatUmmiRaportCapaian(j, undefined, curSurahAyah);
                                setUmmiCapaianDescription(nextDesc);
                                persistUmmiQuickChange(nextDesc, ummiNilaiScore);
                              } else {
                                const page = currentParsed.page || student.currentUmmiPage || 1;
                                const nextDesc = `${j} halaman ${page}`;
                                setUmmiCapaianDescription(nextDesc);
                                persistUmmiQuickChange(nextDesc, ummiNilaiScore);
                              }
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition cursor-pointer ${
                              isActive
                                ? 'bg-[#1E293B] text-[#D4AF37] border-slate-900 shadow-2xs'
                                : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {j}
                          </button>
                        );
                      })}
                      {currentIsAlQuran ? (
                        <div className="flex flex-wrap items-center gap-1 ml-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <span className="text-[10px] font-bold text-emerald-800">Tilawah:</span>
                          <select
                            value=""
                            onChange={(e) => {
                              const sObj = SURAH_LIST.find(s => s.number === Number(e.target.value));
                              if (sObj) {
                                const newSurahAyah = `${sObj.name} : 1-${Math.min(10, sObj.totalAyahs)}`;
                                const nextDesc = formatUmmiRaportCapaian("Al-Qur'an", undefined, newSurahAyah);
                                setUmmiCapaianDescription(nextDesc);
                                persistUmmiQuickChange(nextDesc, ummiNilaiScore);
                              }
                            }}
                            className="text-[10px] font-semibold bg-white border border-emerald-300 rounded px-1 py-0.5 max-w-[110px]"
                            title="Pilih Surat Al-Qur'an cepat"
                          >
                            <option value="">Pilih Surat...</option>
                            {SURAH_LIST.map(s => (
                              <option key={s.number} value={s.number}>{s.number}. {s.name}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={currentParsed.surahAyah}
                            onChange={(e) => {
                              const nextDesc = formatUmmiRaportCapaian("Al-Qur'an", undefined, e.target.value);
                              setUmmiCapaianDescription(nextDesc);
                            }}
                            onBlur={(e) => {
                              const nextDesc = formatUmmiRaportCapaian("Al-Qur'an", undefined, e.target.value);
                              setUmmiCapaianDescription(nextDesc);
                              persistUmmiQuickChange(nextDesc, ummiNilaiScore);
                            }}
                            placeholder="Al-Baqarah : 1-25"
                            className="w-32 text-[11px] font-bold bg-white border border-emerald-300 rounded px-1.5 py-0.5"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 ml-1 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-600">Hal:</span>
                          <input
                            type="number"
                            min={1}
                            max={604}
                            value={currentParsed.page}
                            onChange={(e) => {
                              const newPage = Math.max(1, parseInt(e.target.value, 10) || 1);
                              const nextDesc = `${currentParsed.jilid} halaman ${newPage}`;
                              setUmmiCapaianDescription(nextDesc);
                              persistUmmiQuickChange(nextDesc, ummiNilaiScore);
                            }}
                            className="w-12 text-center text-[11px] font-bold bg-white border border-slate-300 rounded px-1 py-0.5"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
                <input
                  type="text"
                  value={ummiCapaianDescription}
                  onChange={(e) => setUmmiCapaianDescription(e.target.value)}
                  onBlur={(e) => persistUmmiQuickChange(e.target.value, ummiNilaiScore)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      persistUmmiQuickChange(ummiCapaianDescription, ummiNilaiScore);
                    }
                  }}
                  placeholder="Contoh: Jilid 1 halaman 13 atau Al-Qur'an — Al-Baqarah : 1-25"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nilai Capaian UMMI (Huruf):
                </label>
                <div className="flex flex-wrap gap-1 mb-1.5">
                  {(['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D'] as GradeLetter[]).map((ltr) => (
                    <button
                      key={ltr}
                      type="button"
                      onClick={() => {
                        setUmmiNilaiScore(ltr);
                        persistUmmiQuickChange(ummiCapaianDescription, ltr);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[11px] font-black border transition cursor-pointer ${
                        ummiNilaiScore === ltr 
                          ? 'bg-[#1E293B] text-[#D4AF37] border-slate-900 ring-2 ring-[#D4AF37]/50 shadow-xs' 
                          : 'bg-slate-50 hover:bg-amber-100 text-slate-800 border-slate-200'
                      }`}
                    >
                      {ltr}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={ummiNilaiScore}
                  onChange={(e) => setUmmiNilaiScore(e.target.value)}
                  onBlur={(e) => persistUmmiQuickChange(ummiCapaianDescription, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      persistUmmiQuickChange(ummiCapaianDescription, ummiNilaiScore);
                    }
                  }}
                  placeholder="Contoh: A atau B+"
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-black text-xs text-center text-slate-900"
                />
              </div>
            </div>

            {/* Quick selector from Ummi input history */}
            {studentUmmiRecords.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] text-slate-500 font-semibold block mb-1">
                  Pilih dari riwayat input pembelajaran Ummi ananda:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {studentUmmiRecords.slice(0, 5).map((r) => {
                    const letter = getGradeFromScore(r.score).letter;
                    const recIsAlQuran = isUmmiAlQuranLevel(r.jilid);
                    const recShort = recIsAlQuran ? getUmmiRecordCapaianShort(r) : `hal. ${r.page}`;
                    const nextDesc = formatUmmiRaportCapaian(r.jilid, r.page, recIsAlQuran ? recShort : undefined);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setUmmiCapaianDescription(nextDesc);
                          setUmmiNilaiScore(letter);
                          persistUmmiQuickChange(nextDesc, letter);
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-semibold border transition cursor-pointer flex items-center gap-1 ${
                          ummiCapaianDescription === nextDesc
                            ? 'bg-amber-100 text-amber-950 border-amber-400 font-bold'
                            : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                        }`}
                        title={`Klik untuk mengisi raport dengan data setoran tanggal ${r.date}`}
                      >
                        <span>{r.jilid} {recIsAlQuran ? `— ${recShort}` : recShort}</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-amber-900 font-black">Grade {letter}</span>
                        <span className="text-[10px] text-slate-400">({r.date})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Row 4: Catatan Pembimbing */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold text-slate-700">Catatan Pembimbing / Evaluasi:</label>
              <button
                type="button"
                onClick={() => setTeacherNotes(getDefaultNotesForStudent(student))}
                className="text-[11px] text-blue-700 hover:text-blue-900 font-semibold underline cursor-pointer"
                title="Sesuaikan nama santri dalam catatan secara otomatis"
              >
                🔄 Sesuaikan Nama Lengkap ({student.name})
              </button>
            </div>
            <textarea
              rows={2}
              value={teacherNotes}
              onChange={(e) => setTeacherNotes(e.target.value)}
              className="w-full p-2.5 bg-white border border-slate-300 rounded-lg font-normal text-xs"
            />
          </div>

          {/* Tombol Simpan Perubahan Raport Santri Ini */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSaveStudentRaport}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md transition"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Seluruh Data Raport {student.name}</span>
            </button>
          </div>

          {/* Editor Praktik Ibadah & Wali Kelas (Khusus Format Kelas 8 & 9 Sesuai Lampiran PDF) */}
          <div className="p-4 bg-white rounded-xl border border-amber-300 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between border-b border-amber-100 pb-2">
              <span className="font-extrabold text-amber-950 flex items-center gap-1.5 text-xs">
                <Award className="w-4 h-4 text-amber-600" />
                Penilaian Praktik Ibadah Harian (Format Raport Kelas 8 & 9 Sesuai PDF)
              </span>
              <span className="text-[10px] text-slate-500">Nilai Angka 0–100 & Konversi Predikat Otomatis</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  1. Gerakan & Bacaan Shalat
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={ibadahShalatScore}
                    onChange={(e) => setIbadahShalatScore(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-16 p-1.5 bg-white border border-slate-300 rounded font-bold text-center text-xs"
                  />
                  <span className="text-xs font-black text-amber-900 bg-amber-100 px-2 py-1 rounded">
                    Predikat: {getGradeFromScore(ibadahShalatScore).letter}
                  </span>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  2. Dzikir & Do'a Shalat
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={ibadahDzikirScore}
                    onChange={(e) => setIbadahDzikirScore(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-16 p-1.5 bg-white border border-slate-300 rounded font-bold text-center text-xs"
                  />
                  <span className="text-xs font-black text-amber-900 bg-amber-100 px-2 py-1 rounded">
                    Predikat: {getGradeFromScore(ibadahDzikirScore).letter}
                  </span>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                <label className="block text-[11px] font-bold text-slate-800 mb-1">
                  3. Do'a-do'a Harian
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={ibadahDoaScore}
                    onChange={(e) => setIbadahDoaScore(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-16 p-1.5 bg-white border border-slate-300 rounded font-bold text-center text-xs"
                  />
                  <span className="text-xs font-black text-amber-900 bg-amber-100 px-2 py-1 rounded">
                    Predikat: {getGradeFromScore(ibadahDoaScore).letter}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">Wali Kelas:</span>
                <input
                  type="text"
                  value={waliKelasName}
                  onChange={(e) => setWaliKelasName(e.target.value)}
                  placeholder="Nama Wali Kelas"
                  className="p-1 px-2 bg-white border border-slate-300 rounded text-xs font-bold w-48"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700">NIK:</span>
                <input
                  type="text"
                  value={waliKelasNik}
                  onChange={(e) => setWaliKelasNik(e.target.value)}
                  placeholder="NIK Wali Kelas"
                  className="p-1 px-2 bg-white border border-slate-300 rounded text-xs font-mono w-32"
                />
              </div>
            </div>
          </div>

          {/* Row 5: Pengaturan Tanggal & Tanda Tangan */}
          <div className="border-t border-amber-200/80 pt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-950 text-xs">Pengaturan Tanda Tangan & Format Raport:</span>
              <button
                type="button"
                onClick={handleSaveRaportConfig}
                className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition shadow-xs"
              >
                <Save className="w-3 h-3" />
                <span>Simpan ke Pengaturan Admin</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tanggal Terbit Raport:</label>
                <input
                  type="text"
                  value={cityDate}
                  onChange={(e) => setCityDate(e.target.value)}
                  placeholder="Sukoharjo, 20 Desember 2026"
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg font-medium text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kepala Sekolah & NIK:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={headmasterName}
                    onChange={(e) => setHeadmasterName(e.target.value)}
                    placeholder="Nama Kepala Sekolah"
                    className="w-2/3 p-2 bg-white border border-slate-300 rounded-lg font-semibold text-xs"
                  />
                  <input
                    type="text"
                    value={headmasterNik}
                    onChange={(e) => setHeadmasterNik(e.target.value)}
                    placeholder="NIK"
                    className="w-1/3 p-2 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Koordinator Tahfizh & NIK:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tahfizhCoordinatorName}
                    onChange={(e) => setTahfizhCoordinatorName(e.target.value)}
                    placeholder="Nama Koordinator"
                    className="w-2/3 p-2 bg-white border border-slate-300 rounded-lg font-semibold text-xs"
                  />
                  <input
                    type="text"
                    value={tahfizhCoordinatorNik}
                    onChange={(e) => setTahfizhCoordinatorNik(e.target.value)}
                    placeholder="NIK"
                    className="w-1/3 p-2 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Row 6: Quick Upload Logo Yayasan, Kaligrafi Bismillah, & Bingkai Raport */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-amber-200/60">
              {/* Logo Yayasan Kanan */}
              <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {yayasanLogoUrl ? (
                      <img src={yayasanLogoUrl} alt="Logo Yayasan" className="w-full h-full object-contain p-0.5" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-slate-400 opacity-60" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 text-[11px] block truncate">Logo Yayasan</span>
                    <span className="text-[10px] text-slate-500">
                      {yayasanLogoUrl ? 'Terpasang' : 'Kosong'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <label className="px-2 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer flex items-center gap-1">
                    <Upload className="w-3 h-3 text-[#D4AF37]" />
                    <span>{yayasanLogoUrl ? 'Ganti' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleYayasanLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {yayasanLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveYayasanLogo}
                      className="p-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition cursor-pointer"
                      title="Hapus Logo Yayasan"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Kaligrafi Bismillah PNG */}
              <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {bismillahImgUrl ? (
                      <img src={bismillahImgUrl} alt="Bismillah PNG" className="w-full h-full object-contain p-0.5" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-slate-400 opacity-60" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 text-[11px] block truncate">Bismillah (PNG)</span>
                    <span className="text-[10px] text-slate-500">
                      {bismillahImgUrl ? 'Terpasang' : 'Belum upload'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <label className="px-2 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer flex items-center gap-1">
                    <Upload className="w-3 h-3 text-[#D4AF37]" />
                    <span>{bismillahImgUrl ? 'Ganti' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleBismillahUpload}
                      className="hidden"
                    />
                  </label>
                  {bismillahImgUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveBismillah}
                      className="p-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition cursor-pointer"
                      title="Hapus Bismillah PNG"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Bingkai Raport PNG */}
              <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                    {raportFrameUrl ? (
                      <img src={raportFrameUrl} alt="Bingkai Raport PNG" className="w-full h-full object-contain p-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 opacity-60" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-800 text-[11px] block truncate">Bingkai (PNG)</span>
                    <span className="text-[10px] text-slate-500">
                      {raportFrameUrl ? 'Aktif' : 'Tanpa bingkai'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <label className="px-2 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer flex items-center gap-1">
                    <Upload className="w-3 h-3 text-[#D4AF37]" />
                    <span>{raportFrameUrl ? 'Ganti' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/png"
                      onChange={handleRaportFrameUpload}
                      className="hidden"
                    />
                  </label>
                  {raportFrameUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveRaportFrame}
                      className="p-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition cursor-pointer"
                      title="Hapus Bingkai PNG"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Row 7: Tanda Tangan Online Kepala Sekolah & Koordinator Tahfizh */}
            <div className="pt-2 border-t border-amber-200/60">
              <span className="text-[11px] font-bold text-amber-950 block mb-2">
                Tanda Tangan Online / Digital (Format PNG Disarankan Transparan):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* TTD Kepala Sekolah */}
                <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-16 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {headmasterSignatureUrl ? (
                        <img
                          src={headmasterSignatureUrl}
                          alt="TTD Kepsek"
                          className="w-full h-full object-contain p-0.5"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-slate-400 opacity-60" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 text-[11px] block truncate">TTD Kepala Sekolah</span>
                      <span className="text-[10px] text-slate-500">
                        {headmasterSignatureUrl ? 'Sudah Diunggah' : 'Belum Ada TTD'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <label className="px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer flex items-center gap-1 shadow-2xs">
                      <Upload className="w-3 h-3 text-[#D4AF37]" />
                      <span>{headmasterSignatureUrl ? 'Ganti' : 'Upload TTD'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleHeadmasterSignatureUpload}
                        className="hidden"
                      />
                    </label>
                    {headmasterSignatureUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveHeadmasterSignature}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition cursor-pointer"
                        title="Hapus TTD Kepala Sekolah"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* TTD Koordinator Tahfizh */}
                <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-16 h-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {tahfizhCoordinatorSignatureUrl ? (
                        <img
                          src={tahfizhCoordinatorSignatureUrl}
                          alt="TTD Koordinator"
                          className="w-full h-full object-contain p-0.5"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-slate-400 opacity-60" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-800 text-[11px] block truncate">TTD Koordinator Tahfizh</span>
                      <span className="text-[10px] text-slate-500">
                        {tahfizhCoordinatorSignatureUrl ? 'Sudah Diunggah' : 'Belum Ada TTD'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <label className="px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer flex items-center gap-1 shadow-2xs">
                      <Upload className="w-3 h-3 text-[#D4AF37]" />
                      <span>{tahfizhCoordinatorSignatureUrl ? 'Ganti' : 'Upload TTD'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleTahfizhCoordinatorSignatureUpload}
                        className="hidden"
                      />
                    </label>
                    {tahfizhCoordinatorSignatureUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveTahfizhCoordinatorSignature}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 transition cursor-pointer"
                        title="Hapus TTD Koordinator"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE OFFICIAL RAPORT CONTAINER - STRICT FOLIO / F4 (215 x 330 mm)    */}
      {/* ========================================================================= */}
      <div className="flex justify-center overflow-x-auto py-2 print:block print:p-0 print:m-0">
        <div 
          ref={printAreaRef}
          className="raport-sheet bg-white text-slate-900 relative shadow-xl print:shadow-none print:m-0"
          style={{ 
            width: '215mm', 
            height: '330mm',
            minHeight: '330mm',
            maxHeight: '330mm',
            padding: '16mm 18mm 14mm 18mm',
            fontFamily: "'Times New Roman', Times, serif" 
          }}
        >
          {/* BINGKAI RAPORT (UPLOAD MANUAL FORMAT PNG, MENGGANTIKAN LINE BINGKAI LAMA) */}
          {raportFrameUrl && (
            <img
              src={raportFrameUrl}
              alt="Bingkai Raport PNG"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none z-0 select-none"
            />
          )}

          {/* INNER REPORT CONTENT - JARAK TULISAN & LOGO DENGAN BORDER 0,5 CM */}
          <div 
            className="raport-inner-content relative z-10 h-full flex flex-col justify-between gap-2.5 text-[12.5px] leading-snug"
            style={{ padding: '0.5cm' }}
          >
            
            {/* HEADER: LOGO SEKOLAH (KIRI) - BISMILLAH PNG (TENGAH) - LOGO YAYASAN MAKARIMA (KANAN) */}
            <div className="flex items-center justify-between gap-4 border-b border-transparent pb-1">
              {/* Left Logo: Sekolah (Al Azhar 21) - Proporsional */}
              <div className="w-24 flex justify-start items-center shrink-0">
                <LogoAlAzhar 
                  size={80} 
                  customLogoUrl={settings.customLogoUrl} 
                  className="w-[80px] h-[80px] object-contain drop-shadow-xs" 
                />
              </div>

              {/* Center Bismillah PNG (Ukuran Proporsional Tidak Terlalu Besar) */}
              <div className="flex-1 px-2 flex flex-col items-center justify-center min-h-[56px]">
                {bismillahImgUrl ? (
                  <img
                    src={bismillahImgUrl}
                    alt="Kaligrafi Bismillah"
                    className="h-9 sm:h-10 max-w-[180px] object-contain mx-auto select-none"
                  />
                ) : (
                  <div className="no-print flex flex-col items-center justify-center p-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-slate-400 text-center w-full max-w-[200px]">
                    <span className="text-[10px] font-bold text-slate-600">Kaligrafi Bismillah (PNG)</span>
                    <label className="text-[9px] text-[#D4AF37] font-bold underline cursor-pointer mt-0.5">
                      + Upload Bismillah PNG
                      <input
                        type="file"
                        accept="image/png"
                        onChange={handleBismillahUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Right Logo: Yayasan Makarima - Proporsional */}
              <div className="w-24 flex justify-end items-center shrink-0">
                {yayasanLogoUrl ? (
                  <img 
                    src={yayasanLogoUrl} 
                    alt="Logo Yayasan" 
                    className="w-[80px] h-[80px] object-contain" 
                  />
                ) : (
                  <div className="no-print w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-[9px] text-slate-400 text-center p-1 bg-slate-50/70">
                    <span className="font-semibold text-slate-500">Logo Yayasan</span>
                    <label className="text-[#D4AF37] font-bold underline cursor-pointer text-[8px] mt-0.5">
                      + Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleYayasanLogoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* DOCUMENT TITLE (BERBEDA SESUAI PILIHAN TEMPLATE RAPORT) */}
            <div className="text-center space-y-0.5 pt-0.5">
              <h1 className="text-[14.5px] sm:text-[15.5px] font-black uppercase tracking-tight text-slate-950">
                {raportTemplateMode === 'kelas8_9'
                  ? "LAPORAN PROGRAM TAHFIZHUL QUR'AN DAN IBADAH HARIAN"
                  : "LAPORAN PROGRAM TAHFIZHUL QUR'AN"}
              </h1>
              <h2 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-tight text-slate-900">
                SMP ISLAM AL AZHAR 21 SUKOHARJO
              </h2>
              <div className="inline-block border-b-2 border-slate-900 pb-0.5 mt-0.5">
                <p className="text-[12px] sm:text-[12.5px] font-extrabold uppercase text-slate-900">
                  {periodTitle}
                </p>
              </div>
              <p className="text-[11.5px] font-bold text-slate-800">
                Tahun Ajaran {academicYear}
              </p>
            </div>

            {/* IDENTITAS SANTRI */}
            <div className="pt-1 text-[12.5px]">
              <table className="w-full border-none">
                <tbody>
                  <tr>
                    <td className="w-36 py-1 font-bold text-slate-900">Nama</td>
                    <td className="w-4 text-center font-bold">:</td>
                    <td className="py-1 font-bold text-slate-900">
                      {formatStudentDisplayName(studentNameInput || student.name)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 font-bold text-slate-900">No. Induk / NISN</td>
                    <td className="text-center font-bold">:</td>
                    <td className="py-1 font-bold text-slate-800 font-mono text-[12px]">
                      {student.nis} / {student.nisn || '0128437712'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 font-bold text-slate-900">Kelas</td>
                    <td className="text-center font-bold">:</td>
                    <td className="py-1 font-bold text-slate-900">{studentClass?.name || '8 E'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-bold text-slate-900">Halaqah Tahfizh</td>
                    <td className="text-center font-bold">:</td>
                    <td className="py-1 font-bold text-slate-900">{halaqahType}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* ========================================================================= */}
            {/* KONTEN SESUAI FORMAT TERPILIH:                                           */}
            {/* FORMAT 1: KELAS 7 (Tahfizh, Ummi, Kedisiplinan, Catatan, Kepsek & Koord) */}
            {/* FORMAT 2: KELAS 8-9 (Tahfizh, Kedisiplinan, Ibadah, Catatan, Kepsek & WK) */}
            {/* ========================================================================= */}
            {raportTemplateMode === 'kelas8_9' ? (
              /* FORMAT 2: KELAS 8 DAN 9 SESUAI CONTOH PDF RESMI */
              <>
                {/* I. KETERCAPAIAN TAHFIZH */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    I. &nbsp; Ketercapaian Tahfizh
                  </h3>

                  <table className="w-full text-center text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-900">
                        <th colSpan={3} className="py-2 px-3 font-bold text-slate-900">
                          Capaian Tahfizhul Qur'an
                        </th>
                      </tr>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 w-1/3">Surat / Ayat</th>
                        <th className="py-2 px-3 border-r border-slate-900 w-1/3">Target</th>
                        <th className="py-2 px-3 w-1/3">{isKelasA789 ? 'Jumlah Hafalan' : 'Keterangan'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-900">
                        <td className="py-2.5 px-3 border-r border-slate-900 font-semibold">{suratAyatCapaian}</td>
                        <td className="py-2.5 px-3 border-r border-slate-900 font-semibold">{targetSuratAyat}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {isKelasA789 ? (
                            !isWali ? (
                              <>
                                <input
                                  type="text"
                                  value={jumlahHafalanText}
                                  onChange={(e) => setJumlahHafalanText(e.target.value)}
                                  onBlur={() => persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  placeholder="Input jumlah hafalan..."
                                  title="Klik untuk input/edit manual Jumlah Hafalan (Khusus 7A, 8A, 9A)"
                                  className="no-print w-full text-center font-semibold text-slate-800 bg-transparent hover:bg-amber-50/70 focus:bg-amber-50 border border-dashed border-transparent hover:border-amber-300 focus:border-amber-500 rounded px-1.5 py-0.5 focus:outline-none transition"
                                />
                                <span className="hidden print:inline print-only-inline">{jumlahHafalanText || '-'}</span>
                              </>
                            ) : (
                              <span>{jumlahHafalanText || '-'}</span>
                            )
                          ) : (
                            <span>{keteranganTahfizh}</span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* II. KEDISIPLINAN */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    II. &nbsp; Kedisiplinan
                  </h3>

                  <table className="w-full text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 w-1/2 text-center">Ketidakhadiran</th>
                        <th className="py-2 px-3 w-1/2 text-center">Pelanggaran</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {/* Left: Ketidakhadiran list */}
                        <td className="p-3 border-r border-slate-900 align-top">
                          <div className="space-y-1 px-4 font-mono text-[12.5px]">
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">A</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{alphaCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">I</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{izinCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">S</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{sakitCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                          </div>
                        </td>

                        {/* Right: Pelanggaran */}
                        <td className="p-3 text-center align-middle font-medium text-slate-800">
                          {pelanggaranNotes}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* III. IBADAH (PRAKTIK IBADAH - SESUAI LAMPIRAN PDF RESMI) */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    III. &nbsp; Ibadah
                  </h3>

                  <table className="w-full text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-900 text-slate-900">
                        <th colSpan={4} className="py-2 px-3 text-center font-bold text-[12.5px]">
                          Praktik Ibadah
                        </th>
                      </tr>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 text-center w-12">No</th>
                        <th className="py-2 px-3 border-r border-slate-900 text-left">Materi Ibadah</th>
                        <th className="py-2 px-3 border-r border-slate-900 text-center w-28">Nilai Angka</th>
                        <th className="py-2 px-3 text-center w-28">Predikat</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-900">
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-bold">1</td>
                        <td className="py-2 px-3 border-r border-slate-900 font-semibold text-slate-900">
                          Gerakan dan Bacaan Shalat
                        </td>
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-mono font-bold">
                          {ibadahShalatScore}
                        </td>
                        <td className="py-2 px-3 text-center font-bold font-mono">
                          {getGradeFromScore(ibadahShalatScore).letter}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-900">
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-bold">2</td>
                        <td className="py-2 px-3 border-r border-slate-900 font-semibold text-slate-900">
                          Bacaan Dzikir dan Do'a Setelah Shalat
                        </td>
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-mono font-bold">
                          {ibadahDzikirScore}
                        </td>
                        <td className="py-2 px-3 text-center font-bold font-mono">
                          {getGradeFromScore(ibadahDzikirScore).letter}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-bold">3</td>
                        <td className="py-2 px-3 border-r border-slate-900 font-semibold text-slate-900">
                          Do'a-do'a Harian
                        </td>
                        <td className="py-2 px-3 border-r border-slate-900 text-center font-mono font-bold">
                          {ibadahDoaScore}
                        </td>
                        <td className="py-2 px-3 text-center font-bold font-mono">
                          {getGradeFromScore(ibadahDoaScore).letter}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* IV. CATATAN */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    IV. &nbsp; Catatan Musyrif / Wali Kelas
                  </h3>

                  <div className="border border-slate-900 p-3 min-h-[68px] sm:min-h-[74px] text-[12px] text-slate-900 leading-relaxed">
                    {teacherNotes || '-'}
                  </div>
                </div>

                {/* TANDA TANGAN FORMAT 2: KEPALA SEKOLAH (KIRI) & WALI KELAS (KANAN) */}
                <div
                  className="raport-signature-grid pt-2.5 grid grid-cols-2 gap-4 text-center text-[12.5px] items-start"
                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}
                >
                  {/* Left Signature: Kepala Sekolah (Sesuai PDF) */}
                  <div className="flex flex-col items-center justify-between min-h-[108px]">
                    <div className="min-h-[38px] flex flex-col justify-start">
                      <p className="text-slate-800">Mengetahui,</p>
                      <p className="font-bold text-slate-950 uppercase">
                        KEPALA SMP ISLAM AL AZHAR 21 SUKOHARJO
                      </p>
                    </div>
                    
                    {/* Online Digital Signature Kepala Sekolah */}
                    <div className="relative w-full h-16 flex flex-col items-center justify-center my-0.5">
                      {headmasterSignatureUrl ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={headmasterSignatureUrl}
                            alt="Tanda Tangan Kepala Sekolah"
                            className="h-16 max-w-[145px] object-contain select-none -mb-2.5 relative z-10"
                          />
                          <button
                            type="button"
                            onClick={handleRemoveHeadmasterSignature}
                            title="Hapus Tanda Tangan"
                            className="no-print absolute -top-1 -right-5 p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full opacity-0 group-hover:opacity-100 transition shadow-xs cursor-pointer z-20"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-14 flex items-center justify-center">
                          <label className="no-print text-[10.5px] text-[#D4AF37] hover:text-amber-700 font-bold cursor-pointer border border-dashed border-amber-300 hover:border-amber-500 rounded-lg px-2.5 py-1 bg-amber-50/60 transition flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>+ Upload TTD Kepsek</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleHeadmasterSignatureUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-slate-950 underline underline-offset-2">
                        {headmasterName}
                      </p>
                      <p className="text-[11.5px] font-mono text-slate-800 mt-0.5">
                        NIK. {headmasterNik}
                      </p>
                    </div>
                  </div>

                  {/* Right Signature: Wali Kelas (Sesuai PDF) */}
                  <div className="flex flex-col items-center justify-between min-h-[108px]">
                    <div className="min-h-[38px] flex flex-col justify-start">
                      <p className="text-slate-800">{cityDate}</p>
                      <p className="font-bold text-slate-950">
                        Wali Kelas {studentClass?.name || '8A'}
                      </p>
                    </div>
                    
                    {/* Online Digital Signature Wali Kelas */}
                    <div className="relative w-full h-16 flex flex-col items-center justify-center my-0.5">
                      {waliKelasSignatureUrl ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={waliKelasSignatureUrl}
                            alt="Tanda Tangan Wali Kelas"
                            className="h-16 max-w-[145px] object-contain select-none -mb-2.5 relative z-10"
                          />
                          <button
                            type="button"
                            onClick={handleRemoveWaliKelasSignature}
                            title="Hapus Tanda Tangan"
                            className="no-print absolute -top-1 -right-5 p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full opacity-0 group-hover:opacity-100 transition shadow-xs cursor-pointer z-20"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-14 flex items-center justify-center">
                          <label className="no-print text-[10.5px] text-[#D4AF37] hover:text-amber-700 font-bold cursor-pointer border border-dashed border-amber-300 hover:border-amber-500 rounded-lg px-2.5 py-1 bg-amber-50/60 transition flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>+ Upload TTD Wali Kelas</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleWaliKelasSignatureUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-slate-950 underline underline-offset-2">
                        {waliKelasName}
                      </p>
                      <p className="text-[11.5px] font-mono text-slate-800 mt-0.5">
                        NIK. {waliKelasNik}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* FORMAT 1: KELAS 7 (TAHFIZH & METODE UMMI) */
              <>
                {/* I. KETERCAPAIAN TAHFIZH */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    I. &nbsp; Ketercapaian Tahfizh
                  </h3>

                  <table className="w-full text-center text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-900">
                        <th colSpan={3} className="py-2 px-3 font-bold text-slate-900">
                          Capaian Tahfizhul Qur'an
                        </th>
                      </tr>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 w-1/3">Surat / Ayat</th>
                        <th className="py-2 px-3 border-r border-slate-900 w-1/3">Target</th>
                        <th className="py-2 px-3 w-1/3">{isKelasA789 ? 'Jumlah Hafalan' : 'Keterangan'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-900">
                        <td className="py-2.5 px-3 border-r border-slate-900 font-semibold">{suratAyatCapaian}</td>
                        <td className="py-2.5 px-3 border-r border-slate-900 font-semibold">{targetSuratAyat}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {isKelasA789 ? (
                            !isWali ? (
                              <>
                                <input
                                  type="text"
                                  value={jumlahHafalanText}
                                  onChange={(e) => setJumlahHafalanText(e.target.value)}
                                  onBlur={() => persistTahfizhColumnChange(jumlahHafalanText, keteranganTahfizh)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.currentTarget.blur();
                                    }
                                  }}
                                  placeholder="Input jumlah hafalan..."
                                  title="Klik untuk input/edit manual Jumlah Hafalan (Khusus 7A, 8A, 9A)"
                                  className="no-print w-full text-center font-semibold text-slate-800 bg-transparent hover:bg-amber-50/70 focus:bg-amber-50 border border-dashed border-transparent hover:border-amber-300 focus:border-amber-500 rounded px-1.5 py-0.5 focus:outline-none transition"
                                />
                                <span className="hidden print:inline print-only-inline">{jumlahHafalanText || '-'}</span>
                              </>
                            ) : (
                              <span>{jumlahHafalanText || '-'}</span>
                            )
                          ) : (
                            <span>{keteranganTahfizh}</span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* II. PERKEMBANGAN INDIVIDU METODE UMMI */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    II. &nbsp; Perkembangan Individu Metode Ummi
                  </h3>

                  <table className="w-full text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-900 text-slate-900">
                        <th colSpan={2} className="py-2 px-3 text-center font-bold text-[12.5px]">
                          Capaian UMMI
                        </th>
                      </tr>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 text-left w-8/12 font-bold">
                          Jilid/Tilawah/Gharib/Tajwid
                        </th>
                        <th className="py-2 px-3 text-center w-4/12 font-bold">
                          Nilai
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-2.5 px-3 border-r border-slate-900 font-normal text-slate-900">
                          {ummiCapaianDescription}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold font-mono text-slate-900 text-[13px]">
                          {(() => {
                            if (!ummiNilaiScore || ummiNilaiScore === '-') return '-';
                            const num = Number(ummiNilaiScore);
                            if (!isNaN(num) && num > 0) {
                              return getGradeFromScore(num).letter;
                            }
                            return ummiNilaiScore;
                          })()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* III. KEDISIPLINAN */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    III. &nbsp; Kedisiplinan
                  </h3>

                  <table className="w-full text-[12.5px] border border-slate-900 border-collapse">
                    <thead>
                      <tr className="bg-white border-b border-slate-900 text-slate-900 font-bold">
                        <th className="py-2 px-3 border-r border-slate-900 w-1/2 text-center">Ketidakhadiran</th>
                        <th className="py-2 px-3 w-1/2 text-center">Pelanggaran</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {/* Left: Ketidakhadiran list */}
                        <td className="p-3 border-r border-slate-900 align-top">
                          <div className="space-y-1 px-4 font-mono text-[12.5px]">
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">A</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{alphaCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">I</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{izinCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                            <div className="flex">
                              <span className="w-8 font-bold font-sans">S</span>
                              <span className="w-4 text-center">:</span>
                              <span className="font-bold">{sakitCount}</span>
                              <span className="ml-2 font-sans text-slate-700">kali</span>
                            </div>
                          </div>
                        </td>

                        {/* Right: Pelanggaran */}
                        <td className="p-3 text-center align-middle font-medium text-slate-800">
                          {pelanggaranNotes}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* IV. CATATAN */}
                <div className="space-y-1 pt-0.5">
                  <h3 className="font-bold text-[13px] text-slate-950">
                    IV. &nbsp; Catatan
                  </h3>

                  <div className="border border-slate-900 p-3 min-h-[72px] sm:min-h-[78px] text-[12px] text-slate-900 leading-relaxed">
                    {teacherNotes || '-'}
                  </div>
                </div>

                {/* TANDA TANGAN FORMAT 1: KEPALA SEKOLAH & KOORDINATOR TAHFIZH */}
                <div
                  className="raport-signature-grid pt-2.5 grid grid-cols-2 gap-4 text-center text-[12.5px] items-start"
                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}
                >
                  {/* Left Signature: Kepala Sekolah */}
                  <div className="flex flex-col items-center justify-between min-h-[108px]">
                    <div className="min-h-[38px] flex flex-col justify-start">
                      <p className="text-slate-800">Mengetahui,</p>
                      <p className="font-bold text-slate-950">
                        Kepala SMP Islam Al Azhar 21
                      </p>
                    </div>
                    
                    {/* Online Digital Signature Kepala Sekolah */}
                    <div className="relative w-full h-16 flex flex-col items-center justify-center my-0.5">
                      {headmasterSignatureUrl ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={headmasterSignatureUrl}
                            alt="Tanda Tangan Kepala Sekolah"
                            className="h-16 max-w-[145px] object-contain select-none -mb-2.5 relative z-10"
                          />
                          <button
                            type="button"
                            onClick={handleRemoveHeadmasterSignature}
                            title="Hapus Tanda Tangan"
                            className="no-print absolute -top-1 -right-5 p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full opacity-0 group-hover:opacity-100 transition shadow-xs cursor-pointer z-20"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-14 flex items-center justify-center">
                          <label className="no-print text-[10.5px] text-[#D4AF37] hover:text-amber-700 font-bold cursor-pointer border border-dashed border-amber-300 hover:border-amber-500 rounded-lg px-2.5 py-1 bg-amber-50/60 transition flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>+ Upload TTD Kepsek</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleHeadmasterSignatureUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-slate-950 underline underline-offset-2">
                        {headmasterName}
                      </p>
                      <p className="text-[11.5px] font-mono text-slate-800 mt-0.5">
                        NIK. {headmasterNik}
                      </p>
                    </div>
                  </div>

                  {/* Right Signature: Koordinator Tahfizh */}
                  <div className="flex flex-col items-center justify-between min-h-[108px]">
                    <div className="min-h-[38px] flex flex-col justify-start">
                      <p className="text-slate-800">{cityDate}</p>
                      <p className="font-bold text-slate-950">
                        Koordinator Tahfizh
                      </p>
                    </div>
                    
                    {/* Online Digital Signature Koordinator Tahfizh */}
                    <div className="relative w-full h-16 flex flex-col items-center justify-center my-0.5">
                      {tahfizhCoordinatorSignatureUrl ? (
                        <div className="relative group flex items-center justify-center">
                          <img
                            src={tahfizhCoordinatorSignatureUrl}
                            alt="Tanda Tangan Koordinator Tahfizh"
                            className="h-16 max-w-[145px] object-contain select-none -mb-2.5 relative z-10"
                          />
                          <button
                            type="button"
                            onClick={handleRemoveTahfizhCoordinatorSignature}
                            title="Hapus Tanda Tangan"
                            className="no-print absolute -top-1 -right-5 p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full opacity-0 group-hover:opacity-100 transition shadow-xs cursor-pointer z-20"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-14 flex items-center justify-center">
                          <label className="no-print text-[10.5px] text-[#D4AF37] hover:text-amber-700 font-bold cursor-pointer border border-dashed border-amber-300 hover:border-amber-500 rounded-lg px-2.5 py-1 bg-amber-50/60 transition flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>+ Upload TTD Koordinator</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleTahfizhCoordinatorSignatureUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="font-bold text-slate-950 underline underline-offset-2">
                        {tahfizhCoordinatorName}
                      </p>
                      <p className="text-[11.5px] font-mono text-slate-800 mt-0.5">
                        NIK. {tahfizhCoordinatorNik}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      </div>

    </div>
  );
};
