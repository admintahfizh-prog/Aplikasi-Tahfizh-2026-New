import { Student, UmmiRecord } from '../types';
import { SURAH_LIST } from '../data/quranData';

export function normalizeUmmiJilidName(rawJilid?: string): string {
  if (!rawJilid || rawJilid === '-') return '-';
  const trimmed = rawJilid.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'munaqasyah' || lower === 'munaqosyah') return 'Munaqosyah';
  if (lower === 'tahfidz' || lower === 'tahfizh') return 'Tahfizh';
  if (lower === 'alquran' || lower === "al-qur'an" || lower === 'al-quran' || lower === 'al quran' || lower === "al qur'an") {
    return "Al-Qur'an";
  }
  if (lower === 'ghorib' || lower === 'gharib') return 'Gharib';
  if (lower === 'tajwid') return 'Tajwid';
  if (lower === 'turjuman') return 'Turjuman';
  if (lower === 'pra-tk' || lower === 'pra tk' || lower === 'pratk') return 'Pra-TK';
  return trimmed;
}

export function isUmmiAlQuranLevel(jilid?: string): boolean {
  if (!jilid) return false;
  return normalizeUmmiJilidName(jilid) === "Al-Qur'an";
}

export function formatUmmiTilawahRange(
  surahName?: string,
  startAyah?: number,
  endSurahName?: string,
  endAyah?: number
): string {
  const sName = (surahName || '').trim();
  if (!sName) return '';
  const sAyah = startAyah && startAyah > 0 ? startAyah : 1;
  const eSurah = (endSurahName || sName).trim();
  const eAyah = endAyah && endAyah > 0 ? endAyah : sAyah;

  if (eSurah && eSurah !== sName) {
    return `${sName} : ${sAyah} - ${eSurah} : ${eAyah}`;
  }
  if (sAyah === eAyah) {
    return `${sName} : ${sAyah}`;
  }
  return `${sName} : ${sAyah}-${eAyah}`;
}

