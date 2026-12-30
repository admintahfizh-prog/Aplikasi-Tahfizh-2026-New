import { AppSettings, HalaqahGroup, Role, Teacher, User } from '../types';
import { ProsemReviewStatus, ProsemSheet } from '../data/kaldikProsemData';

/**
 * Strips common Islamic/Indonesian honorifics and academic titles for resilient name matching.
 */
function normalizePersonName(raw?: string): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .replace(/[(),.]/g, ' ')
    .replace(/\b(ustadzah|ustadz|ust|bpk|ibu|pak|bu|h|hj|kh|dr|drs|dra|lc|s\s*pd\s*i?|s\s*ag|m\s*ag|m\s*pd|s\s*kom|s\s*si|admin)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function namesMatch(a?: string, b?: string): boolean {
  const na = normalizePersonName(a);
  const nb = normalizePersonName(b);
  if (!na || !nb || na.length < 3 || nb.length < 3) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Returns true if the current user is an Admin or Koordinator Tahfizh.
 * Admin and Koordinator can view all teachers' Prosem sheets and give ACC / notes.
 */
export function isProsemReviewer(
  userRole: Role | undefined,
  currentUser?: User | null,
  currentTeacher?: Teacher | null,
  settings?: AppSettings | null
): boolean {
  const role = currentUser?.role || userRole;
  if (role === 'admin') return true;
  if (role !== 'guru') return false;

  const title = (currentUser?.title || '').toLowerCase();
  if (/koordinator|\bkoor\b|kepala\s*sekolah|wakasek/.test(title)) {
    return true;
  }

  const spec = (currentTeacher?.specialization || '').toLowerCase();
  if (/koordinator|\bkoor\b/.test(spec)) {
    return true;
  }

  const coordinatorName = settings?.tahfizhCoordinator;
  if (coordinatorName) {
    if (namesMatch(currentUser?.name, coordinatorName)) return true;
    if (namesMatch(currentTeacher?.name, coordinatorName)) return true;
  }

  return false;
}

/**
 * Human-readable reviewer label for ACC audit display.
 */
export function getProsemReviewerRoleLabel(
  userRole: Role | undefined,
  currentUser?: User | null
): string {
  const role = currentUser?.role || userRole;
  if (role === 'admin') {
    const title = (currentUser?.title || '').toLowerCase();
    return title.includes('koordinator') ? 'Koordinator / Admin' : 'Admin';
  }
  return 'Koordinator Tahfizh';
}

/**
 * Checks whether a given Prosem sheet belongs to the logged-in teacher.
 */
export function isProsemOwnedByTeacher(
  sheet: ProsemSheet,
  currentTeacher?: Teacher | null,
  currentUser?: User | null,
  halaqahGroups?: HalaqahGroup[]
): boolean {
  const teacherId = currentTeacher?.id || currentUser?.teacherId;

  if (teacherId && sheet.musyrifId && sheet.musyrifId === teacherId) {
    return true;
  }

  if (teacherId && sheet.halaqahId && halaqahGroups && halaqahGroups.length > 0) {
    const matchingGroup = halaqahGroups.find(g => g.id === sheet.halaqahId);
    if (matchingGroup && matchingGroup.teacherId === teacherId) {
      return true;
    }
  }

  if (currentTeacher?.name) {
    if (namesMatch(sheet.musyrifName, currentTeacher.name)) return true;
    if (namesMatch(sheet.signMusyrifName, currentTeacher.name)) return true;
  }

  if (currentUser?.name) {
    if (namesMatch(sheet.musyrifName, currentUser.name)) return true;
    if (namesMatch(sheet.signMusyrifName, currentUser.name)) return true;
  }

  return false;
}

/**
 * Returns only the Prosem sheets the user is allowed to view.
 * Admin & Koordinator see all sheets; regular Guru sees only their own sheets.
 */
export function filterProsemSheetsForUser(
  sheets: ProsemSheet[],
  userRole: Role | undefined,
  currentUser?: User | null,
  currentTeacher?: Teacher | null,
  halaqahGroups?: HalaqahGroup[],
  settings?: AppSettings | null
): ProsemSheet[] {
  if (isProsemReviewer(userRole, currentUser, currentTeacher, settings)) {
    return sheets;
  }
  if ((currentUser?.role || userRole) === 'guru') {
    return sheets.filter(sheet =>
      isProsemOwnedByTeacher(sheet, currentTeacher, currentUser, halaqahGroups)
    );
  }
  return [];
}

export function getNormalizedProsemReviewStatus(sheet?: ProsemSheet | null): ProsemReviewStatus {
  const status = sheet?.reviewStatus;
  if (status === 'ACC / Disetujui' || status === 'Perlu Revisi' || status === 'Menunggu ACC') {
    return status;
  }
  return 'Menunggu ACC';
}

export function formatProsemReviewTimestamp(iso?: string): string {
  if (!iso) return '';
  try {
    const dt = new Date(iso);
    if (isNaN(dt.getTime())) return iso;
    return dt.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}
