import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Calendar,
  Table2,
  Edit3,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  Sparkles,
  Paintbrush,
  Layers,
  Eye,
  Filter,
  Users,
  UserCheck,
  BookOpen,
  GraduationCap,
  CheckSquare,
  MessageSquare,
  AlertTriangle,
  Clock,
  Lock,
  Send,
  Hash,
  Calculator
} from 'lucide-react';
import {
  KaldikData,
  KaldikCategory,
  KaldikCellStyle,
  ProsemSheet,
  ProsemRow,
  ProsemReviewStatus,
  INITIAL_KALDIK_DATA,
  INITIAL_KALDIK_REGULER_DATA,
  INITIAL_PROSEM_SHEETS,
  normalizeAcademicYear
} from '../data/kaldikProsemData';
import { storageService } from '../services/storageService';
import { Role, User, Teacher, HalaqahGroup } from '../types';
import { useConfirm } from './ConfirmDialog';
import {
  isProsemReviewer,
  getProsemReviewerRoleLabel,
  filterProsemSheetsForUser,
  getNormalizedProsemReviewStatus,
  formatProsemReviewTimestamp
} from '../utils/prosemAccess';
import {
  isEffectiveDayCell,
  getNextEffectiveNumber,
  recalculateKaldikEffective,
  computeSemesterEffectiveTotals
} from '../utils/kaldikCalc';

interface KaldikSectionProps {
  userRole: Role;
  onOpenQuickView?: (category?: KaldikCategory, academicYear?: string) => void;
  isDirectEdit?: boolean;
}

