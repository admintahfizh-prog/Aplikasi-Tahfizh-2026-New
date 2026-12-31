import {
  KaldikCell,
  KaldikData,
  KaldikEffectiveMonth,
  KaldikMonthRow
} from '../data/kaldikProsemData';

export type FiveWeeks = [
  number | null,
  number | null,
  number | null,
  number | null,
  number | null
];

/**
 * Menentukan apakah sebuah sel tanggal di Kaldik merupakan hari aktif/efektif
 * (sel normal dengan angka positif, bukan hari Minggu, libur, atau kode kegiatan seperti LS/ASTS/ASAS).
 */
export function isEffectiveDayCell(cell?: KaldikCell): boolean {
  if (!cell) return false;
  const style = cell.style || 'normal';
  if (style !== 'normal') return false;
  const trimmed = String(cell.text ?? '').trim();
  return /^\d+$/.test(trimmed) && Number(trimmed) > 0;
}

/**
 * Menentukan indeks pekan (0..4 untuk Pekan 1..5) untuk suatu tanggal dalam bulan.
 * Mengikuti pola kalender sekolah: setiap hari Minggu (sunday_red) menutup pekan berjalan.
 * Bila tanggal 1 atau 2 sudah jatuh pada hari Minggu (akhir pekan di awal bulan),
 * pekan pertama dimulai pada pekan efektif berikutnya agar selaras dengan format Kaldik sekolah.
 */
export function getDayWeekIndex(month: KaldikMonthRow, day: number): number {
  const sundays: number[] = [];
  for (let d = 1; d <= 31; d++) {
    if (month.days[d]?.style === 'sunday_red') {
      sundays.push(d);
    }
  }

  if (sundays.length === 0) {
    return Math.min(4, Math.floor((day - 1) / 7));
  }

  const effectiveSundays = sundays[0] <= 2 ? sundays.slice(1) : sundays;
  let weekIdx = 0;
  for (const sun of effectiveSundays) {
    if (day > sun) weekIdx++;
    else break;
  }
  return Math.min(4, weekIdx);
}

/**
 * Menghitung jumlah hari efektif per pekan (Pekan 1..5) untuk satu bulan
 * langsung dari kotak-kotak hari aktif pada tabel Kaldik.
 */
export function computeEffectiveWeeksForMonth(month: KaldikMonthRow): FiveWeeks {
  const counts = [0, 0, 0, 0, 0];
  for (let d = 1; d <= 31; d++) {
    if (isEffectiveDayCell(month.days[d])) {
      counts[getDayWeekIndex(month, d)] += 1;
    }
  }
  return [
    counts[0] > 0 ? counts[0] : null,
    counts[1] > 0 ? counts[1] : null,
    counts[2] > 0 ? counts[2] : null,
    counts[3] > 0 ? counts[3] : null,
    counts[4] > 0 ? counts[4] : null
  ];
}

/**
 * Mengurutkan ulang nomor hari aktif secara berurutan mulai dari angka 1
 * untuk Semester 1 (bulan indeks 0..5) atau Semester 2 (bulan indeks 6..11).
 */
export function renumberSemesterActiveDays(
  months: KaldikMonthRow[],
  semester: 1 | 2
): { months: KaldikMonthRow[]; count: number } {
  const startIdx = semester === 1 ? 0 : 6;
  const endIdx = semester === 1 ? 5 : 11;
  let counter = 1;

  const updatedMonths = months.map((month, mIdx) => {
    if (mIdx < startIdx || mIdx > endIdx) return month;
    let changed = false;
    const nextDays: Record<number, KaldikCell> = { ...month.days };
    for (let d = 1; d <= 31; d++) {
      const cell = month.days[d];
      if (isEffectiveDayCell(cell)) {
        const target = String(counter++);
        if (cell.text !== target) {
          nextDays[d] = { ...cell, text: target, style: 'normal' };
          changed = true;
        }
      }
    }
    return changed ? { ...month, days: nextDays } : month;
  });

  return { months: updatedMonths, count: counter - 1 };
}

/**
 * Menghitung jumlah hari aktif saat ini pada semester tertentu untuk mengetahui angka urut berikutnya.
 */
export function countSemesterActiveDays(months: KaldikMonthRow[], semester: 1 | 2): number {
  const startIdx = semester === 1 ? 0 : 6;
  const endIdx = semester === 1 ? 5 : 11;
  let count = 0;
  for (let mIdx = startIdx; mIdx <= endIdx && mIdx < months.length; mIdx++) {
    const month = months[mIdx];
    for (let d = 1; d <= 31; d++) {
      if (isEffectiveDayCell(month.days[d])) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Angka urut hari aktif berikutnya (dimulai dari 1 setiap semester).
 */
export function getNextEffectiveNumber(months: KaldikMonthRow[], semester: 1 | 2): number {
  return countSemesterActiveDays(months, semester) + 1;
}

/**
 * Menyinkronkan tabel hari efektif Semester 1 & 2 dari grid kalender 12 bulan.
 * Jika `renumber: true`, semua hari aktif di Semester 1 dan Semester 2 otomatis dinomori ulang mulai dari 1.
 * Nilai jam efektif (`jamWeeks`) tetap dipertahankan.
 */
export function recalculateKaldikEffective(
  kaldik: KaldikData,
  options?: { renumber?: boolean }
): KaldikData {
  let nextMonths = kaldik.months;
  if (options?.renumber) {
    nextMonths = renumberSemesterActiveDays(nextMonths, 1).months;
    nextMonths = renumberSemesterActiveDays(nextMonths, 2).months;
  }

  const buildEffectiveList = (
    existing: KaldikEffectiveMonth[],
    startIdx: number
  ): KaldikEffectiveMonth[] => {
    return Array.from({ length: 6 }, (_, offset) => {
      const mIdx = startIdx + offset;
      const monthRow = nextMonths[mIdx];
      const prevEff = existing[offset];
      const computedWeeks: FiveWeeks = monthRow
        ? computeEffectiveWeeksForMonth(monthRow)
        : [null, null, null, null, null];

      return {
        monthName: prevEff?.monthName || monthRow?.monthName || '',
        weeks: computedWeeks,
        ...(prevEff?.jamWeeks ? { jamWeeks: prevEff.jamWeeks } : {})
      };
    });
  };

  return {
    ...kaldik,
    months: nextMonths,
    semester1Effective: buildEffectiveList(kaldik.semester1Effective || [], 0),
    semester2Effective: buildEffectiveList(kaldik.semester2Effective || [], 6)
  };
}

/**
 * Menjumlahkan total hari efektif & jam efektif per pekan (kolom 1..5), per bulan, dan per semester.
 */
export function computeSemesterEffectiveTotals(list: KaldikEffectiveMonth[]) {
  const weekTotals: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  const jamWeekTotals: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  let totalDays = 0;
  let totalWeeks = 0;
  let totalJam = 0;
  let totalJamWeeks = 0;

  list.forEach(m => {
    m.weeks.forEach((w, idx) => {
      if (typeof w === 'number' && w > 0) {
        totalDays += w;
        totalWeeks += 1;
        if (idx >= 0 && idx < 5) weekTotals[idx] += w;
      }
    });

    const jamList = m.jamWeeks || [];
    jamList.forEach((w, idx) => {
      if (typeof w === 'number' && w > 0) {
        totalJam += w;
        totalJamWeeks += 1;
        if (idx >= 0 && idx < 5) jamWeekTotals[idx] += w;
      }
    });
  });

  return {
    weekTotals,
    jamWeekTotals,
    totalDays,
    totalWeeks,
    totalJam,
    totalJamWeeks
  };
}