export function extractSurahAyahFromText(text?: string): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (!trimmed) return '';

  // Remove leading Al-Qur'an label if present
  let cleaned = trimmed
    .replace(/^(?:tilawah\s+)?al[\s-]*qur['’`]?an\s*(?:[—\-–:|]\s*)?/i, '')
    .replace(/^tilawah\s*(?:tartil\s*)?(?:al[\s-]*qur['’`]?an)?\s*[:\-–—]?\s*/i, '')
    .trim();

  // Ignore pure page descriptions like "halaman 15" or "hal. 1"
  if (/^(?:halaman|hal\.?)\s*\d+$/i.test(cleaned)) {
    return '';
  }

  // Strip surrounding parens if whole string is wrapped
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  // Ignore generic descriptions that don't actually name a surah/ayah
  if (/^halaman\s*\d+$/i.test(cleaned)) return '';

  return cleaned;
}

export function getUmmiRecordCapaianShort(record?: UmmiRecord | null): string {
  if (!record) return '-';
  if (isUmmiAlQuranLevel(record.jilid)) {
    if (record.tilawahRange && record.tilawahRange.trim()) {
      return record.tilawahRange.trim();
    }
    if (record.surahName && record.surahName.trim()) {
      return formatUmmiTilawahRange(
        record.surahName,
        record.startAyah,
        record.endSurahName,
        record.endAyah
      );
    }
    const extracted = extractSurahAyahFromText(record.materialName);
    if (extracted && !extracted.toLowerCase().includes('waqaf ibtida')) {
      return extracted;
    }
    return 'Tilawah Al-Qur\'an';
  }
  return `Hal. ${record.page || 1}`;
}

export function getUmmiRecordFullLabel(record?: UmmiRecord | null): string {
  if (!record) return '-';
  const jilid = normalizeUmmiJilidName(record.jilid);
  if (isUmmiAlQuranLevel(jilid)) {
    const surahAyah = getUmmiRecordCapaianShort(record);
    return surahAyah && surahAyah !== 'Tilawah Al-Qur\'an'
      ? `${jilid} — ${surahAyah}`
      : `${jilid} (Tilawah)`;
  }
  return `${jilid} Hal. ${record.page || 1}`;
}

export function getStudentUmmiSurahAyah(student?: Student | null, latestRecord?: UmmiRecord | null): string {
  if (!student) return '';
  if (student.currentUmmiSurahAyah && student.currentUmmiSurahAyah.trim()) {
    return student.currentUmmiSurahAyah.trim();
  }
  if (latestRecord && isUmmiAlQuranLevel(latestRecord.jilid)) {
    const recText = getUmmiRecordCapaianShort(latestRecord);
    if (recText && recText !== 'Tilawah Al-Qur\'an') return recText;
  }
  if (student.raportUmmiCapaian && isUmmiAlQuranLevel(student.currentUmmiJilid || '')) {
    const parsed = extractSurahAyahFromText(student.raportUmmiCapaian);
    if (parsed) return parsed;
  }
  return 'Al-Fatihah : 1-7';
}

export function getStudentUmmiShortCapaian(student?: Student | null, latestRecord?: UmmiRecord | null): string {
  if (!student) return '-';
  const jilid = normalizeUmmiJilidName(student.currentUmmiJilid || latestRecord?.jilid || 'Jilid 1');
  if (jilid === '-') return '-';
  if (isUmmiAlQuranLevel(jilid)) {
    return getStudentUmmiSurahAyah(student, latestRecord);
  }
  const page = student.currentUmmiPage !== undefined && student.currentUmmiPage !== null && student.currentUmmiPage > 0
    ? student.currentUmmiPage
    : (latestRecord?.page || 1);
  return `Hal. ${page}`;
}

export function getStudentUmmiFullCapaian(student?: Student | null, latestRecord?: UmmiRecord | null): string {
  if (!student) return '-';
  const jilid = normalizeUmmiJilidName(student.currentUmmiJilid || latestRecord?.jilid || 'Jilid 1');
  if (jilid === '-') return '-';
  if (isUmmiAlQuranLevel(jilid)) {
    const surahAyah = getStudentUmmiSurahAyah(student, latestRecord);
    return `${jilid} (${surahAyah})`;
  }
  const page = student.currentUmmiPage !== undefined && student.currentUmmiPage !== null && student.currentUmmiPage > 0
    ? student.currentUmmiPage
    : (latestRecord?.page || 1);
  return `${jilid} (Hal. ${page})`;
}

export function formatUmmiRaportCapaian(
  jilid: string,
  page?: number,
  surahAyah?: string
): string {
  const norm = normalizeUmmiJilidName(jilid);
  if (norm === '-') return '-';
  if (isUmmiAlQuranLevel(norm)) {
    const clean = (surahAyah || '').trim();
    return clean ? `Al-Qur'an — ${clean}` : `Al-Qur'an — Al-Fatihah : 1-7`;
  }
  return `${norm} halaman ${page && page > 0 ? page : 1}`;
}

export function parseUmmiCapaianText(
  desc: string,
  fallbackJilid?: string,
  fallbackPage?: number,
  fallbackSurahAyah?: string
): { jilid: string; page: number; surahAyah: string } {
  const trimmed = (desc || '').trim();
  const lower = trimmed.toLowerCase();

  let jilid = normalizeUmmiJilidName(fallbackJilid || 'Jilid 1');
  if (jilid === '-') jilid = 'Jilid 1';

  if (lower.includes('pra-tk') || lower.includes('pra tk') || lower.includes('pratk')) jilid = 'Pra-TK';
  else if (lower.includes('munaqosyah') || lower.includes('munaqasyah')) jilid = 'Munaqosyah';
  else if (lower.includes('tahfizh') || lower.includes('tahfidz')) jilid = 'Tahfizh';
  else if (lower.includes('turjuman')) jilid = 'Turjuman';
  else if (lower.includes('gharib') || lower.includes('ghorib')) jilid = 'Gharib';
  else if (lower.includes('tajwid')) jilid = 'Tajwid';
  else if (lower.includes("al-qur'an") || lower.includes('al-quran') || lower.includes('alquran') || lower.includes('tilawah')) {
    jilid = "Al-Qur'an";
  } else {
    const jilidMatch = trimmed.match(/jilid\s*(\d+)/i);
    if (jilidMatch) {
      jilid = `Jilid ${jilidMatch[1]}`;
    }
  }

  if (isUmmiAlQuranLevel(jilid)) {
    const extracted = extractSurahAyahFromText(trimmed);
    const surahAyah = extracted || (fallbackSurahAyah && fallbackSurahAyah.trim()) || 'Al-Fatihah : 1-7';
    return {
      jilid: "Al-Qur'an",
      page: fallbackPage || 1,
      surahAyah
    };
  }

  const pageMatch = trimmed.match(/(?:halaman|hal\.?)\s*(\d+)/i) || trimmed.match(/(\d+)\s*$/);
  const page = pageMatch ? parseInt(pageMatch[1], 10) : (fallbackPage || 1);
  return {
    jilid,
    page: page > 0 ? page : 1,
    surahAyah: fallbackSurahAyah || ''
  };
}

/**
 * Mencoba mem-parsing string tilawah seperti "Al-Baqarah : 1-25" atau "Al-Fatihah : 1 - Al-Baqarah : 5"
 * agar form dapat langsung mengisi dropdown Surat Awal, Ayat Awal, Surat Akhir, Ayat Akhir.
 */
export function parseTilawahRangeToSurahAyah(rangeText?: string): {
  startSurahNumber: number;
  startAyah: number;
  endSurahNumber: number;
  endAyah: number;
} {
  const defaultRes = {
    startSurahNumber: 1,
    startAyah: 1,
    endSurahNumber: 1,
    endAyah: 7
  };

  if (!rangeText || !rangeText.trim()) return defaultRes;
  const clean = rangeText.trim();

  // Check multi-surah pattern: "SurahA : 1 - SurahB : 10"
  const multiParts = clean.split(/\s+(?:-|s\.d\.?|sd|sampai)\s+/i);
  if (multiParts.length === 2 && /[a-zA-Z]/.test(multiParts[1])) {
    const p1 = parseSingleSurahPart(multiParts[0]);
    const p2 = parseSingleSurahPart(multiParts[1]);
    if (p1 && p2) {
      return {
        startSurahNumber: p1.surahNumber,
        startAyah: p1.startAyah,
        endSurahNumber: p2.surahNumber,
        endAyah: p2.endAyah
      };
    }
  }

  const single = parseSingleSurahPart(clean);
  if (single) {
    return {
      startSurahNumber: single.surahNumber,
      startAyah: single.startAyah,
      endSurahNumber: single.surahNumber,
      endAyah: single.endAyah
    };
  }

  return defaultRes;
}

function parseSingleSurahPart(part: string): {
  surahNumber: number;
  startAyah: number;
  endAyah: number;
} | null {
  const cleaned = part.replace(/^QS\.?\s*/i, '').trim();
  // Match surah name followed optionally by ": start-end" or "start-end"
  const match = cleaned.match(/^(.+?)(?:\s*[:(]\s*(\d+)(?:\s*[-–]\s*(\d+))?\)?)?$/);
  if (!match) return null;

  const rawName = match[1].trim().toLowerCase().replace(/['`’]/g, "'");
  const foundSurah = SURAH_LIST.find(s => {
    const sNorm = s.name.toLowerCase().replace(/['`’]/g, "'");
    return sNorm === rawName || sNorm.replace(/[-\s']/g, '') === rawName.replace(/[-\s']/g, '');
  }) || SURAH_LIST.find(s => s.name.toLowerCase().includes(rawName));

  if (!foundSurah) return null;

  const a1 = match[2] ? parseInt(match[2], 10) : 1;
  const a2 = match[3] ? parseInt(match[3], 10) : (match[2] ? a1 : Math.min(foundSurah.totalAyahs, 10));

  return {
    surahNumber: foundSurah.number,
    startAyah: Math.max(1, Math.min(foundSurah.totalAyahs, a1)),
    endAyah: Math.max(1, Math.min(foundSurah.totalAyahs, a2))
  };
}