export const KaldikSection: React.FC<KaldikSectionProps> = ({
  userRole,
  onOpenQuickView,
  isDirectEdit = false
}) => {
  const confirmDialog = useConfirm();
  const canEdit = userRole === 'admin' || userRole === 'guru';
  const [activeCategory, setActiveCategory] = useState<KaldikCategory>('tahfizh');
  const [availableYears, setAvailableYears] = useState<string[]>(() =>
    storageService.getAvailableKaldikYears()
  );
  const [selectedYear, setSelectedYear] = useState<string>(() =>
    normalizeAcademicYear(storageService.getSettings().academicYear || '2026/2027')
  );
  const [showAddYearForm, setShowAddYearForm] = useState<boolean>(false);
  const [newYearInput, setNewYearInput] = useState<string>('2029/2030');

  const [kaldik, setKaldik] = useState<KaldikData>(() =>
    recalculateKaldikEffective(storageService.getKaldikData('tahfizh', selectedYear))
  );
  const [isEditing, setIsEditing] = useState<boolean>(isDirectEdit);

  useEffect(() => {
    if (isDirectEdit) {
      setIsEditing(true);
    }
  }, [isDirectEdit]);

  useEffect(() => {
    const unsubscribe = storageService.onSyncChange(() => {
      if (!isEditing) {
        setAvailableYears(storageService.getAvailableKaldikYears());
        setKaldik(recalculateKaldikEffective(storageService.getKaldikData(activeCategory, selectedYear)));
      }
    });
    return () => {
      unsubscribe();
    };
  }, [activeCategory, selectedYear, isEditing]);

  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  const handleSwitchCategory = (cat: KaldikCategory) => {
    setActiveCategory(cat);
    const data = recalculateKaldikEffective(storageService.getKaldikData(cat, selectedYear));
    setKaldik(data);
    setBatchMonthId(data.months[0]?.id || (cat === 'reguler' ? 'reg-m-juli' : 'm-juli'));
    setIsEditing(false);
  };

  const handleSwitchAcademicYear = (year: string) => {
    const norm = normalizeAcademicYear(year);
    setSelectedYear(norm);
    const data = recalculateKaldikEffective(storageService.getKaldikData(activeCategory, norm));
    setKaldik(data);
    setBatchMonthId(data.months[0]?.id || (activeCategory === 'reguler' ? 'reg-m-juli' : 'm-juli'));
    setIsEditing(false);
  };

  const handleAddCustomYear = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeAcademicYear(newYearInput);
    const updatedYears = storageService.addCustomKaldikYear(norm);
    setAvailableYears(updatedYears);
    setShowAddYearForm(false);
    handleSwitchAcademicYear(norm);
    showSavedMessage(`Tahun Ajaran ${norm} berhasil ditambahkan untuk Kaldik.`);
  };

  // Selected brush / quick input tool for Kaldik cells
  const [activeBrushStyle, setActiveBrushStyle] = useState<KaldikCellStyle | 'keep' | 'auto_active'>('auto_active');
  const [batchMonthId, setBatchMonthId] = useState<string>(kaldik.months[0]?.id || 'm-juli');
  const [batchStartDay, setBatchStartDay] = useState<number>(1);
  const [batchEndDay, setBatchEndDay] = useState<number>(5);
  const [batchText, setBatchText] = useState<string>('');
  const [batchAutoNumberStart, setBatchAutoNumberStart] = useState<string>('');
  const [batchStyle, setBatchStyle] = useState<KaldikCellStyle>('normal');

  const showSavedMessage = (msg: string) => {
    setSaveBanner(msg);
    setTimeout(() => setSaveBanner(null), 3500);
  };

  const handleSaveKaldik = () => {
    const synced = recalculateKaldikEffective(kaldik);
    setKaldik(synced);
    storageService.saveKaldikData(synced, activeCategory, selectedYear);
    setAvailableYears(storageService.getAvailableKaldikYears());
    setIsEditing(false);
    showSavedMessage(
      `Kalender Pendidikan (${activeCategory === 'reguler' ? 'Kelas Reguler' : 'Kelas Tahfizh'} • TA ${selectedYear}) berhasil disimpan dengan total hari efektif otomatis.`
    );
  };

  const handleResetKaldik = async () => {
    const ok = await confirmDialog({
      title: 'Reset Kalender Pendidikan ke Standar?',
      message: 'Apakah Anda yakin ingin mengembalikan Kalender Pendidikan ini ke data standar awal?',
      itemName: `${activeCategory === 'reguler' ? 'Kelas Reguler' : 'Kelas Tahfizh'} • TA ${selectedYear}`,
      note: 'Perubahan khusus yang sudah Anda edit pada tahun ajaran ini akan tertimpa.',
      confirmLabel: 'Ya, Reset Kaldik',
      variant: 'warning'
    });
    if (!ok) return;
    const fresh = recalculateKaldikEffective(storageService.resetKaldikData(activeCategory, selectedYear));
    setKaldik(fresh);
    showSavedMessage(
      `Kalender Pendidikan (${activeCategory === 'reguler' ? 'Kelas Reguler' : 'Kelas Tahfizh'} • TA ${selectedYear}) dikembalikan ke data standar.`
    );
  };

  const nextSem1Num = useMemo(() => getNextEffectiveNumber(kaldik.months, 1), [kaldik.months]);
  const nextSem2Num = useMemo(() => getNextEffectiveNumber(kaldik.months, 2), [kaldik.months]);

  const handleAutoToggleActiveDay = (monthId: string, monthIdx: number, day: number) => {
    if (!canEdit || !isEditing) return;
    const semester: 1 | 2 = monthIdx < 6 ? 1 : 2;
    setKaldik(prev => {
      const targetMonth = prev.months.find(m => m.id === monthId);
      if (!targetMonth) return prev;
      const currentCell = targetMonth.days[day] || { text: '', style: 'normal' };
      const currentStyle = currentCell.style || 'normal';
      if (currentStyle === 'invalid_black' || currentStyle === 'sunday_red') {
        return prev;
      }

      const alreadyActive = isEffectiveDayCell(currentCell);
      const tempNum = alreadyActive ? '' : String(getNextEffectiveNumber(prev.months, semester));

      const updated: KaldikData = {
        ...prev,
        months: prev.months.map(m => {
          if (m.id !== monthId) return m;
          return {
            ...m,
            days: {
              ...m.days,
              [day]: {
                text: tempNum,
                style: 'normal'
              }
            }
          };
        })
      };

      return recalculateKaldikEffective(updated, { renumber: true });
    });
  };

  const handleRenumberAllSemesters = () => {
    setKaldik(prev => {
      const synced = recalculateKaldikEffective(prev, { renumber: true });
      const s1 = getNextEffectiveNumber(synced.months, 1) - 1;
      const s2 = getNextEffectiveNumber(synced.months, 2) - 1;
      showSavedMessage(
        `Urutan hari aktif diperbarui otomatis: Semester 1 (1–${s1}) • Semester 2 (1–${s2}). Jangan lupa klik Simpan.`
      );
      return synced;
    });
  };

  const handleRecalculateEffectiveOnly = () => {
    setKaldik(prev => {
      const synced = recalculateKaldikEffective(prev);
      const s1Total = computeSemesterEffectiveTotals(synced.semester1Effective).totalDays;
      const s2Total = computeSemesterEffectiveTotals(synced.semester2Effective).totalDays;
      showSavedMessage(
        `Total hari efektif dihitung ulang: Semester 1 = ${s1Total} hari • Semester 2 = ${s2Total} hari.`
      );
      return synced;
    });
  };

  const handleCellTextChange = (monthId: string, day: number, newText: string) => {
    setKaldik(prev => {
      const updated: KaldikData = {
        ...prev,
        months: prev.months.map(m => {
          if (m.id !== monthId) return m;
          const currentCell = m.days[day] || { text: '', style: 'normal' };
          const nextStyle: KaldikCellStyle =
            activeBrushStyle === 'keep' || activeBrushStyle === 'auto_active'
              ? currentCell.style || 'normal'
              : activeBrushStyle;
          return {
            ...m,
            days: {
              ...m.days,
              [day]: {
                text: newText,
                style: nextStyle
              }
            }
          };
        })
      };
      return recalculateKaldikEffective(updated);
    });
  };

  const handleCellStyleCycle = (monthId: string, day: number) => {
    if (!canEdit || !isEditing) return;
    const order: KaldikCellStyle[] = ['normal', 'sunday_red', 'holiday_text_red', 'invalid_black'];
    setKaldik(prev => {
      const updated: KaldikData = {
        ...prev,
        months: prev.months.map(m => {
          if (m.id !== monthId) return m;
          const currentCell = m.days[day] || { text: '', style: 'normal' };
          const nextStyle: KaldikCellStyle =
            activeBrushStyle !== 'keep' && activeBrushStyle !== 'auto_active'
              ? activeBrushStyle
              : order[(order.indexOf(currentCell.style || 'normal') + 1) % order.length];
          return {
            ...m,
            days: {
              ...m.days,
              [day]: {
                ...currentCell,
                style: nextStyle
              }
            }
          };
        })
      };
      return recalculateKaldikEffective(updated, { renumber: activeBrushStyle === 'auto_active' });
    });
  };

  const handleApplyBatchRange = () => {
    const start = Math.max(1, Math.min(31, batchStartDay));
    const end = Math.max(start, Math.min(31, batchEndDay));
    const useAutoNumber = batchAutoNumberStart.trim() !== '';
    let autoCounter = useAutoNumber ? parseInt(batchAutoNumberStart, 10) : null;

    setKaldik(prev => {
      const updated: KaldikData = {
        ...prev,
        months: prev.months.map(m => {
          if (m.id !== batchMonthId) return m;
          const updatedDays = { ...m.days };
          for (let d = start; d <= end; d++) {
            let cellText = batchText;
            if (autoCounter !== null && !isNaN(autoCounter)) {
              cellText = String(autoCounter);
              autoCounter++;
            }
            updatedDays[d] = {
              text: cellText,
              style: batchStyle
            };
          }
          return { ...m, days: updatedDays };
        })
      };
      return recalculateKaldikEffective(updated, { renumber: useAutoNumber });
    });
    showSavedMessage(`Rentang tanggal ${start}–${end} berhasil diperbarui & hari efektif dihitung otomatis.`);
  };

  const handleEffectiveWeekChange = (
    semester: 1 | 2,
    monthIndex: number,
    weekIndex: number,
    val: string,
    isJam = false
  ) => {
    const parsed = val.trim() === '' ? null : Number(val);
    const key = semester === 1 ? 'semester1Effective' : 'semester2Effective';
    setKaldik(prev => {
      const list = [...prev[key]];
      const item = { ...list[monthIndex] };
      if (isJam) {
        const jamWeeks: [number | null, number | null, number | null, number | null, number | null] = [
          ...(item.jamWeeks || [null, null, null, null, null])
        ] as any;
        jamWeeks[weekIndex] = isNaN(parsed as number) ? null : parsed;
        item.jamWeeks = jamWeeks;
      } else {
        const weeks: [number | null, number | null, number | null, number | null, number | null] = [
          ...item.weeks
        ] as any;
        weeks[weekIndex] = isNaN(parsed as number) ? null : parsed;
        item.weeks = weeks;
      }
      list[monthIndex] = item;
      return { ...prev, [key]: list };
    });
  };

  const handleExportKaldikExcel = () => {
    const synced = recalculateKaldikEffective(kaldik);
    const s1Totals = computeSemesterEffectiveTotals(synced.semester1Effective);
    const s2Totals = computeSemesterEffectiveTotals(synced.semester2Effective);
    const wb = XLSX.utils.book_new();
    const headerRow =
      activeCategory === 'reguler'
        ? ['Bulan / Tgl.', ...Array.from({ length: 31 }, (_, i) => String(i + 1))]
        : ['NO', 'BULAN', ...Array.from({ length: 31 }, (_, i) => String(i + 1))];
    const rows: (string | number)[][] = [
      [synced.title],
      [synced.schoolName],
      [synced.academicYear],
      [synced.semesterLabel],
      headerRow
    ];

    synced.months.forEach((m, idx) => {
      const r: (string | number)[] =
        activeCategory === 'reguler' ? [m.monthName] : [idx + 1, m.monthName];
      for (let d = 1; d <= 31; d++) {
        const cell = m.days[d];
        r.push(cell?.style === 'invalid_black' ? 'X' : cell?.text || '');
      }
      rows.push(r);
    });

    rows.push([]);
    if (activeCategory === 'reguler') {
      const buildHorizontalEffectiveRows = (
        title: string,
        effList: typeof synced.semester1Effective
      ) => {
        rows.push([title]);
        const mHeader: (string | number)[] = [];
        const wHeader: (string | number)[] = [];
        const vRow: (string | number)[] = [];
        const sumRow: (string | number)[] = [];
        let grandTotal = 0;

        effList.forEach(item => {
          mHeader.push(item.monthName, '', '', '', '');
          wHeader.push(1, 2, 3, 4, 5);
          let monthSum = 0;
          item.weeks.forEach(w => {
            vRow.push(typeof w === 'number' && w > 0 ? w : '');
            if (typeof w === 'number' && w > 0) monthSum += w;
          });
          grandTotal += monthSum;
          sumRow.push(monthSum, '', '', '', '');
        });
        mHeader.push('JML');
        wHeader.push('');
        vRow.push(grandTotal);
        sumRow.push('');
        rows.push(mHeader, wHeader, vRow, sumRow);
      };

      buildHorizontalEffectiveRows(
        "HARI EFEKTIF PEMBELAJARAN AL QUR'AN SEMESTER 1",
        synced.semester1Effective
      );
      rows.push([]);
      buildHorizontalEffectiveRows(
        "HARI EFEKTIF PEMBELAJARAN AL QUR'AN SEMESTER 2",
        synced.semester2Effective
      );
    } else {
      const appendTahfizhEffectiveSection = (
        label: string,
        effList: typeof synced.semester1Effective,
        totals: ReturnType<typeof computeSemesterEffectiveTotals>
      ) => {
        rows.push([`PERHITUNGAN HARI & JAM EFEKTIF ${label.toUpperCase()}`]);
        rows.push([
          'Bulan',
          'Pekan 1 (Hari)', 'Pekan 2 (Hari)', 'Pekan 3 (Hari)', 'Pekan 4 (Hari)', 'Pekan 5 (Hari)',
          'Jml Hari Efektif', 'Jml Pekan Efektif',
          'Pekan 1 (Jam)', 'Pekan 2 (Jam)', 'Pekan 3 (Jam)', 'Pekan 4 (Jam)', 'Pekan 5 (Jam)',
          'Jml Jam Efektif', 'Jml Pekan Efektif'
        ]);
        effList.forEach(item => {
          const validWeeks = item.weeks.filter((w): w is number => typeof w === 'number' && w > 0);
          const sumDays = validWeeks.reduce((a, b) => a + b, 0);
          const jamList = item.jamWeeks || [null, null, null, null, null];
          const validJam = jamList.filter((w): w is number => typeof w === 'number' && w > 0);
          const sumJam = validJam.reduce((a, b) => a + b, 0);
          rows.push([
            item.monthName,
            item.weeks[0] ?? '-',
            item.weeks[1] ?? '-',
            item.weeks[2] ?? '-',
            item.weeks[3] ?? '-',
            item.weeks[4] ?? '-',
            sumDays,
            validWeeks.length,
            jamList[0] ?? '-',
            jamList[1] ?? '-',
            jamList[2] ?? '-',
            jamList[3] ?? '-',
            jamList[4] ?? '-',
            sumJam,
            validJam.length
          ]);
        });
        rows.push([
          `Total ${label}`,
          totals.weekTotals[0],
          totals.weekTotals[1],
          totals.weekTotals[2],
          totals.weekTotals[3],
          totals.weekTotals[4],
          totals.totalDays,
          totals.totalWeeks,
          totals.jamWeekTotals[0],
          totals.jamWeekTotals[1],
          totals.jamWeekTotals[2],
          totals.jamWeekTotals[3],
          totals.jamWeekTotals[4],
          totals.totalJam,
          totals.totalJamWeeks
        ]);
      };

      appendTahfizhEffectiveSection('Semester 1', synced.semester1Effective, s1Totals);
      rows.push([]);
      appendTahfizhEffectiveSection('Semester 2', synced.semester2Effective, s2Totals);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);
    const sheetName = activeCategory === 'reguler' ? 'Kaldik Reguler' : 'Kaldik Ummi';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const fileName = `Kaldik_${activeCategory === 'reguler' ? 'Reguler' : 'Tahfizh_Ummi'}_${selectedYear.replace('/', '_')}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // Totals for Semester 1 & Semester 2 (per pekan, per bulan, per semester)
  const sem1Stats = useMemo(
    () => computeSemesterEffectiveTotals(kaldik.semester1Effective),
    [kaldik.semester1Effective]
  );

  const sem2Stats = useMemo(
    () => computeSemesterEffectiveTotals(kaldik.semester2Effective),
    [kaldik.semester2Effective]
  );

  const yearlyStats = useMemo(() => ({
    totalDays: sem1Stats.totalDays + sem2Stats.totalDays,
    totalWeeks: sem1Stats.totalWeeks + sem2Stats.totalWeeks,
    totalJam: sem1Stats.totalJam + sem2Stats.totalJam,
    totalJamWeeks: sem1Stats.totalJamWeeks + sem2Stats.totalJamWeeks
  }), [sem1Stats, sem2Stats]);

  const handlePrintKaldik = () => {
    const styleEl = document.createElement('style');
    styleEl.id = 'kaldik-print-page-style';
    styleEl.innerHTML = `
      @page {
        size: landscape !important;
        margin: 5mm 6mm !important;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .kaldik-print-container {
          width: 100% !important;
          min-width: 0 !important;
          max-width: 100% !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          box-shadow: none !important;
        }
      }
    `;
    document.head.appendChild(styleEl);
    window.print();
    setTimeout(() => {
      const el = document.getElementById('kaldik-print-page-style');
      if (el) el.remove();
    }, 1200);
  };

  const leftLegends = kaldik.legends.filter(l => l.column === 'left');
  const rightLegends = kaldik.legends.filter(l => l.column === 'right');
  const maxLegendRows = Math.max(leftLegends.length, rightLegends.length);

  return (
    <div className="space-y-4">
      {/* Category & Tahun Ajaran Selector Bar */}
      <div className="no-print bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSwitchCategory('tahfizh')}
            className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
              activeCategory === 'tahfizh'
                ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Kaldik Kelas Tahfizh</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchCategory('reguler')}
            className={`px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 transition cursor-pointer ${
              activeCategory === 'reguler'
                ? 'bg-[#D4AF37] text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Kaldik Kelas Reguler (Al-Qur&apos;an Metode Ummi)</span>
          </button>
        </div>

        {/* Tahun Ajaran Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
            Tahun Ajaran:
          </span>
          <select
            value={selectedYear}
            onChange={e => handleSwitchAcademicYear(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#D4AF37] cursor-pointer"
          >
            {availableYears.map(yr => (
              <option key={yr} value={yr}>
                TA {yr}
              </option>
            ))}
          </select>

          {canEdit && !showAddYearForm && (
            <button
              type="button"
              onClick={() => {
                const lastYear = availableYears[availableYears.length - 1] || '2028/2029';
                const endY = parseInt(lastYear.split('/')[1] || '2029', 10);
                setNewYearInput(`${endY}/${endY + 1}`);
                setShowAddYearForm(true);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#D4AF37] border border-slate-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              title="Tambah Tahun Ajaran baru"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tahun Baru</span>
            </button>
          )}

          {canEdit && showAddYearForm && (
            <form onSubmit={handleAddCustomYear} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newYearInput}
                onChange={e => setNewYearInput(e.target.value)}
                placeholder="2029/2030"
                className="w-24 bg-slate-800 border border-[#D4AF37] text-white rounded-lg px-2 py-1 text-xs font-bold focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-[#D4AF37] text-slate-950 font-bold text-[11px] cursor-pointer"
              >
                Tambah
              </button>
              <button
                type="button"
                onClick={() => setShowAddYearForm(false)}
                className="px-2 py-1 rounded-lg bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
              >
                Batal
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Top Action Bar */}
      <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              {activeCategory === 'reguler'
                ? "Kalender Pendidikan Al-Qur'an Metode Ummi — Kelas Reguler"
                : "Kalender Pendidikan Al-Qur'an Metode Ummi — Kelas Tahfizh"}
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold">
              TA {selectedYear}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeCategory === 'reguler'
              ? `Jadwal pembelajaran reguler (2x pertemuan/pekan) dan perhitungan hari efektif khusus Tahun Ajaran ${selectedYear}.`
              : `Jadwal hari efektif harian, munaqosyah & ujian Ummi kelas tahfizh khusus Tahun Ajaran ${selectedYear}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenQuickView && (
            <button
              type="button"
              onClick={() => onOpenQuickView(activeCategory, selectedYear)}
              className="px-3.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-700" />
              <span>Pratinjau Dokumen</span>
            </button>
          )}

          {canEdit && (
            <>
              {!isEditing ? (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#1E293B] hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Input / Edit Kaldik</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSaveKaldik}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan Kaldik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKaldik(recalculateKaldikEffective(storageService.getKaldikData(activeCategory, selectedYear)));
                      setIsEditing(false);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
                  >
                    Selesai / Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleResetKaldik}
                    className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-xs flex items-center gap-1 transition cursor-pointer"
                    title="Kembalikan ke Kaldik Standar Tahun Ajaran Ini"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Standar</span>
                  </button>
                </>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleExportKaldikExcel}
            className="px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>

          <button
            type="button"
            onClick={handlePrintKaldik}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Kaldik</span>
          </button>
        </div>
      </div>

      {saveBanner && (
        <div className="no-print bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* Quick Batch Editor Toolbar when in Edit Mode */}
      {canEdit && isEditing && (
        <div className="no-print bg-amber-50/90 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-amber-200/80 pb-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-700" />
              <span className="text-xs font-bold text-amber-950">
                Panel Input Cepat Kalender Pendidikan (Mode Guru &amp; Admin)
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-bold flex items-center gap-1">
                <Hash className="w-3 h-3" />
                <span>Berikutnya: Sem 1 #{nextSem1Num} • Sem 2 #{nextSem2Num}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={handleRenumberAllSemesters}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-2xs"
                title="Urutkan ulang semua angka hari aktif di Semester 1 dan Semester 2 mulai dari 1"
              >
                <Hash className="w-3 h-3" />
                <span>Urutkan Ulang 1..N</span>
              </button>
              <button
                type="button"
                onClick={handleRecalculateEffectiveOnly}
                className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-2xs"
                title="Hitung ulang total hari efektif per pekan, per bulan, dan per semester"
              >
                <Calculator className="w-3 h-3" />
                <span>Hitung Ulang Efektif</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-slate-700 flex items-center gap-1 mr-1">
              <Paintbrush className="w-3.5 h-3.5 text-amber-700" />
              Mode Klik Sel:
            </span>
            {[
              { id: 'auto_active', label: 'Auto Hari Aktif (1, 2, ...)' },
              { id: 'keep', label: 'Ketik Teks / Kode' },
              { id: 'normal', label: 'Putih Normal' },
              { id: 'sunday_red', label: 'Merah Penuh (Minggu)' },
              { id: 'holiday_text_red', label: 'Teks Merah (Libur)' },
              { id: 'invalid_black', label: 'Hitam (Tgl Kosong)' }
            ].map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBrushStyle(b.id as any)}
                className={`px-2.5 py-1 rounded font-semibold transition cursor-pointer ${
                  activeBrushStyle === b.id
                    ? b.id === 'auto_active'
                      ? 'bg-emerald-700 text-white shadow-2xs ring-2 ring-emerald-300'
                      : 'bg-[#1E293B] text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-amber-300 hover:bg-amber-100'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Pilih Bulan</label>
              <select
                value={batchMonthId}
                onChange={e => setBatchMonthId(e.target.value)}
                className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
              >
                {kaldik.months.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.monthName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Dari Tgl</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={batchStartDay}
                  onChange={e => setBatchStartDay(Number(e.target.value))}
                  className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">S/d Tgl</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={batchEndDay}
                  onChange={e => setBatchEndDay(Number(e.target.value))}
                  className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Kode Kegiatan (LS/ASTS/ASAS/LU)
              </label>
              <input
                type="text"
                value={batchText}
                onChange={e => {
                  setBatchText(e.target.value);
                  if (e.target.value) setBatchAutoNumberStart('');
                }}
                placeholder="Misal: ASTS / LS / PUS"
                className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Atau Urut Hari Efektif Mulai #
              </label>
              <input
                type="number"
                value={batchAutoNumberStart}
                onChange={e => {
                  setBatchAutoNumberStart(e.target.value);
                  if (e.target.value) setBatchText('');
                }}
                placeholder="Misal: 1 (otomatis 1,2,3..)"
                className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Warna / Gaya Sel</label>
              <select
                value={batchStyle}
                onChange={e => setBatchStyle(e.target.value as KaldikCellStyle)}
                className="w-full p-2 bg-white border border-amber-300 rounded-lg font-semibold text-xs"
              >
                <option value="normal">Putih Normal</option>
                <option value="sunday_red">Merah Penuh (Hari Minggu)</option>
                <option value="holiday_text_red">Teks Merah (Libur)</option>
                <option value="invalid_black">Hitam (Tanggal Tidak Ada)</option>
              </select>
            </div>

            <div>
              <button
                type="button"
                onClick={handleApplyBatchRange}
                className="w-full py-2 px-3 bg-[#1E293B] hover:bg-slate-800 text-white font-bold rounded-lg shadow-xs transition cursor-pointer"
              >
                Terapkan ke Rentang
              </button>
            </div>
          </div>
          <p className="text-[11px] text-amber-900">
            Tips: Pada mode <strong>Auto Hari Aktif (1, 2, ...)</strong>, cukup klik kotak tanggal untuk menambah atau menghapus hari aktif — nomor otomatis berurutan mulai dari angka 1 setiap semester dan total hari efektif di bawah (per pekan, per bulan, per semester) langsung terhitung otomatis. Untuk menulis kode kegiatan (LS/ASTS/ASAS/LU), pilih mode <strong>Ketik Teks / Kode</strong>.
          </p>
        </div>
      )}

      {/* MAIN KALDIK SHEET */}
      <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-300 shadow-xs overflow-x-auto">
        <div className="min-w-[1060px] space-y-3 kaldik-print-container">
          {/* Header Box */}
          {activeCategory === 'reguler' ? (
            <div className="space-y-1.5 bg-white">
              <div className="text-center border-y-2 border-blue-500 py-1">
                {isEditing ? (
                  <input
                    type="text"
                    value={kaldik.title}
                    onChange={e => setKaldik({ ...kaldik, title: e.target.value })}
                    className="w-full max-w-xl text-center font-extrabold text-sm sm:text-base uppercase border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40"
                  />
                ) : (
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 tracking-wide uppercase underline decoration-slate-900 underline-offset-4">
                    {kaldik.title}
                  </h3>
                )}
              </div>
              <div className="text-center space-y-0.5">
                {isEditing ? (
                  <div className="max-w-md mx-auto space-y-1">
                    <input
                      type="text"
                      value={kaldik.schoolName}
                      onChange={e => setKaldik({ ...kaldik, schoolName: e.target.value })}
                      className="w-full text-center font-extrabold text-xs sm:text-sm uppercase border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40"
                    />
                    <input
                      type="text"
                      value={kaldik.academicYear}
                      onChange={e => setKaldik({ ...kaldik, academicYear: e.target.value })}
                      className="w-full text-center font-bold text-xs border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40"
                    />
                  </div>
                ) : (
                  <>
                    <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 tracking-wide uppercase">
                      {kaldik.schoolName}
                    </h4>
                    <div className="text-xs font-extrabold text-slate-900">{kaldik.academicYear}</div>
                  </>
                )}
              </div>
              <div className="text-xs font-bold text-slate-900">
                {isEditing ? (
                  <input
                    type="text"
                    value={kaldik.semesterLabel}
                    onChange={e => setKaldik({ ...kaldik, semesterLabel: e.target.value })}
                    className="font-bold text-xs border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40"
                  />
                ) : (
                  kaldik.semesterLabel
                )}
              </div>
            </div>
          ) : (
            <div className="border-2 border-slate-800 p-3 bg-white">
              <div className="text-center space-y-1">
                {isEditing ? (
                  <div className="max-w-xl mx-auto space-y-1.5">
                    <input
                      type="text"
                      value={kaldik.title}
                      onChange={e => setKaldik({ ...kaldik, title: e.target.value })}
                      className="w-full text-center font-extrabold text-sm sm:text-base uppercase border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                    />
                    <input
                      type="text"
                      value={kaldik.schoolName}
                      onChange={e => setKaldik({ ...kaldik, schoolName: e.target.value })}
                      className="w-full text-center font-extrabold text-sm sm:text-base uppercase border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                    />
                  </div>
                ) : (
                  <>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 tracking-wide uppercase">
                      {kaldik.title}
                    </h3>
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-900 tracking-wide uppercase">
                      {kaldik.schoolName}
                    </h4>
                  </>
                )}
              </div>

              <div className="mt-2 text-xs font-bold text-slate-900 space-y-0.5">
                {isEditing ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={kaldik.academicYear}
                      onChange={e => setKaldik({ ...kaldik, academicYear: e.target.value })}
                      className="font-bold text-xs border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                    />
                    <input
                      type="text"
                      value={kaldik.semesterLabel}
                      onChange={e => setKaldik({ ...kaldik, semesterLabel: e.target.value })}
                      className="font-bold text-xs border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                    />
                  </div>
                ) : (
                  <>
                    <div>{kaldik.academicYear}</div>
                    <div>{kaldik.semesterLabel}</div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 12 Months x 31 Days Grid Table */}
          <table className="w-full border-collapse border-2 border-slate-800 text-[11px]">
            <thead>
              {activeCategory === 'reguler' ? (
                <tr className="bg-slate-200 text-slate-900 font-extrabold">
                  <th className="border border-slate-800 px-2.5 py-1 text-left w-28">
                    Bulan / Tgl.
                  </th>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                    <th key={d} className="border border-slate-800 px-0.5 py-1 text-center w-7">
                      {d}
                    </th>
                  ))}
                </tr>
              ) : (
                <>
                  <tr className="bg-[#BDD7EE] text-slate-900 font-extrabold">
                    <th rowSpan={2} className="border border-slate-800 px-1.5 py-1 text-center w-8">
                      NO
                    </th>
                    <th rowSpan={2} className="border border-slate-800 px-2.5 py-1 text-center w-28">
                      BULAN
                    </th>
                    <th colSpan={31} className="border border-slate-800 py-1 text-center tracking-wider">
                      TANGGAL
                    </th>
                  </tr>
                  <tr className="bg-[#BDD7EE] text-slate-900 font-bold">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                      <th key={d} className="border border-slate-800 px-0.5 py-1 text-center w-7">
                        {d}
                      </th>
                    ))}
                  </tr>
                </>
              )}
            </thead>
            <tbody>
              {kaldik.months.map((month, mIdx) => (
                <tr key={month.id} className="h-6">
                  {activeCategory !== 'reguler' && (
                    <td className="border border-slate-800 text-center font-bold text-slate-900 bg-white">
                      {mIdx + 1}
                    </td>
                  )}
                  <td className="border border-slate-800 px-2 font-semibold text-slate-900 bg-white whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="text"
                        value={month.monthName}
                        onChange={e => {
                          const val = e.target.value;
                          setKaldik(prev => ({
                            ...prev,
                            months: prev.months.map(item =>
                              item.id === month.id ? { ...item, monthName: val } : item
                            )
                          }));
                        }}
                        className="w-full font-bold text-[11px] bg-amber-50/50 border-b border-amber-300 focus:outline-none"
                      />
                    ) : (
                      month.monthName
                    )}
                  </td>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(day => {
                    const cell = month.days[day] || { text: '', style: 'normal' };
                    const style = cell.style || 'normal';
                    const activeDay = isEffectiveDayCell(cell);
                    const nextNum = mIdx < 6 ? nextSem1Num : nextSem2Num;
                    const isAutoMode = isEditing && activeBrushStyle === 'auto_active';
                    const canAutoToggle =
                      isAutoMode && style !== 'invalid_black' && style !== 'sunday_red';

                    const cellBgClass =
                      style === 'invalid_black'
                        ? 'bg-slate-950 text-white'
                        : style === 'sunday_red'
                        ? 'bg-red-600 text-white font-bold'
                        : style === 'holiday_text_red'
                        ? 'bg-white text-red-600 font-bold'
                        : activeDay && isAutoMode
                        ? 'bg-emerald-50 text-emerald-950 font-bold hover:bg-rose-50'
                        : 'bg-white text-slate-900 font-semibold';

                    return (
                      <td
                        key={day}
                        onDoubleClick={() => handleCellStyleCycle(month.id, day)}
                        title={
                          isAutoMode
                            ? canAutoToggle
                              ? activeDay
                                ? `Tgl ${day} ${month.monthName} (Hari Aktif #${cell.text}): Klik untuk hapus & urutkan ulang`
                                : `Tgl ${day} ${month.monthName}: Klik untuk jadikan Hari Aktif (#${nextNum})`
                              : `Tgl ${day} ${month.monthName}: Klik 2x untuk ganti warna`
                            : isEditing
                            ? `Tgl ${day} ${month.monthName}: Ketik untuk isi, klik 2x untuk ganti warna`
                            : `${day} ${month.monthName}: ${cell.text || '-'}`
                        }
                        className={`border border-slate-800 text-center p-0 align-middle transition-colors ${cellBgClass}`}
                      >
                        {isAutoMode ? (
                          <button
                            type="button"
                            onClick={() => handleAutoToggleActiveDay(month.id, mIdx, day)}
                            disabled={!canAutoToggle}
                            className={`w-full h-6 text-center text-[10px] leading-tight tracking-tighter focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                              canAutoToggle
                                ? 'cursor-pointer hover:bg-emerald-100/70'
                                : 'cursor-not-allowed'
                            } ${
                              style === 'sunday_red' || style === 'invalid_black'
                                ? 'text-white font-bold'
                                : style === 'holiday_text_red'
                                ? 'text-red-600 font-bold'
                                : activeDay
                                ? 'text-emerald-950 font-bold'
                                : 'text-slate-400 font-semibold'
                            }`}
                          >
                            {style === 'invalid_black' ? '' : cell.text}
                          </button>
                        ) : isEditing ? (
                          <input
                            type="text"
                            value={style === 'invalid_black' ? '' : cell.text}
                            onChange={e => handleCellTextChange(month.id, day, e.target.value)}
                            className={`w-full h-6 text-center text-[10px] bg-transparent focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                              style === 'sunday_red' || style === 'invalid_black'
                                ? 'text-white font-bold'
                                : style === 'holiday_text_red'
                                ? 'text-red-600 font-bold'
                                : 'text-slate-900 font-semibold'
                            }`}
                          />
                        ) : (
                          <span className="block px-0.5 text-[10px] leading-tight tracking-tighter">
                            {style === 'invalid_black' ? '' : cell.text}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {activeCategory === 'reguler' ? (
            <>
              {/* Reguler Bottom Part 1: Keterangan (Left/Mid) & Koordinator Signature (Right) matching reference screenshot */}
              <div className="grid grid-cols-12 gap-4 pt-2 items-start text-[11px] text-slate-900">
                <div className="col-span-8">
                  <div className="font-bold mb-1">Keterangan :</div>
                  <table className="w-full border-collapse text-[11px]">
                    <tbody>
                      {Array.from({ length: maxLegendRows }, (_, idx) => {
                        const left = leftLegends[idx];
                        const right = rightLegends[idx];
                        return (
                          <tr key={idx} className="h-5">
                            <td className="px-1 font-semibold w-10">
                              {left ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={left.code}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l => (l.id === left.id ? { ...l, code: v } : l))
                                      }));
                                    }}
                                    className="w-full font-bold bg-amber-50/40 text-[10px] border border-amber-300 rounded px-0.5"
                                  />
                                ) : (
                                  left.code
                                )
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="px-1 w-3 text-center">{left ? ':' : ''}</td>
                            <td className="px-1 w-56">
                              {left ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={left.description}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l =>
                                          l.id === left.id ? { ...l, description: v } : l
                                        )
                                      }));
                                    }}
                                    className="w-full bg-amber-50/40 text-[10px] border border-amber-300 rounded px-1"
                                  />
                                ) : (
                                  left.description
                                )
                              ) : (
                                ''
                              )}
                            </td>

                            <td className="px-1 font-semibold w-12">
                              {right ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={right.code}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l => (l.id === right.id ? { ...l, code: v } : l))
                                      }));
                                    }}
                                    className="w-full font-bold bg-amber-50/40 text-[10px] border border-amber-300 rounded px-0.5"
                                  />
                                ) : (
                                  right.code
                                )
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="px-1 w-3 text-center">{right ? ':' : ''}</td>
                            <td className="px-1">
                              {right ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={right.description}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l =>
                                          l.id === right.id ? { ...l, description: v } : l
                                        )
                                      }));
                                    }}
                                    className="w-full bg-amber-50/40 text-[10px] border border-amber-300 rounded px-1"
                                  />
                                ) : (
                                  right.description
                                )
                              ) : (
                                ''
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Right: Koordinator Al Qur'an Signature (exact placement matching reference) */}
                <div className="col-span-4 pt-4 text-left pl-6 space-y-1">
                  {isEditing ? (
                    <div className="space-y-1 max-w-xs">
                      <input
                        type="text"
                        value={kaldik.signPlaceDate}
                        onChange={e => setKaldik({ ...kaldik, signPlaceDate: e.target.value })}
                        placeholder="Tempat, Tanggal"
                        className="w-full border border-amber-400 rounded px-1.5 py-0.5 text-xs bg-amber-50/40"
                      />
                      <input
                        type="text"
                        value={kaldik.signRoleTitle}
                        onChange={e => setKaldik({ ...kaldik, signRoleTitle: e.target.value })}
                        placeholder="Jabatan"
                        className="w-full border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                      />
                      <div className="h-12" />
                      <input
                        type="text"
                        value={kaldik.signCoordinatorName}
                        onChange={e => setKaldik({ ...kaldik, signCoordinatorName: e.target.value })}
                        placeholder="Nama Koordinator"
                        className="w-full border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                      />
                    </div>
                  ) : (
                    <>
                      <div>{kaldik.signPlaceDate}</div>
                      <div className="font-semibold">{kaldik.signRoleTitle || "Koordinator Al Qur'an"}</div>
                      <div className="h-14" />
                      <div className="font-bold">({kaldik.signCoordinatorName || 'Muh. Yusrie Alfian, S.Ag'})</div>
                    </>
                  )}
                </div>
              </div>

              {/* Reguler Bottom Part 2: HARI EFEKTIF PEMBELAJARAN AL QUR'AN SEMESTER 1 & SEMESTER 2 */}
              <div className="space-y-3 pt-3 pl-8 pr-2">
                {/* SEMESTER 1 */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="text-[11px] font-extrabold text-slate-900 uppercase flex items-center gap-2">
                      <span>HARI EFEKTIF PEMBELAJARAN AL QUR&apos;AN SEMESTER 1</span>
                      <span className="no-print text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 normal-case">
                        Otomatis dari Kaldik
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700 flex flex-wrap items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((p, idx) => (
                        <span key={`r1-p-${p}`} className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300">
                          Pekan {p}: <strong className="text-slate-900">{sem1Stats.weekTotals[idx]}</strong>
                        </span>
                      ))}
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-300 text-blue-900 font-bold">
                        Total: {sem1Stats.totalDays}
                      </span>
                    </div>
                  </div>
                  <table className="w-full border-collapse border-2 border-slate-800 text-[11px] text-slate-900">
                    <thead>
                      <tr className="bg-slate-200 font-bold">
                        {kaldik.semester1Effective.map(m => (
                          <th key={m.monthName} colSpan={5} className="border border-slate-800 py-0.5 text-center">
                            {m.monthName}
                          </th>
                        ))}
                        <th rowSpan={2} className="border border-slate-800 px-2 py-0.5 text-center w-12">
                          JML
                        </th>
                      </tr>
                      <tr className="bg-white font-semibold">
                        {kaldik.semester1Effective.map(m =>
                          [1, 2, 3, 4, 5].map(w => (
                            <th key={`${m.monthName}-w-${w}`} className="border border-slate-800 py-0.5 text-center w-6">
                              {w}
                            </th>
                          ))
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="h-6">
                        {kaldik.semester1Effective.map(m =>
                          [0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`${m.monthName}-v-${wIdx}`}
                              title="Otomatis dihitung dari hari aktif di tabel Kaldik"
                              className={`border border-slate-800 text-center p-0 font-semibold ${
                                m.weeks[wIdx] ? 'bg-emerald-50/40 text-slate-900' : 'bg-white text-slate-400'
                              }`}
                            >
                              {m.weeks[wIdx] ?? ''}
                            </td>
                          ))
                        )}
                        <td rowSpan={2} className="border border-slate-800 text-center font-extrabold text-xs bg-slate-100">
                          {sem1Stats.totalDays}
                        </td>
                      </tr>
                      <tr className="h-6 font-bold bg-slate-50">
                        {kaldik.semester1Effective.map(m => {
                          const sum = m.weeks
                            .filter((w): w is number => typeof w === 'number' && w > 0)
                            .reduce((a, b) => a + b, 0);
                          return (
                            <td key={`${m.monthName}-sum`} colSpan={5} className="border border-slate-800 text-center">
                              {sum}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* SEMESTER 2 */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="text-[11px] font-extrabold text-slate-900 uppercase flex items-center gap-2">
                      <span>HARI EFEKTIF PEMBELAJARAN AL QUR&apos;AN SEMESTER 2</span>
                      <span className="no-print text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 normal-case">
                        Otomatis dari Kaldik
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-700 flex flex-wrap items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((p, idx) => (
                        <span key={`r2-p-${p}`} className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300">
                          Pekan {p}: <strong className="text-slate-900">{sem2Stats.weekTotals[idx]}</strong>
                        </span>
                      ))}
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold">
                        Total: {sem2Stats.totalDays}
                      </span>
                    </div>
                  </div>
                  <table className="w-full border-collapse border-2 border-slate-800 text-[11px] text-slate-900">
                    <thead>
                      <tr className="bg-slate-200 font-bold">
                        {kaldik.semester2Effective.map(m => (
                          <th key={m.monthName} colSpan={5} className="border border-slate-800 py-0.5 text-center">
                            {m.monthName}
                          </th>
                        ))}
                        <th rowSpan={2} className="border border-slate-800 px-2 py-0.5 text-center w-12">
                          JML
                        </th>
                      </tr>
                      <tr className="bg-white font-semibold">
                        {kaldik.semester2Effective.map(m =>
                          [1, 2, 3, 4, 5].map(w => (
                            <th key={`${m.monthName}-w2-${w}`} className="border border-slate-800 py-0.5 text-center w-6">
                              {w}
                            </th>
                          ))
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="h-6">
                        {kaldik.semester2Effective.map(m =>
                          [0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`${m.monthName}-v2-${wIdx}`}
                              title="Otomatis dihitung dari hari aktif di tabel Kaldik"
                              className={`border border-slate-800 text-center p-0 font-semibold ${
                                m.weeks[wIdx] ? 'bg-emerald-50/40 text-slate-900' : 'bg-white text-slate-400'
                              }`}
                            >
                              {m.weeks[wIdx] ?? ''}
                            </td>
                          ))
                        )}
                        <td rowSpan={2} className="border border-slate-800 text-center font-extrabold text-xs bg-slate-100">
                          {sem2Stats.totalDays}
                        </td>
                      </tr>
                      <tr className="h-6 font-bold bg-slate-50">
                        {kaldik.semester2Effective.map(m => {
                          const sum = m.weeks
                            .filter((w): w is number => typeof w === 'number' && w > 0)
                            .reduce((a, b) => a + b, 0);
                          return (
                            <td key={`${m.monthName}-sum2`} colSpan={5} className="border border-slate-800 text-center">
                              {sum}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Headmaster & Annual Summary Footer */}
                <div className="pt-2 flex items-center justify-between text-[11px] text-slate-700 border-t border-slate-200">
                  <div>
                    Mengetahui, <span className="font-bold text-slate-900">{kaldik.signHeadmasterTitle || 'Kepala SMP Islam Al Azhar 21'}</span>:{' '}
                    {isEditing ? (
                      <input
                        type="text"
                        value={kaldik.signHeadmasterName || 'Muh Saifuddin, S.Si.'}
                        onChange={e => setKaldik({ ...kaldik, signHeadmasterName: e.target.value })}
                        className="border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                      />
                    ) : (
                      <span className="font-bold text-slate-900 underline">{kaldik.signHeadmasterName || 'Muh Saifuddin, S.Si.'}</span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900">
                    Total Pertemuan Efektif ({kaldik.academicYear}): {yearlyStats.totalDays} Pertemuan
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Tahfizh Bottom Section: Keterangan (Left), Effective Weeks (Right) */}
              <div className="grid grid-cols-12 gap-4 pt-1 items-start">
                {/* Left: Keterangan Legend Table */}
                <div className="col-span-5">
                  <table className="w-full border-collapse border-2 border-slate-800 text-[11px]">
                    <thead>
                      <tr className="bg-[#BDD7EE]">
                        <th colSpan={6} className="border border-slate-800 px-2 py-1 text-left font-bold text-slate-900">
                          Keterangan :
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: maxLegendRows }, (_, idx) => {
                        const left = leftLegends[idx];
                        const right = rightLegends[idx];
                        return (
                          <tr key={idx} className="h-5">
                            <td className="border border-slate-800 px-1.5 font-bold text-slate-900 w-11">
                              {left ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={left.code}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l => (l.id === left.id ? { ...l, code: v } : l))
                                      }));
                                    }}
                                    className="w-full font-bold bg-amber-50/40 text-[10px]"
                                  />
                                ) : (
                                  left.code
                                )
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="border border-slate-800 px-1 text-center w-4">{left ? ':' : ''}</td>
                            <td className="border border-slate-800 px-1.5 text-slate-900">
                              {left ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={left.description}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l =>
                                          l.id === left.id ? { ...l, description: v } : l
                                        )
                                      }));
                                    }}
                                    className="w-full bg-amber-50/40 text-[10px]"
                                  />
                                ) : (
                                  left.description
                                )
                              ) : (
                                ''
                              )}
                            </td>

                            <td className="border border-slate-800 px-1.5 font-bold text-slate-900 w-12">
                              {right ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={right.code}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l => (l.id === right.id ? { ...l, code: v } : l))
                                      }));
                                    }}
                                    className="w-full font-bold bg-amber-50/40 text-[10px]"
                                  />
                                ) : (
                                  right.code
                                )
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="border border-slate-800 px-1 text-center w-4">{right ? ':' : ''}</td>
                            <td className="border border-slate-800 px-1.5 text-slate-900">
                              {right ? (
                                isEditing ? (
                                  <input
                                    type="text"
                                    value={right.description}
                                    onChange={e => {
                                      const v = e.target.value;
                                      setKaldik(prev => ({
                                        ...prev,
                                        legends: prev.legends.map(l =>
                                          l.id === right.id ? { ...l, description: v } : l
                                        )
                                      }));
                                    }}
                                    className="w-full bg-amber-50/40 text-[10px]"
                                  />
                                ) : (
                                  right.description
                                )
                              ) : (
                                ''
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Right: Effective Days & Hours Calculation Tables (Semester 1 & Semester 2) */}
                <div className="col-span-7 space-y-3">
                  {/* Semester 1: Perhitungan Hari & Jam Efektif */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-900 mb-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
                        <span>Perhitungan Hari &amp; Jam Efektif — Semester 1 (Gasal)</span>
                        <span className="no-print text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Otomatis dari Kaldik
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">{kaldik.academicYear}</span>
                    </div>
                    <table className="w-full border-collapse border-2 border-slate-800 text-[10px]">
                      <thead>
                        <tr className="bg-[#BDD7EE] text-slate-900 font-bold">
                          <th rowSpan={2} className="border border-slate-800 px-1.5 py-0.5 text-left">
                            Semester 1
                          </th>
                          <th colSpan={5} className="border border-slate-800 px-1 py-0.5 text-center">
                            Pekan ke- (Hari)
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Hari
                            <br />
                            Efektif
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Pekan
                            <br />
                            Efektif
                          </th>
                          <th colSpan={5} className="border border-slate-800 px-1 py-0.5 text-center">
                            Pekan ke- (Jam)
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Jam
                            <br />
                            Efektif
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Pekan
                            <br />
                            Efektif
                          </th>
                        </tr>
                        <tr className="bg-[#BDD7EE] text-slate-900 font-bold">
                          {[1, 2, 3, 4, 5].map(w => (
                            <th key={`d-${w}`} className="border border-slate-800 px-1 py-0.5 text-center w-5">
                              {w}
                            </th>
                          ))}
                          {[1, 2, 3, 4, 5].map(w => (
                            <th key={`j-${w}`} className="border border-slate-800 px-1 py-0.5 text-center w-5">
                              {w}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {kaldik.semester1Effective.map((row, rIdx) => {
                          const validDays = row.weeks.filter((w): w is number => typeof w === 'number' && w > 0);
                          const sumDays = validDays.reduce((a, b) => a + b, 0);
                          const countWeeks = validDays.length;

                          const jamList = row.jamWeeks || [null, null, null, null, null];
                          const validJam = jamList.filter((w): w is number => typeof w === 'number' && w > 0);
                          const sumJam = validJam.reduce((a, b) => a + b, 0);
                          const countJamWeeks = validJam.length;

                          return (
                            <tr key={row.monthName} className="h-5">
                              <td className="border border-slate-800 px-1.5 font-semibold text-slate-900">
                                {row.monthName}
                              </td>
                              {[0, 1, 2, 3, 4].map(wIdx => (
                                <td
                                  key={`sd-${wIdx}`}
                                  title="Otomatis dihitung dari hari aktif di tabel Kaldik"
                                  className={`border border-slate-800 text-center p-0 font-semibold ${
                                    row.weeks[wIdx] ? 'bg-emerald-50/40 text-slate-900' : 'text-slate-400'
                                  }`}
                                >
                                  {row.weeks[wIdx] ?? '-'}
                                </td>
                              ))}
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {sumDays}
                              </td>
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {countWeeks}
                              </td>

                              {[0, 1, 2, 3, 4].map(wIdx => (
                                <td key={`sj-${wIdx}`} className="border border-slate-800 text-center p-0">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={jamList[wIdx] ?? ''}
                                      onChange={e =>
                                        handleEffectiveWeekChange(1, rIdx, wIdx, e.target.value, true)
                                      }
                                      className="w-full text-center bg-amber-50/40 text-[10px]"
                                    />
                                  ) : (
                                    jamList[wIdx] ?? '-'
                                  )}
                                </td>
                              ))}
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {sumJam}
                              </td>
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {countJamWeeks}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-[#BDD7EE] font-extrabold text-slate-900 h-5">
                          <td className="border border-slate-800 px-1.5 text-left whitespace-nowrap">
                            Total Sem 1
                          </td>
                          {[0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`s1-wt-${wIdx}`}
                              title={`Total Hari Efektif Pekan ${wIdx + 1} (Semester 1)`}
                              className="border border-slate-800 text-center"
                            >
                              {sem1Stats.weekTotals[wIdx]}
                            </td>
                          ))}
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem1Stats.totalDays} Hari</td>
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem1Stats.totalWeeks} Pekan</td>
                          {[0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`s1-jt-${wIdx}`}
                              title={`Total Jam Efektif Pekan ${wIdx + 1} (Semester 1)`}
                              className="border border-slate-800 text-center"
                            >
                              {sem1Stats.jamWeekTotals[wIdx]}
                            </td>
                          ))}
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem1Stats.totalJam} Jam</td>
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem1Stats.totalJamWeeks} Pekan</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Semester 2: Perhitungan Hari & Jam Efektif */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-900 mb-1 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                        <span>Perhitungan Hari &amp; Jam Efektif — Semester 2 (Genap)</span>
                        <span className="no-print text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Otomatis dari Kaldik
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold">{kaldik.academicYear}</span>
                    </div>
                    <table className="w-full border-collapse border-2 border-slate-800 text-[10px]">
                      <thead>
                        <tr className="bg-[#BDD7EE] text-slate-900 font-bold">
                          <th rowSpan={2} className="border border-slate-800 px-1.5 py-0.5 text-left">
                            Semester 2
                          </th>
                          <th colSpan={5} className="border border-slate-800 px-1 py-0.5 text-center">
                            Pekan ke- (Hari)
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Hari
                            <br />
                            Efektif
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Pekan
                            <br />
                            Efektif
                          </th>
                          <th colSpan={5} className="border border-slate-800 px-1 py-0.5 text-center">
                            Pekan ke- (Jam)
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Jam
                            <br />
                            Efektif
                          </th>
                          <th rowSpan={2} className="border border-slate-800 px-1 py-0.5 text-center leading-tight">
                            Jml Pekan
                            <br />
                            Efektif
                          </th>
                        </tr>
                        <tr className="bg-[#BDD7EE] text-slate-900 font-bold">
                          {[1, 2, 3, 4, 5].map(w => (
                            <th key={`d2-${w}`} className="border border-slate-800 px-1 py-0.5 text-center w-5">
                              {w}
                            </th>
                          ))}
                          {[1, 2, 3, 4, 5].map(w => (
                            <th key={`j2-${w}`} className="border border-slate-800 px-1 py-0.5 text-center w-5">
                              {w}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {kaldik.semester2Effective.map((row, rIdx) => {
                          const validDays = row.weeks.filter((w): w is number => typeof w === 'number' && w > 0);
                          const sumDays = validDays.reduce((a, b) => a + b, 0);
                          const countWeeks = validDays.length;

                          const jamList = row.jamWeeks || [null, null, null, null, null];
                          const validJam = jamList.filter((w): w is number => typeof w === 'number' && w > 0);
                          const sumJam = validJam.reduce((a, b) => a + b, 0);
                          const countJamWeeks = validJam.length;

                          return (
                            <tr key={row.monthName} className="h-5">
                              <td className="border border-slate-800 px-1.5 font-semibold text-slate-900">
                                {row.monthName}
                              </td>
                              {[0, 1, 2, 3, 4].map(wIdx => (
                                <td
                                  key={`sd2-${wIdx}`}
                                  title="Otomatis dihitung dari hari aktif di tabel Kaldik"
                                  className={`border border-slate-800 text-center p-0 font-semibold ${
                                    row.weeks[wIdx] ? 'bg-emerald-50/40 text-slate-900' : 'text-slate-400'
                                  }`}
                                >
                                  {row.weeks[wIdx] ?? '-'}
                                </td>
                              ))}
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {sumDays}
                              </td>
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {countWeeks}
                              </td>

                              {[0, 1, 2, 3, 4].map(wIdx => (
                                <td key={`sj2-${wIdx}`} className="border border-slate-800 text-center p-0">
                                  {isEditing ? (
                                    <input
                                      type="text"
                                      value={jamList[wIdx] ?? ''}
                                      onChange={e =>
                                        handleEffectiveWeekChange(2, rIdx, wIdx, e.target.value, true)
                                      }
                                      className="w-full text-center bg-amber-50/40 text-[10px]"
                                    />
                                  ) : (
                                    jamList[wIdx] ?? '-'
                                  )}
                                </td>
                              ))}
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {sumJam}
                              </td>
                              <td className="border border-slate-800 text-center font-bold bg-slate-50">
                                {countJamWeeks}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-[#BDD7EE] font-extrabold text-slate-900 h-5">
                          <td className="border border-slate-800 px-1.5 text-left whitespace-nowrap">
                            Total Sem 2
                          </td>
                          {[0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`s2-wt-${wIdx}`}
                              title={`Total Hari Efektif Pekan ${wIdx + 1} (Semester 2)`}
                              className="border border-slate-800 text-center"
                            >
                              {sem2Stats.weekTotals[wIdx]}
                            </td>
                          ))}
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem2Stats.totalDays} Hari</td>
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem2Stats.totalWeeks} Pekan</td>
                          {[0, 1, 2, 3, 4].map(wIdx => (
                            <td
                              key={`s2-jt-${wIdx}`}
                              title={`Total Jam Efektif Pekan ${wIdx + 1} (Semester 2)`}
                              className="border border-slate-800 text-center"
                            >
                              {sem2Stats.jamWeekTotals[wIdx]}
                            </td>
                          ))}
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem2Stats.totalJam} Jam</td>
                          <td className="border border-slate-800 text-center whitespace-nowrap">{sem2Stats.totalJamWeeks} Pekan</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Annual Accumulation Summary Bar */}
                  <div className="bg-[#EBF3FB] border-2 border-slate-800 rounded p-2 text-xs font-bold text-slate-900 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Total Efektif ({kaldik.academicYear}):</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-slate-900">
                      <span className="bg-white px-2 py-0.5 rounded border border-slate-300 font-extrabold">
                        {yearlyStats.totalDays} Hari Efektif
                      </span>
                      <span>•</span>
                      <span className="bg-white px-2 py-0.5 rounded border border-slate-300 font-extrabold">
                        {yearlyStats.totalWeeks} Pekan Efektif
                      </span>
                      <span>•</span>
                      <span className="bg-white px-2 py-0.5 rounded border border-slate-300 font-extrabold">
                        {yearlyStats.totalJam} Jam Pelajaran
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SIGNATURE SECTION (Proporsional & Sejajar di Bawah Tabel Kaldik) */}
              <div className="pt-4 border-t-2 border-slate-800 mt-3">
                <div className="grid grid-cols-2 gap-8 text-xs text-slate-900">
                  {/* Left Signature: Kepala Sekolah */}
                  <div className="text-center space-y-1">
                    <div>Mengetahui,</div>
                    {isEditing ? (
                      <div className="space-y-1 max-w-xs mx-auto">
                        <input
                          type="text"
                          value={kaldik.signHeadmasterTitle || 'Kepala SMP Islam Al Azhar 21'}
                          onChange={e => setKaldik({ ...kaldik, signHeadmasterTitle: e.target.value })}
                          placeholder="Jabatan Kepala Sekolah"
                          className="w-full text-center border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                        />
                        <div className="h-12" />
                        <input
                          type="text"
                          value={kaldik.signHeadmasterName || 'Muh Saifuddin, S.Si.'}
                          onChange={e => setKaldik({ ...kaldik, signHeadmasterName: e.target.value })}
                          placeholder="Nama Kepala Sekolah"
                          className="w-full text-center border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="font-bold">{kaldik.signHeadmasterTitle || 'Kepala SMP Islam Al Azhar 21'}</div>
                        <div className="h-14 sm:h-16" />
                        <div className="font-bold underline text-sm tracking-wide">
                          {kaldik.signHeadmasterName || 'Muh Saifuddin, S.Si.'}
                        </div>
                        <div className="text-[10px] text-slate-600 font-medium">NIK. 01.0125</div>
                      </>
                    )}
                  </div>

                  {/* Right Signature: Koordinator */}
                  <div className="text-center space-y-1">
                    {isEditing ? (
                      <div className="space-y-1 max-w-xs mx-auto">
                        <input
                          type="text"
                          value={kaldik.signPlaceDate}
                          onChange={e => setKaldik({ ...kaldik, signPlaceDate: e.target.value })}
                          placeholder="Tempat, Tanggal Titimangsa"
                          className="w-full text-center border border-amber-400 rounded px-1.5 py-0.5 text-xs bg-amber-50/40"
                        />
                        <input
                          type="text"
                          value={kaldik.signRoleTitle}
                          onChange={e => setKaldik({ ...kaldik, signRoleTitle: e.target.value })}
                          placeholder="Jabatan Penanggung Jawab"
                          className="w-full text-center border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                        />
                        <div className="h-12" />
                        <input
                          type="text"
                          value={kaldik.signCoordinatorName}
                          onChange={e => setKaldik({ ...kaldik, signCoordinatorName: e.target.value })}
                          placeholder="Nama Pejabat Penandatangan"
                          className="w-full text-center border border-amber-400 rounded px-1.5 py-0.5 text-xs font-bold bg-amber-50/40"
                        />
                      </div>
                    ) : (
                      <>
                        <div>{kaldik.signPlaceDate}</div>
                        <div className="font-bold">{kaldik.signRoleTitle || 'Koordinator Tahfizh'}</div>
                        <div className="h-14 sm:h-16" />
                        <div className="font-bold underline text-sm tracking-wide">
                          {kaldik.signCoordinatorName || 'Ustadz Muhammad Yusrie Alfian, S.Ag.'}
                        </div>
                        <div className="text-[10px] text-slate-600 font-medium">NIK. 04.0413</div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface ProsemSectionProps {
  userRole: Role;
  currentUser?: User;
  currentTeacher?: Teacher;
  teachers?: Teacher[];
  halaqahGroups?: HalaqahGroup[];
  onOpenQuickView?: (sheetId?: string) => void;
  isDirectEdit?: boolean;
  selectedSheetIdProp?: string;
}

const PROSEM_JILID_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Jilid 1', label: 'Jilid 1 Dewasa' },
  { value: 'Jilid 2', label: 'Jilid 2 Dewasa' },
  { value: 'Jilid 3', label: 'Jilid 3 Dewasa' },
  { value: "Al-Qur'an", label: "Al-Qur'an" },
  { value: 'Gharib', label: 'Gharib' },
  { value: 'Tajwid', label: 'Tajwid' },
  { value: 'Tahfizh', label: 'Tahfizh' }
];

export const ProsemSection: React.FC<ProsemSectionProps> = ({
  userRole,
  currentUser,
  currentTeacher,
  teachers,
  halaqahGroups,
  onOpenQuickView,
  isDirectEdit = false,
  selectedSheetIdProp
}) => {
  const confirmDialog = useConfirm();
  const canEdit = userRole === 'admin' || userRole === 'guru';
  const [sheets, setSheets] = useState<ProsemSheet[]>(() => storageService.getProsemSheets());
  const [activeSheetId, setActiveSheetId] = useState<string>(
    () => selectedSheetIdProp || sheets[0]?.id || 'prosem-sem1-jilid1'
  );
  const [isEditing, setIsEditing] = useState<boolean>(isDirectEdit);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [confirmDeleteSheetId, setConfirmDeleteSheetId] = useState<string | null>(null);

  useEffect(() => {
    if (isDirectEdit) {
      setIsEditing(true);
    }
  }, [isDirectEdit]);

  useEffect(() => {
    if (selectedSheetIdProp) {
      setActiveSheetId(selectedSheetIdProp);
    }
  }, [selectedSheetIdProp]);

  // Keep Prosem sheets synced with Firestore startup sync & realtime multi-device updates
  useEffect(() => {
    const unsubscribe = storageService.onSyncChange(() => {
      if (!isEditing && !hasUnsavedChanges) {
        setSheets(storageService.getProsemSheets());
      }
    });
    return () => {
      unsubscribe();
    };
  }, [isEditing, hasUnsavedChanges]);

  // Halaqahs & Teachers for filters and modals
  const allHalaqahs = useMemo(() => {
    const list = halaqahGroups && halaqahGroups.length > 0 ? halaqahGroups : storageService.getHalaqahGroups();
    return list;
  }, [halaqahGroups]);

  const allTeachers = useMemo(() => {
    const list = teachers && teachers.length > 0 ? teachers : storageService.getTeachers();
    return list;
  }, [teachers]);

  const appSettings = useMemo(() => storageService.getSettings(), [sheets]);

  // Admin & Koordinator Tahfizh can see all teachers' Prosem sheets and give ACC / notes.
  // Regular Guru can ONLY view and manage their own Prosem sheets.
  const canReviewAllProsem = useMemo(
    () => isProsemReviewer(userRole, currentUser, currentTeacher, appSettings),
    [userRole, currentUser, currentTeacher, appSettings]
  );
  const isTeacherOnly = userRole === 'guru' && !canReviewAllProsem;

  const teacherOwnedHalaqahs = useMemo(() => {
    if (!isTeacherOnly) return allHalaqahs;
    const tid = currentTeacher?.id || currentUser?.teacherId;
    const owned = tid ? allHalaqahs.filter(h => h.teacherId === tid) : [];
    return owned.length > 0 ? owned : allHalaqahs;
  }, [isTeacherOnly, allHalaqahs, currentTeacher, currentUser]);

  // Role-scoped sheets (strictly hides other teachers' sheets from regular Guru)
  const visibleSheets = useMemo(
    () =>
      filterProsemSheetsForUser(
        sheets,
        userRole,
        currentUser,
        currentTeacher,
        allHalaqahs,
        appSettings
      ),
    [sheets, userRole, currentUser, currentTeacher, allHalaqahs, appSettings]
  );

  // Filters state: halaqah, jilid, musyrif, semester, review status
  const [filterHalaqah, setFilterHalaqah] = useState<string>('all');
  const [filterJilid, setFilterJilid] = useState<string>('all');
  const [filterMusyrif, setFilterMusyrif] = useState<string>('all');
  const [filterSemester, setFilterSemester] = useState<string>('all');
  const [filterReviewStatus, setFilterReviewStatus] = useState<'all' | ProsemReviewStatus>('all');

  // Review status summary counts across visible sheets
  const reviewCounts = useMemo(() => {
    const counts = {
      all: visibleSheets.length,
      pending: 0,
      approved: 0,
      revision: 0
    };
    visibleSheets.forEach(s => {
      const st = getNormalizedProsemReviewStatus(s);
      if (st === 'ACC / Disetujui') counts.approved++;
      else if (st === 'Perlu Revisi') counts.revision++;
      else counts.pending++;
    });
    return counts;
  }, [visibleSheets]);

  // Filtered sheets according to halaqah, jilid, musyrif, semester, and ACC status
  const filteredSheets = useMemo(() => {
    return visibleSheets.filter(s => {
      // Halaqah filter
      if (filterHalaqah !== 'all') {
        const matchesHalaqah =
          s.halaqahId === filterHalaqah ||
          (s.halaqahName && s.halaqahName.toLowerCase().includes(filterHalaqah.toLowerCase()));
        if (!matchesHalaqah) return false;
      }
      // Jilid filter
      if (filterJilid !== 'all') {
        const cleanSheetJilid = s.jilidLabel.replace(/\s*dewasa/i, '').toLowerCase().trim();
        const cleanFilterJilid = filterJilid.replace(/\s*dewasa/i, '').toLowerCase().trim();
        if (cleanSheetJilid !== cleanFilterJilid) return false;
      }
      // Musyrif filter (only active for Admin/Koordinator)
      if (!isTeacherOnly && filterMusyrif !== 'all') {
        const matchesMusyrif =
          s.musyrifId === filterMusyrif ||
          (s.musyrifName && s.musyrifName.toLowerCase().includes(filterMusyrif.toLowerCase()));
        if (!matchesMusyrif) return false;
      }
      // Semester filter
      if (filterSemester !== 'all') {
        if (s.semester !== filterSemester) return false;
      }
      // Review / ACC status filter
      if (filterReviewStatus !== 'all') {
        if (getNormalizedProsemReviewStatus(s) !== filterReviewStatus) return false;
      }
      return true;
    });
  }, [visibleSheets, filterHalaqah, filterJilid, filterMusyrif, filterSemester, filterReviewStatus, isTeacherOnly]);

  // IMPORTANT: Never fall back to sheets[0] so regular teachers never see another teacher's sheet
  const activeSheet = useMemo(
    () => filteredSheets.find(s => s.id === activeSheetId) || filteredSheets[0] || undefined,
    [filteredSheets, activeSheetId]
  );

  // ACC / Note draft state synced with active sheet
  const [reviewNoteDraft, setReviewNoteDraft] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  useEffect(() => {
    setReviewNoteDraft(activeSheet?.reviewNote || '');
  }, [activeSheet?.id, activeSheet?.reviewNote]);

  const [saveBanner, setSaveBanner] = useState<{ text: string; type: 'success' | 'warning' } | null>(null);
  const [showNewSheetModal, setShowNewSheetModal] = useState<boolean>(false);
  const [newSheetForm, setNewSheetForm] = useState<{
    semester: 'Semester I' | 'Semester II';
    jilidLabel: string;
    halaqahId: string;
    halaqahName: string;
    musyrifId: string;
    musyrifName: string;
  }>({
    semester: 'Semester I',
    jilidLabel: 'Jilid 1',
    halaqahId: teacherOwnedHalaqahs[0]?.id || allHalaqahs[0]?.id || 'hlq-1',
    halaqahName: teacherOwnedHalaqahs[0]?.name || allHalaqahs[0]?.name || 'Halaqah 1 (Umar bin Khattab)',
    musyrifId: (isTeacherOnly ? currentTeacher?.id : undefined) || teacherOwnedHalaqahs[0]?.teacherId || allTeachers[0]?.id || 't-1',
    musyrifName: (isTeacherOnly ? currentTeacher?.name || currentUser?.name : undefined) || teacherOwnedHalaqahs[0]?.teacherName || allTeachers[0]?.name || 'Ustadz Ahmad Fauzan, Lc.'
  });

  const showSavedMessage = (text: string, type: 'success' | 'warning' = 'success') => {
    setSaveBanner({ text, type });
    setTimeout(() => setSaveBanner(null), 5000);
  };

  const updateActiveSheet = (updater: (sheet: ProsemSheet) => ProsemSheet) => {
    if (!activeSheet) return;
    setHasUnsavedChanges(true);
    setSheets(prev => prev.map(s => (s.id === activeSheet.id ? updater(s) : s)));
  };

  const handleSubmitReview = async (status: ProsemReviewStatus) => {
    if (!activeSheet || !canReviewAllProsem) return;
    setIsSubmittingReview(true);
    try {
      const updatedSheet: ProsemSheet = {
        ...activeSheet,
        reviewStatus: status,
        reviewNote: reviewNoteDraft.trim(),
        reviewedBy: currentUser?.name || currentTeacher?.name || 'Admin / Koordinator',
        reviewedByRole: getProsemReviewerRoleLabel(userRole, currentUser),
        reviewedAt: new Date().toISOString()
      };
      const res = await storageService.saveProsemSheetAsync(updatedSheet);
      setSheets(storageService.getProsemSheets());
      if (res.cloudSynced) {
        const msg =
          status === 'ACC / Disetujui'
            ? `Prosem berhasil di-ACC / disetujui dan catatan disimpan ke database Firebase.`
            : status === 'Perlu Revisi'
            ? `Prosem ditandai Perlu Revisi beserta catatan untuk guru.`
            : `Catatan Koordinator / Admin berhasil disimpan (status: Menunggu ACC).`;
        showSavedMessage(msg, 'success');
      } else {
        showSavedMessage(
          `Status ACC tersimpan lokal, namun gagal sinkron ke database (${res.error || 'periksa koneksi'}).`,
          'warning'
        );
      }
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleResubmitForAcc = async () => {
    if (!activeSheet) return;
    setIsSubmittingReview(true);
    try {
      const updatedSheet: ProsemSheet = {
        ...activeSheet,
        reviewStatus: 'Menunggu ACC'
      };
      const res = await storageService.saveProsemSheetAsync(updatedSheet);
      setSheets(storageService.getProsemSheets());
      if (res.cloudSynced) {
        showSavedMessage(
          'Prosem berhasil diajukan ulang untuk ditinjau & di-ACC oleh Koordinator / Admin.',
          'success'
        );
      } else {
        showSavedMessage(
          `Status pengajuan tersimpan lokal, namun gagal sinkron ke database (${res.error || 'periksa koneksi'}).`,
          'warning'
        );
      }
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleSaveAllSheets = async () => {
    setIsSaving(true);
    try {
      // Save only the active sheet when regular guru edits (prevents overwriting other teachers' sheets),
      // or save all sheets when Admin/Koordinator edits.
      const res = isTeacherOnly && activeSheet
        ? await storageService.saveProsemSheetAsync(activeSheet)
        : await storageService.saveProsemSheetsAsync(sheets);
      setSheets(storageService.getProsemSheets());
      setHasUnsavedChanges(false);
      setIsEditing(false);
      if (res.cloudSynced) {
        showSavedMessage('Program Semester (Prosem) berhasil disimpan ke database Firebase.', 'success');
      } else {
        showSavedMessage(
          `Prosem tersimpan di perangkat lokal, namun gagal sinkron ke database Firebase (${res.error || 'periksa koneksi/kuota'}).`,
          'warning'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetProsem = async () => {
    const ok = await confirmDialog({
      title: 'Reset Seluruh Prosem ke Standar?',
      message: 'PERINGATAN: Apakah Anda yakin ingin mereset seluruh Program Semester ke 4 data standar?',
      itemName: `Saat ini terdapat ${sheets.length} lembar Prosem tersimpan`,
      note: 'Lembar Prosem kustom milik guru/halaqah akan dihapus dari database dan diganti dengan data standar. Jika hanya ingin mengembalikan yang terhapus, gunakan tombol "Pulihkan Prosem".',
      confirmLabel: 'Ya, Reset ke Standar',
      variant: 'danger'
    });
    if (!ok) return;
    setIsSaving(true);
    try {
      const res = await storageService.resetProsemSheetsAsync();
      setSheets(res.sheets);
      setHasUnsavedChanges(false);
      setActiveSheetId(res.sheets[0]?.id || 'prosem-sem1-jilid1');
      if (res.cloudSynced) {
        showSavedMessage('Program Semester dikembalikan ke data standar & tersimpan di database.', 'success');
      } else {
        showSavedMessage(
          `Prosem direset di lokal, namun gagal sinkron ke database (${res.error || 'periksa koneksi'}).`,
          'warning'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreDeletedProsem = async () => {
    setIsSaving(true);
    try {
      const res = await storageService.restoreDeletedProsemAsync();
      setSheets(res.sheets);
      setHasUnsavedChanges(false);
      if (!activeSheetId || !res.sheets.some(s => s.id === activeSheetId)) {
        setActiveSheetId(res.sheets[0]?.id || 'prosem-sem1-jilid1');
      }
      if (res.cloudSynced) {
        if (res.restoredCount > 0) {
          showSavedMessage(
            `Berhasil memulihkan ${res.restoredCount} lembar Prosem ke database Firebase.`,
            'success'
          );
        } else {
          showSavedMessage(
            `Semua lembar Prosem standar sudah lengkap (${res.sheets.length} lembar) dan penanda hapus di database telah dibersihkan.`,
            'success'
          );
        }
      } else {
        showSavedMessage(
          `Prosem dipulihkan di perangkat lokal (${res.restoredCount} lembar), namun gagal sinkron ke database Firebase (${res.error || 'periksa koneksi/kuota'}).`,
          'warning'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSheet = async (sheetId: string) => {
    const target = sheets.find(s => s.id === sheetId);
    const ok = await confirmDialog({
      title: 'Yakin Ingin Menghapus Lembar Prosem?',
      message: 'Apakah Anda yakin ingin menghapus lembar Program Semester ini dari database?',
      itemName: target
        ? `${target.semester} • ${target.jilidLabel} — ${target.halaqahName || 'Halaqah'} (${target.musyrifName || 'Musyrif'})`
        : 'Lembar Program Semester',
      note: 'Lembar akan dihapus dari database Firebase (salinan sementara tersedia di tombol "Pulihkan Prosem").',
      confirmLabel: 'Ya, Hapus Lembar'
    });
    if (!ok) return;
    setIsSaving(true);
    try {
      const res = await storageService.deleteProsemSheetAsync(sheetId);
      const next = storageService.getProsemSheets();
      setSheets(next);
      setConfirmDeleteSheetId(null);
      setHasUnsavedChanges(false);
      if (activeSheetId === sheetId || !next.some(s => s.id === activeSheetId)) {
        setActiveSheetId(next[0]?.id || '');
      }
      if (next.length === 0) {
        setIsEditing(false);
      }
      if (res.cloudSynced) {
        showSavedMessage(
          'Lembar Prosem berhasil dihapus dari database Firebase (salinan sementara tersedia di Pulihkan Prosem).',
          'success'
        );
      } else {
        showSavedMessage(
          `Lembar Prosem dihapus di lokal, namun gagal dihapus dari database Firebase (${res.error || 'periksa koneksi'}).`,
          'warning'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddRow = () => {
    if (!activeSheet) return;
    updateActiveSheet(sheet => {
      const nextNo = sheet.rows.length + 1;
      const newRow: ProsemRow = {
        id: `pr-${Date.now()}`,
        no: nextNo,
        jilid: sheet.jilidLabel.replace(/[^0-9]/g, '') || '1',
        hlmPeraga: '',
        hlmBuku: '',
        targetHafalanSurat: '',
        drillHafalanSurat: '',
        tm: 2,
        weekValues: {},
        keterangan: ''
      };
      return { ...sheet, rows: [...sheet.rows, newRow] };
    });
  };

  const handleDeleteRow = async (rowId: string) => {
    if (!activeSheet) return;
    const row = activeSheet.rows.find(r => r.id === rowId);
    const label = row
      ? `Baris #${row.no} (Peraga: ${row.hlmPeraga || '-'}, Buku: ${row.hlmBuku || '-'})`
      : 'Baris Prosem';
    const ok = await confirmDialog({
      title: 'Yakin Ingin Menghapus Baris Prosem?',
      message: 'Apakah Anda yakin ingin menghapus baris ini dari lembar Program Semester?',
      itemName: label,
      note: 'Nomor baris berikutnya akan diurutkan ulang secara otomatis.',
      confirmLabel: 'Ya, Hapus Baris'
    });
    if (!ok) return;
    updateActiveSheet(sheet => {
      const filtered = sheet.rows
        .filter(r => r.id !== rowId)
        .map((r, idx) => ({ ...r, no: idx + 1 }));
      return { ...sheet, rows: filtered };
    });
  };

  const handleCreateNewSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const isSem1 = newSheetForm.semester === 'Semester I';
    const newId = `prosem-${Date.now()}`;
    const newSheet: ProsemSheet = {
      id: newId,
      semester: newSheetForm.semester,
      jilidLabel: newSheetForm.jilidLabel || 'Jilid 1',
      title: `PROGRAM ${newSheetForm.semester.toUpperCase()} PEMBELAJARAN AL QUR'AN METODE UMMI`,
      lembaga: 'SMP ISLAM AL AZHAR 21 SOLO BARU',
      halaqahId: newSheetForm.halaqahId,
      halaqahName: newSheetForm.halaqahName,
      musyrifId: newSheetForm.musyrifId,
      musyrifName: newSheetForm.musyrifName,
      monthNames: isSem1
        ? ['Juli', 'Agustus', 'September', 'Oktober', 'Nopember', 'Desember']
        : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'],
      headerTatapMuka: {},
      headerTatapMukaHighlighted: {
        '0_4': true, '0_5': true,
        '1_1': true, '1_2': true, '1_3': true, '1_4': true,
        '2_1': true, '2_2': true, '2_3': true,
        '3_2': true, '3_3': true, '3_4': true, '3_5': true,
        '4_1': true, '4_2': true, '4_3': true, '4_4': true
      },
      rows: Array.from({ length: 16 }, (_, idx) => ({
        id: `pr-${newId}-${idx + 1}`,
        no: idx + 1,
        jilid: idx === 0 ? '' : newSheetForm.jilidLabel.replace(/[^0-9]/g, '') || '1',
        hlmPeraga: idx === 0 ? `Orientasi ${newSheetForm.semester}` : '',
        hlmBuku: '',
        targetHafalanSurat: '',
        drillHafalanSurat: '',
        tm: idx === 0 ? '' : 2,
        weekValues: {},
        keterangan: ''
      })),
      ujianKenaikanJilidTM: '',
      ujianKenaikanJilidWeeks: {},
      ujianKenaikanJilidKeterangan: '',
      totalPertemuanOverride: 26,
      signPlaceDate: isSem1 ? 'Sukoharjo, 14 Juli 2026' : 'Sukoharjo, 05 Januari 2027',
      signRoleTitle: "Koordinator Al Qur'an",
      signCoordinatorName: '(Muh. Yusrie Alfian, S.Ag)',
      signMusyrifTitle: 'Guru / Musyrif Halaqah',
      signMusyrifName: `(${newSheetForm.musyrifName || 'Ustadz Pembimbing'})`,
      reviewStatus: 'Menunggu ACC'
    };

    setIsSaving(true);
    try {
      // Save single new sheet so we never overwrite concurrent edits by other teachers
      const res = await storageService.saveProsemSheetAsync(newSheet);
      setSheets(storageService.getProsemSheets());
      setHasUnsavedChanges(false);
      setActiveSheetId(newId);
      setShowNewSheetModal(false);
      setIsEditing(true);
      if (res.cloudSynced) {
        showSavedMessage(
          `Tabel Prosem ${newSheet.semester} (${newSheet.jilidLabel}) untuk ${newSheet.halaqahName} berhasil dibuat & disimpan ke database Firebase.`,
          'success'
        );
      } else {
        showSavedMessage(
          `Tabel Prosem berhasil dibuat secara lokal, namun gagal sinkron ke database (${res.error || 'periksa koneksi'}).`,
          'warning'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate Total Pertemuan from rows or headerTatapMuka
  const calculatedTotalPertemuan = useMemo(() => {
    if (!activeSheet) return 0;
    if (
      activeSheet.totalPertemuanOverride !== undefined &&
      String(activeSheet.totalPertemuanOverride).trim() !== ''
    ) {
      return activeSheet.totalPertemuanOverride;
    }
    let sum = 0;
    activeSheet.rows.forEach(r => {
      const n = Number(r.tm);
      if (!isNaN(n) && n > 0) sum += n;
    });
    return sum;
  }, [activeSheet]);

  const handleExportProsemExcel = () => {
    if (!activeSheet) return;
    const wb = XLSX.utils.book_new();
    const weekHeaders: string[] = [];
    activeSheet.monthNames.forEach(m => {
      for (let w = 1; w <= 5; w++) {
        weekHeaders.push(`${m} P${w}`);
      }
    });

    const aoa: (string | number)[][] = [
      [activeSheet.title],
      [`LEMBAGA : ${activeSheet.lembaga}`],
      [`HALAQAH : ${activeSheet.halaqahName || '-'} • GURU / MUSYRIF : ${activeSheet.musyrifName || '-'}`],
      [`SEMESTER : ${activeSheet.semester} - JENJANG : ${activeSheet.jilidLabel}`],
      [],
      [
        'NO',
        'Jilid',
        'Hlm. Peraga',
        'Hlm. Buku',
        'Target Hafalan Surat',
        'Drill Hafalan Surat',
        'TM',
        ...weekHeaders,
        'KET'
      ]
    ];

    // Row Jumlah Tatap Muka
    const tmHeaderRow: (string | number)[] = ['Jumlah Tatap Muka', '', '', '', '', '', ''];
    for (let m = 0; m < 6; m++) {
      for (let w = 1; w <= 5; w++) {
        tmHeaderRow.push(activeSheet.headerTatapMuka[`${m}_${w}`] ?? '');
      }
    }
    tmHeaderRow.push('');
    aoa.push(tmHeaderRow);

    activeSheet.rows.forEach(r => {
      const rowArr: (string | number)[] = [
        r.no,
        r.jilid,
        r.hlmPeraga,
        r.hlmBuku,
        r.targetHafalanSurat,
        r.drillHafalanSurat,
        r.tm
      ];
      for (let m = 0; m < 6; m++) {
        for (let w = 1; w <= 5; w++) {
          rowArr.push(r.weekValues[`${m}_${w}`] ?? '');
        }
      }
      rowArr.push(r.keterangan || '');
      aoa.push(rowArr);
    });

    aoa.push(['Ujian Kenaikan Jilid', '', '', '', '', '', activeSheet.ujianKenaikanJilidTM || '']);
    aoa.push(['Total Pertemuan', '', '', '', '', '', calculatedTotalPertemuan]);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, `${activeSheet.semester} ${activeSheet.jilidLabel}`.slice(0, 30));
    XLSX.writeFile(
      wb,
      `Prosem_Ummi_${(activeSheet.halaqahName || 'Halaqah').replace(/\s+/g, '_')}_${activeSheet.jilidLabel.replace(/\s+/g, '_')}.xlsx`
    );
  };

  const hasActiveFilters =
    filterHalaqah !== 'all' ||
    filterJilid !== 'all' ||
    (!isTeacherOnly && filterMusyrif !== 'all') ||
    filterSemester !== 'all' ||
    filterReviewStatus !== 'all';

  const openCreateSheetModal = () => {
    const defaultHlq = teacherOwnedHalaqahs[0] || allHalaqahs[0];
    setNewSheetForm({
      semester: 'Semester I',
      jilidLabel: 'Jilid 1',
      halaqahId: defaultHlq?.id || 'hlq-1',
      halaqahName: defaultHlq?.name || 'Halaqah',
      musyrifId:
        (isTeacherOnly ? currentTeacher?.id || currentUser?.teacherId : undefined) ||
        defaultHlq?.teacherId ||
        allTeachers[0]?.id ||
        't-1',
      musyrifName:
        (isTeacherOnly ? currentTeacher?.name || currentUser?.name : undefined) ||
        defaultHlq?.teacherName ||
        allTeachers[0]?.name ||
        'Ustadz Pembimbing'
    });
    setShowNewSheetModal(true);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Table2 className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              Program Semester (Prosem) Per Halaqah Al-Qur&apos;an Metode Ummi
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Dikelola dan diinput oleh masing-masing Guru Tahfizh Halaqah. Lengkap dengan filter Halaqah, Jilid, Musyrif, dan Semester.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenQuickView && activeSheet && (
            <button
              type="button"
              onClick={() => onOpenQuickView(activeSheet?.id)}
              className="px-3.5 py-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-700" />
              <span>Pratinjau Dokumen</span>
            </button>
          )}

          {canEdit && (
            <>
              {!isEditing ? (
                <>
                  {activeSheet && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      disabled={isSaving}
                      className="px-3.5 py-2 rounded-lg bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Input / Edit Prosem</span>
                    </button>
                  )}
                  {canReviewAllProsem && (
                    <button
                      type="button"
                      onClick={handleRestoreDeletedProsem}
                      disabled={isSaving}
                      title="Pulihkan lembar Prosem yang terhapus dari cloud/cadangan lokal atau kembalikan lembar standar yang hilang tanpa menghapus lembar kustom"
                      className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-900 border border-amber-200 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isSaving ? 'Memulihkan...' : 'Pulihkan Prosem'}</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSaveAllSheets}
                    disabled={isSaving}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Menyimpan ke Database...' : 'Simpan Perubahan Prosem'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    disabled={isSaving}
                    className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Baris</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setSheets(storageService.getProsemSheets());
                      setHasUnsavedChanges(false);
                      setIsEditing(false);
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
                  >
                    Selesai / Batal
                  </button>
                  {canReviewAllProsem && (
                    <button
                      type="button"
                      onClick={handleResetProsem}
                      disabled={isSaving}
                      className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-xs flex items-center gap-1 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Standar</span>
                    </button>
                  )}
                </>
              )}
            </>
          )}

          {activeSheet && (
            <>
              <button
                type="button"
                onClick={handleExportProsemExcel}
                className="px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Ekspor Excel</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Prosem</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ACCESS SCOPE BANNER */}
      {isTeacherOnly ? (
        <div className="no-print bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Mode Privasi Guru:</strong> Anda hanya dapat melihat dan mengelola lembar Prosem milik{' '}
              <strong>{currentTeacher?.name || currentUser?.name || 'Anda sendiri'}</strong>.
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Menampilkan {visibleSheets.length} lembar milik Anda
          </span>
        </div>
      ) : (
        <div className="no-print bg-indigo-50/70 border border-indigo-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-950">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-indigo-700 shrink-0" />
            <span>
              <strong>Akses {getProsemReviewerRoleLabel(userRole, currentUser)}:</strong> Anda dapat melihat seluruh Prosem guru serta memberikan <strong>ACC / Perlu Revisi</strong> dan <strong>Catatan</strong>.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setFilterReviewStatus('all')}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition border ${
                filterReviewStatus === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Semua ({reviewCounts.all})
            </button>
            <button
              type="button"
              onClick={() => setFilterReviewStatus('Menunggu ACC')}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition border ${
                filterReviewStatus === 'Menunggu ACC'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              }`}
            >
              Menunggu ACC ({reviewCounts.pending})
            </button>
            <button
              type="button"
              onClick={() => setFilterReviewStatus('Perlu Revisi')}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition border ${
                filterReviewStatus === 'Perlu Revisi'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
              }`}
            >
              Perlu Revisi ({reviewCounts.revision})
            </button>
            <button
              type="button"
              onClick={() => setFilterReviewStatus('ACC / Disetujui')}
              className={`px-2 py-0.5 rounded-md cursor-pointer transition border ${
                filterReviewStatus === 'ACC / Disetujui'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              ACC ({reviewCounts.approved})
            </button>
          </div>
        </div>
      )}

      {/* FILTER BAR: HALAQAH, JILID, MUSYRIF, SEMESTER, STATUS ACC */}
      <div className="no-print bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-xs font-bold text-slate-800">
              Filter Lembar Prosem (Halaqah, Jilid, {isTeacherOnly ? '' : 'Musyrif, '}Semester, Status ACC)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilterHalaqah('all');
                  setFilterJilid('all');
                  setFilterMusyrif('all');
                  setFilterSemester('all');
                  setFilterReviewStatus('all');
                }}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-100 transition cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 ${isTeacherOnly ? 'lg:grid-cols-4' : 'lg:grid-cols-5'} gap-2.5 text-xs`}>
          {/* 1. Filter Halaqah */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Halaqah</label>
            <select
              value={filterHalaqah}
              onChange={e => setFilterHalaqah(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
            >
              <option value="all">{isTeacherOnly ? 'Semua Halaqah Saya' : 'Semua Halaqah'}</option>
              {teacherOwnedHalaqahs.map(h => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Filter Jilid */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Jilid / Jenjang</label>
            <select
              value={filterJilid}
              onChange={e => setFilterJilid(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
            >
              <option value="all">Semua Jilid / Jenjang</option>
              {PROSEM_JILID_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Filter Musyrif (Only for Admin & Koordinator) */}
          {!isTeacherOnly && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Musyrif / Guru Tahfizh</label>
              <select
                value={filterMusyrif}
                onChange={e => setFilterMusyrif(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
              >
                <option value="all">Semua Musyrif</option>
                {allTeachers.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 4. Filter Semester */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Semester</label>
            <select
              value={filterSemester}
              onChange={e => setFilterSemester(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
            >
              <option value="all">Semua Semester (I &amp; II)</option>
              <option value="Semester I">Semester I (Juli - Des)</option>
              <option value="Semester II">Semester II (Jan - Jun)</option>
            </select>
          </div>

          {/* 5. Filter Status ACC */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Status ACC</label>
            <select
              value={filterReviewStatus}
              onChange={e => setFilterReviewStatus(e.target.value as 'all' | ProsemReviewStatus)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37]"
            >
              <option value="all">Semua Status ACC</option>
              <option value="Menunggu ACC">Menunggu ACC</option>
              <option value="ACC / Disetujui">ACC / Disetujui</option>
              <option value="Perlu Revisi">Perlu Revisi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sheet Selector Tabs */}
      <div className="no-print bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 flex-1">
          <span className="text-xs font-bold text-slate-600 flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5 text-[#D4AF37]" />
            Lembar Terpilih ({filteredSheets.length}):
          </span>
          {filteredSheets.map(s => {
            const isTabActive = activeSheet?.id === s.id;
            const st = getNormalizedProsemReviewStatus(s);
            const shortMusyrif = s.musyrifName
              ? s.musyrifName.replace(/ustadzah|ustadz/gi, '').trim().split(' ')[0]
              : '';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSheetId(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  isTabActive
                    ? 'bg-[#1E293B] text-white font-bold shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{s.semester} • {s.jilidLabel}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded ${
                  isTabActive ? 'bg-amber-400/20 text-amber-300' : 'bg-slate-200 text-slate-600'
                }`}>
                  {s.halaqahName?.split('(')[0] || 'Halaqah'}
                </span>
                {!isTeacherOnly && shortMusyrif && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded ${
                    isTabActive ? 'bg-white/15 text-slate-200' : 'bg-white text-slate-600 border border-slate-200'
                  }`}>
                    {shortMusyrif}
                  </span>
                )}
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                    st === 'ACC / Disetujui'
                      ? isTabActive
                        ? 'bg-emerald-500/30 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-800'
                      : st === 'Perlu Revisi'
                      ? isTabActive
                        ? 'bg-rose-500/30 text-rose-200'
                        : 'bg-rose-100 text-rose-800'
                      : isTabActive
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {st === 'ACC / Disetujui' ? 'ACC' : st === 'Perlu Revisi' ? 'Revisi' : 'Menunggu'}
                </span>
              </button>
            );
          })}

          {filteredSheets.length === 0 && (
            <span className="text-xs text-slate-400 italic">
              Tidak ada lembar Prosem yang sesuai.
            </span>
          )}
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {activeSheet && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDeleteSheet(activeSheet.id)}
                className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 disabled:opacity-60 text-red-700 border border-red-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                title="Hapus lembar Prosem yang sedang dibuka"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Lembar</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateSheetModal}
              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isTeacherOnly ? '+ Buat Prosem Saya' : '+ Buat Prosem Halaqah Baru'}</span>
            </button>
          </div>
        )}
      </div>

      {hasUnsavedChanges && isEditing && (
        <div className="no-print bg-amber-50 border border-amber-300 text-amber-950 px-4 py-2 rounded-xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>Ada perubahan Prosem yang belum disimpan ke database. Klik &ldquo;Simpan Perubahan Prosem&rdquo; agar tersimpan permanen.</span>
          <button
            type="button"
            onClick={handleSaveAllSheets}
            disabled={isSaving}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Sekarang'}
          </button>
        </div>
      )}

      {saveBanner && (
        <div
          className={`no-print px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            saveBanner.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 ${
              saveBanner.type === 'warning' ? 'text-amber-600' : 'text-emerald-600'
            }`}
          />
          <span>{saveBanner.text}</span>
        </div>
      )}

      {/* When no sheets exist or no sheet matches filters */}
      {filteredSheets.length === 0 && (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center space-y-3">
          <Table2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">
            {visibleSheets.length === 0
              ? isTeacherOnly
                ? 'Anda Belum Memiliki Lembar Prosem'
                : 'Belum Ada Lembar Prosem Tersimpan'
              : 'Tidak Ada Lembar Prosem Sesuai Kriteria Filter'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {visibleSheets.length === 0
              ? isTeacherOnly
                ? 'Silakan buat lembar Program Semester (Prosem) untuk halaqah Anda. Setelah dibuat, Admin / Koordinator dapat meninjau dan memberikan ACC atau catatan.'
                : 'Semua lembar Program Semester telah dihapus. Buat lembar Prosem baru atau pulihkan data standar.'
              : 'Belum ada Program Semester yang sesuai filter aktif. Silakan reset filter atau buat lembar Prosem baru.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {visibleSheets.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterHalaqah('all');
                  setFilterJilid('all');
                  setFilterMusyrif('all');
                  setFilterSemester('all');
                  setFilterReviewStatus('all');
                }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg cursor-pointer"
              >
                Reset Filter
              </button>
            )}
            {canReviewAllProsem && visibleSheets.length === 0 && (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleRestoreDeletedProsem}
                className="px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 text-amber-900 border border-amber-200 font-semibold text-xs rounded-lg cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Memulihkan...' : 'Pulihkan Prosem'}</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={openCreateSheetModal}
                className="px-4 py-1.5 bg-[#1E293B] text-white font-bold text-xs rounded-lg cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{isTeacherOnly ? 'Buat Prosem Saya' : 'Buat Prosem untuk Halaqah Ini'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* PANEL ACC & CATATAN ADMIN / KOORDINATOR */}
      {activeSheet && (() => {
        const currentStatus = getNormalizedProsemReviewStatus(activeSheet);
        const statusStyle =
          currentStatus === 'ACC / Disetujui'
            ? {
                wrap: 'bg-emerald-50/80 border-emerald-300',
                badge: 'bg-emerald-600 text-white',
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />,
                text: 'text-emerald-950'
              }
            : currentStatus === 'Perlu Revisi'
            ? {
                wrap: 'bg-rose-50/80 border-rose-300',
                badge: 'bg-rose-600 text-white',
                icon: <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />,
                text: 'text-rose-950'
              }
            : {
                wrap: 'bg-amber-50/80 border-amber-300',
                badge: 'bg-amber-600 text-white',
                icon: <Clock className="w-4 h-4 text-amber-700 shrink-0" />,
                text: 'text-amber-950'
              };
        return (
          <div className={`no-print rounded-xl border p-4 space-y-3 shadow-xs ${statusStyle.wrap}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5">{statusStyle.icon}</div>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-extrabold text-xs sm:text-sm ${statusStyle.text}`}>
                      ACC &amp; Catatan Admin / Koordinator
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${statusStyle.badge}`}>
                      {currentStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {activeSheet.reviewedBy
                      ? `Terakhir ditinjau oleh ${activeSheet.reviewedBy}${activeSheet.reviewedByRole ? ` (${activeSheet.reviewedByRole})` : ''}${activeSheet.reviewedAt ? ` • ${formatProsemReviewTimestamp(activeSheet.reviewedAt)}` : ''}`
                      : 'Belum ditinjau oleh Koordinator / Admin.'}
                  </p>
                </div>
              </div>

              {isTeacherOnly && currentStatus === 'Perlu Revisi' && (
                <button
                  type="button"
                  disabled={isSubmittingReview}
                  onClick={handleResubmitForAcc}
                  className="px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{isSubmittingReview ? 'Mengirim...' : 'Ajukan Ulang ACC'}</span>
                </button>
              )}
            </div>

            {canReviewAllProsem ? (
              <div className="space-y-2.5 pt-1 border-t border-slate-900/10">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                    <span>Catatan / Arahan untuk Guru ({activeSheet.musyrifName || 'Musyrif'})</span>
                  </label>
                  <textarea
                    rows={2}
                    value={reviewNoteDraft}
                    onChange={e => setReviewNoteDraft(e.target.value)}
                    placeholder="Tulis catatan ACC, apresiasi, atau poin yang perlu direvisi guru..."
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSubmittingReview}
                    onClick={() => handleSubmitReview('ACC / Disetujui')}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>{isSubmittingReview ? 'Menyimpan...' : 'ACC / Setujui Prosem'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingReview}
                    onClick={() => handleSubmitReview('Perlu Revisi')}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Tandai Perlu Revisi</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingReview}
                    onClick={() => handleSubmitReview('Menunggu ACC')}
                    className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Simpan Catatan (Menunggu ACC)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-white/90 rounded-lg border border-slate-200 text-xs text-slate-800">
                <span className="font-bold text-slate-600 block mb-0.5 text-[11px]">Catatan Koordinator / Admin:</span>
                <p className="leading-relaxed whitespace-pre-wrap">
                  {activeSheet.reviewNote?.trim()
                    ? activeSheet.reviewNote
                    : 'Belum ada catatan dari Admin / Koordinator.'}
                </p>
              </div>
            )}
          </div>
        );
      })()}

      {/* MAIN PROSEM SHEET (MATCHING UPLOADED IMAGE IMG_2917.jpeg) */}
      {activeSheet && (
        <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-300 shadow-xs overflow-x-auto">
          <div className="min-w-[1180px] space-y-3">
            {/* Title & Lembaga Header */}
            <div className="space-y-1">
              <div className="text-center">
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.title}
                    onChange={e => updateActiveSheet(s => ({ ...s, title: e.target.value }))}
                    className="w-full max-w-2xl mx-auto text-center font-extrabold text-sm sm:text-base uppercase border border-amber-400 rounded px-2 py-1 bg-amber-50/40"
                  />
                ) : (
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 tracking-wide uppercase">
                    {activeSheet.title}
                  </h3>
                )}
              </div>

              {/* HALAQAH, MUSYRIF, LEMBAGA, AND JILID INFO BOX */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-bold text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-300">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-24 text-slate-500">LEMBAGA:</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.lembaga}
                        onChange={e => updateActiveSheet(s => ({ ...s, lembaga: e.target.value }))}
                        className="font-extrabold text-xs uppercase border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40 flex-1"
                      />
                    ) : (
                      <span className="font-extrabold">{activeSheet.lembaga}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-24 text-slate-500">HALAQAH:</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.halaqahName || ''}
                        onChange={e => updateActiveSheet(s => ({ ...s, halaqahName: e.target.value }))}
                        className="font-extrabold text-xs text-blue-900 border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40 flex-1"
                      />
                    ) : (
                      <span className="font-extrabold text-blue-900">
                        {activeSheet.halaqahName || 'Halaqah 1 (Umar bin Khattab)'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-24 text-slate-500">GURU/MUSYRIF:</span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.musyrifName || ''}
                        onChange={e => updateActiveSheet(s => ({ ...s, musyrifName: e.target.value }))}
                        className="font-extrabold text-xs text-emerald-900 border border-amber-400 rounded px-2 py-0.5 bg-amber-50/40 flex-1"
                      />
                    ) : (
                      <span className="font-extrabold text-emerald-900">
                        {activeSheet.musyrifName || 'Ustadz Ahmad Fauzan, Lc.'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-24 text-slate-500">SEMESTER / JILID:</span>
                    <span className="font-extrabold text-amber-900">
                      {activeSheet.semester} • {activeSheet.jilidLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Prosem Table */}
            <table className="w-full border-collapse border-2 border-slate-800 text-[11px]">
              <thead>
                {/* Header Row 1 */}
                <tr className="bg-[#A9D08E] text-slate-900 font-extrabold">
                  <th rowSpan={3} className="border border-slate-800 px-1.5 py-1 text-center w-8">
                    NO
                  </th>
                  <th colSpan={5} className="border border-slate-800 py-1 text-center">
                    MATERI
                  </th>
                  <th rowSpan={3} className="border border-slate-800 px-1.5 py-1 text-center w-9">
                    TM
                  </th>
                  <th colSpan={30} className="border border-slate-800 py-1 text-center tracking-wide">
                    BULAN DAN PEKAN
                  </th>
                  <th rowSpan={3} className="border border-slate-800 px-2 py-1 text-center w-16">
                    KET
                  </th>
                  {isEditing && (
                    <th rowSpan={4} className="no-print border border-slate-800 px-1 py-1 text-center w-8 bg-amber-100">
                      Aksi
                    </th>
                  )}
                </tr>

                {/* Header Row 2 */}
                <tr className="bg-[#A9D08E] text-slate-900 font-bold">
                  <th rowSpan={2} className="border border-slate-800 px-1.5 py-1 text-center w-11">
                    Jilid
                  </th>
                  <th rowSpan={2} className="border border-slate-800 px-2 py-1 text-center w-20 leading-tight">
                    Hlm.
                    <br />
                    Peraga
                  </th>
                  <th rowSpan={2} className="border border-slate-800 px-2 py-1 text-center w-16 leading-tight">
                    Hlm.
                    <br />
                    Buku
                  </th>
                  <th rowSpan={2} className="border border-slate-800 px-2 py-1 text-center w-32 leading-tight">
                    Target Hafalan
                    <br />
                    Surat
                  </th>
                  <th rowSpan={2} className="border border-slate-800 px-2 py-1 text-center w-32 leading-tight">
                    Drill Hafalan
                    <br />
                    Surat
                  </th>
                  {activeSheet.monthNames.map((mName, mIdx) => (
                    <th key={mIdx} colSpan={5} className="border border-slate-800 py-1 text-center">
                      {isEditing ? (
                        <input
                          type="text"
                          value={mName}
                          onChange={e => {
                            const val = e.target.value;
                            updateActiveSheet(s => {
                              const nextMonths = [...s.monthNames] as [
                                string,
                                string,
                                string,
                                string,
                                string,
                                string
                              ];
                              nextMonths[mIdx] = val;
                              return { ...s, monthNames: nextMonths };
                            });
                          }}
                          className="w-full text-center font-bold bg-amber-50/60 text-[11px]"
                        />
                      ) : (
                        mName
                      )}
                    </th>
                  ))}
                </tr>

                {/* Header Row 3: Weeks 1..5 for each of the 6 months */}
                <tr className="bg-[#A9D08E] text-slate-900 font-bold">
                  {activeSheet.monthNames.map((_, mIdx) =>
                    [1, 2, 3, 4, 5].map(w => (
                      <th key={`${mIdx}_${w}`} className="border border-slate-800 px-0.5 py-0.5 text-center w-6">
                        {w}
                      </th>
                    ))
                  )}
                </tr>

                {/* Header Row 4: Jumlah Tatap Muka */}
                <tr className="bg-white text-slate-900 font-bold h-6">
                  <th colSpan={6} className="border border-slate-800 px-2 py-1 text-center font-extrabold">
                    Jumlah Tatap Muka
                  </th>
                  <th className="border border-slate-800 px-1 py-0.5 text-center" />
                  {activeSheet.monthNames.map((_, mIdx) =>
                    [1, 2, 3, 4, 5].map(w => {
                      const key = `${mIdx}_${w}`;
                      const val = activeSheet.headerTatapMuka[key] ?? '';
                      const isBlue = activeSheet.headerTatapMukaHighlighted?.[key] ?? false;
                      return (
                        <th
                          key={`tm_${key}`}
                          onDoubleClick={() => {
                            if (!canEdit || !isEditing) return;
                            updateActiveSheet(s => ({
                              ...s,
                              headerTatapMukaHighlighted: {
                                ...s.headerTatapMukaHighlighted,
                                [key]: !s.headerTatapMukaHighlighted?.[key]
                              }
                            }));
                          }}
                          title={
                            isEditing
                              ? 'Ketik jumlah TM pekan ini, atau klik 2x untuk toggle warna biru'
                              : undefined
                          }
                          className={`border border-slate-800 p-0 text-center font-extrabold ${
                            isBlue ? 'bg-[#BDD7EE]' : 'bg-white'
                          }`}
                        >
                          {isEditing ? (
                            <input
                              type="text"
                              value={val}
                              onChange={e => {
                                const v = e.target.value;
                                updateActiveSheet(s => ({
                                  ...s,
                                  headerTatapMuka: { ...s.headerTatapMuka, [key]: v }
                                }));
                              }}
                              className="w-full h-5 text-center text-[10px] font-extrabold bg-transparent focus:outline-none"
                            />
                          ) : (
                            val
                          )}
                        </th>
                      );
                    })
                  )}
                  <th className="border border-slate-800 px-1 py-0.5" />
                </tr>
              </thead>

              <tbody>
                {activeSheet.rows.map(row => (
                  <tr key={row.id} className="h-6 hover:bg-amber-50/30">
                    <td className="border border-slate-800 text-center font-semibold text-slate-900">
                      {row.no}
                    </td>
                    <td className="border border-slate-800 text-center font-semibold text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.jilid}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r => (r.id === row.id ? { ...r, jilid: v } : r))
                            }));
                          }}
                          className="w-full h-6 text-center bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        row.jilid
                      )}
                    </td>
                    <td className="border border-slate-800 text-center font-semibold text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.hlmPeraga}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r => (r.id === row.id ? { ...r, hlmPeraga: v } : r))
                            }));
                          }}
                          className="w-full h-6 text-center bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        row.hlmPeraga
                      )}
                    </td>
                    <td className="border border-slate-800 text-center font-semibold text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.hlmBuku}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r => (r.id === row.id ? { ...r, hlmBuku: v } : r))
                            }));
                          }}
                          className="w-full h-6 text-center bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        row.hlmBuku
                      )}
                    </td>
                    <td className="border border-slate-800 px-1.5 font-medium text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.targetHafalanSurat}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r =>
                                r.id === row.id ? { ...r, targetHafalanSurat: v } : r
                              )
                            }));
                          }}
                          className="w-full h-6 px-1 bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        <span className="block px-1">{row.targetHafalanSurat}</span>
                      )}
                    </td>
                    <td className="border border-slate-800 px-1.5 font-medium text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.drillHafalanSurat}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r =>
                                r.id === row.id ? { ...r, drillHafalanSurat: v } : r
                              )
                            }));
                          }}
                          className="w-full h-6 px-1 bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        <span className="block px-1">{row.drillHafalanSurat}</span>
                      )}
                    </td>
                    <td className="border border-slate-800 text-center font-semibold text-slate-900 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.tm}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r => (r.id === row.id ? { ...r, tm: v } : r))
                            }));
                          }}
                          className="w-full h-6 text-center bg-amber-50/40 text-[11px]"
                        />
                      ) : (
                        row.tm
                      )}
                    </td>

                    {/* 30 Week Cells */}
                    {activeSheet.monthNames.map((_, mIdx) =>
                      [1, 2, 3, 4, 5].map(w => {
                        const key = `${mIdx}_${w}`;
                        const cellVal = row.weekValues[key] ?? '';
                        return (
                          <td
                            key={key}
                            className="border border-slate-800 text-center font-semibold text-slate-900 p-0"
                          >
                            {isEditing ? (
                              <input
                                type="text"
                                value={cellVal}
                                onChange={e => {
                                  const v = e.target.value;
                                  updateActiveSheet(s => ({
                                    ...s,
                                    rows: s.rows.map(r =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            weekValues: { ...r.weekValues, [key]: v }
                                          }
                                        : r
                                    )
                                  }));
                                }}
                                className="w-full h-6 text-center text-[10px] bg-transparent focus:bg-amber-100 focus:outline-none"
                              />
                            ) : (
                              cellVal
                            )}
                          </td>
                        );
                      })
                    )}

                    <td className="border border-slate-800 px-1 text-center text-slate-800 p-0">
                      {isEditing ? (
                        <input
                          type="text"
                          value={row.keterangan}
                          onChange={e => {
                            const v = e.target.value;
                            updateActiveSheet(s => ({
                              ...s,
                              rows: s.rows.map(r => (r.id === row.id ? { ...r, keterangan: v } : r))
                            }));
                          }}
                          className="w-full h-6 px-1 bg-amber-50/40 text-[10px]"
                        />
                      ) : (
                        row.keterangan
                      )}
                    </td>

                    {isEditing && (
                      <td className="no-print border border-slate-800 text-center p-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                          title="Hapus baris ini"
                        >
                          <Trash2 className="w-3.5 h-3.5 mx-auto" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}

                {/* Row: Ujian Kenaikan Jilid */}
                <tr className="h-6 font-bold text-slate-900 bg-white">
                  <td colSpan={6} className="border border-slate-800 text-center font-extrabold">
                    Ujian Kenaikan Jilid
                  </td>
                  <td className="border border-slate-800 text-center p-0">
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.ujianKenaikanJilidTM}
                        onChange={e =>
                          updateActiveSheet(s => ({ ...s, ujianKenaikanJilidTM: e.target.value }))
                        }
                        className="w-full h-6 text-center bg-amber-50/40 text-[11px]"
                      />
                    ) : (
                      activeSheet.ujianKenaikanJilidTM
                    )}
                  </td>
                  {activeSheet.monthNames.map((_, mIdx) =>
                    [1, 2, 3, 4, 5].map(w => {
                      const key = `${mIdx}_${w}`;
                      const val = activeSheet.ujianKenaikanJilidWeeks?.[key] ?? '';
                      return (
                        <td key={`ukj_${key}`} className="border border-slate-800 text-center p-0">
                          {isEditing ? (
                            <input
                              type="text"
                              value={val}
                              onChange={e => {
                                const v = e.target.value;
                                updateActiveSheet(s => ({
                                  ...s,
                                  ujianKenaikanJilidWeeks: {
                                    ...(s.ujianKenaikanJilidWeeks || {}),
                                    [key]: v
                                  }
                                }));
                              }}
                              className="w-full h-6 text-center text-[10px] bg-transparent focus:bg-amber-100 focus:outline-none"
                            />
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })
                  )}
                  <td className="border border-slate-800 px-1 text-center p-0">
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.ujianKenaikanJilidKeterangan}
                        onChange={e =>
                          updateActiveSheet(s => ({
                            ...s,
                            ujianKenaikanJilidKeterangan: e.target.value
                          }))
                        }
                        className="w-full h-6 px-1 bg-amber-50/40 text-[10px]"
                      />
                    ) : (
                      activeSheet.ujianKenaikanJilidKeterangan
                    )}
                  </td>
                  {isEditing && <td className="no-print border border-slate-800" />}
                </tr>

                {/* Row: Total Pertemuan */}
                <tr className="h-6 font-extrabold text-slate-900 bg-white">
                  <td colSpan={6} className="border border-slate-800 text-center">
                    Total Pertemuan
                  </td>
                  <td className="border border-slate-800 text-center p-0">
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeSheet.totalPertemuanOverride ?? calculatedTotalPertemuan}
                        onChange={e =>
                          updateActiveSheet(s => ({ ...s, totalPertemuanOverride: e.target.value }))
                        }
                        className="w-full h-6 text-center font-extrabold bg-amber-50/60 text-[11px]"
                      />
                    ) : (
                      calculatedTotalPertemuan
                    )}
                  </td>
                  <td colSpan={31} className="border border-slate-800" />
                  {isEditing && <td className="no-print border border-slate-800" />}
                </tr>
              </tbody>
            </table>

            {/* TWO PROPORTIONAL SIGNATURES: KOORDINATOR & MUSYRIF HALAQAH */}
            <div className="grid grid-cols-2 gap-8 pt-6 px-4 text-xs text-slate-900">
              {/* Left Signature: Koordinator Al-Qur'an */}
              <div className="space-y-1">
                <div>Mengetahui,</div>
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.signRoleTitle || "Koordinator Al Qur'an"}
                    onChange={e => updateActiveSheet(s => ({ ...s, signRoleTitle: e.target.value }))}
                    className="w-full border border-amber-400 rounded px-2 py-0.5 text-xs bg-amber-50/40"
                  />
                ) : (
                  <div className="font-semibold">{activeSheet.signRoleTitle || "Koordinator Al Qur'an"}</div>
                )}
                <div className="h-12" />
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.signCoordinatorName}
                    onChange={e =>
                      updateActiveSheet(s => ({ ...s, signCoordinatorName: e.target.value }))
                    }
                    className="w-full border border-amber-400 rounded px-2 py-0.5 text-xs font-bold bg-amber-50/40"
                  />
                ) : (
                  <div className="font-bold underline">{activeSheet.signCoordinatorName}</div>
                )}
              </div>

              {/* Right Signature: Musyrif / Guru Tahfizh */}
              <div className="space-y-1 text-right">
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.signPlaceDate}
                    onChange={e => updateActiveSheet(s => ({ ...s, signPlaceDate: e.target.value }))}
                    className="w-48 ml-auto text-right border border-amber-400 rounded px-2 py-0.5 text-xs bg-amber-50/40 block"
                  />
                ) : (
                  <div>{activeSheet.signPlaceDate}</div>
                )}
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.signMusyrifTitle || 'Guru / Musyrif Halaqah'}
                    onChange={e => updateActiveSheet(s => ({ ...s, signMusyrifTitle: e.target.value }))}
                    className="w-48 ml-auto text-right border border-amber-400 rounded px-2 py-0.5 text-xs bg-amber-50/40 block"
                  />
                ) : (
                  <div className="font-semibold">
                    {activeSheet.signMusyrifTitle || 'Guru / Musyrif Halaqah'}
                  </div>
                )}
                <div className="h-12" />
                {isEditing ? (
                  <input
                    type="text"
                    value={activeSheet.signMusyrifName || `(${activeSheet.musyrifName || 'Ustadz Pembimbing'})`}
                    onChange={e => updateActiveSheet(s => ({ ...s, signMusyrifName: e.target.value }))}
                    className="w-56 ml-auto text-right border border-amber-400 rounded px-2 py-0.5 text-xs font-bold bg-amber-50/40 block"
                  />
                ) : (
                  <div className="font-bold underline">
                    {activeSheet.signMusyrifName || `(${activeSheet.musyrifName || 'Ustadz Pembimbing'})`}
                  </div>
                )}
              </div>
            </div>
            {/* PRINTABLE ACC STATUS & NOTE FOOTER */}
            {(activeSheet.reviewStatus || activeSheet.reviewNote) && (
              <div className="mt-3 p-2.5 border border-slate-400 rounded text-[11px] text-slate-800 bg-slate-50/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    Status ACC Koordinator / Admin:{' '}
                    <span className="underline">{getNormalizedProsemReviewStatus(activeSheet)}</span>
                  </span>
                  {activeSheet.reviewedBy && (
                    <span className="text-slate-600">
                      Oleh: {activeSheet.reviewedBy}
                      {activeSheet.reviewedAt ? ` (${formatProsemReviewTimestamp(activeSheet.reviewedAt)})` : ''}
                    </span>
                  )}
                </div>
                {activeSheet.reviewNote?.trim() && (
                  <p className="mt-1 text-slate-700">
                    <strong>Catatan:</strong> {activeSheet.reviewNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Buat Lembar Prosem Baru Per Halaqah */}
      {showNewSheetModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Table2 className="w-4 h-4 text-[#D4AF37]" />
                <span>Buat Lembar Program Semester (Prosem) Halaqah</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewSheetModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateNewSheet} className="space-y-3 text-xs">
              {/* 1. Pilih Halaqah */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Pilih Halaqah *</label>
                <select
                  value={newSheetForm.halaqahId}
                  onChange={e => {
                    const selId = e.target.value;
                    const foundHlq = teacherOwnedHalaqahs.find(h => h.id === selId) || allHalaqahs.find(h => h.id === selId);
                    const teacherOfHlq = allTeachers.find(t => t.id === foundHlq?.teacherId);
                    setNewSheetForm({
                      ...newSheetForm,
                      halaqahId: selId,
                      halaqahName: foundHlq?.name || 'Halaqah',
                      musyrifId: isTeacherOnly
                        ? currentTeacher?.id || currentUser?.teacherId || newSheetForm.musyrifId
                        : foundHlq?.teacherId || teacherOfHlq?.id || 't-1',
                      musyrifName: isTeacherOnly
                        ? currentTeacher?.name || currentUser?.name || newSheetForm.musyrifName
                        : foundHlq?.teacherName || teacherOfHlq?.name || 'Ustadz Pembimbing'
                    });
                  }}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs"
                >
                  {teacherOwnedHalaqahs.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.name} {h.teacherName ? `(${h.teacherName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Guru / Musyrif Halaqah */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Guru / Musyrif Halaqah *
                </label>
                {isTeacherOnly ? (
                  <div className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg font-semibold text-xs text-slate-700 flex items-center justify-between">
                    <span>{currentTeacher?.name || currentUser?.name || newSheetForm.musyrifName}</span>
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                ) : (
                  <select
                    value={newSheetForm.musyrifId}
                    onChange={e => {
                      const tId = e.target.value;
                      const foundT = allTeachers.find(t => t.id === tId);
                      setNewSheetForm({
                        ...newSheetForm,
                        musyrifId: tId,
                        musyrifName: foundT?.name || newSheetForm.musyrifName
                      });
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs"
                  >
                    {allTeachers.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* 3. Semester */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Semester *</label>
                  <select
                    value={newSheetForm.semester}
                    onChange={e =>
                      setNewSheetForm({ ...newSheetForm, semester: e.target.value as any })
                    }
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs"
                  >
                    <option value="Semester I">Semester I (Juli – Des)</option>
                    <option value="Semester II">Semester II (Jan – Jun)</option>
                  </select>
                </div>

                {/* 4. Jilid / Jenjang */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenjang / Jilid *</label>
                  <select
                    value={newSheetForm.jilidLabel}
                    onChange={e => setNewSheetForm({ ...newSheetForm, jilidLabel: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-xs"
                  >
                    {PROSEM_JILID_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewSheetModal(false)}
                  className="px-3.5 py-1.5 text-slate-600 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#1E293B] hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Buat Lembar Prosem</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
