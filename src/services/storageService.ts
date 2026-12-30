import { 
  Student, 
  Teacher, 
  ClassItem, 
  HalaqahGroup,
  MemorizationRecord, 
  UmmiRecord, 
  LearningMaterial, 
  TargetProgress, 
  NotificationItem, 
  TahfizhViolation,
  MatrikulasiStudent,
  MatrikulasiRecord,
  AttendanceRecord,
  ExamSubmission,
  AppSettings, 
  User 
} from '../types';
import { 
  DEFAULT_SETTINGS, 
  INITIAL_CLASSES, 
  INITIAL_HALAQAH_GROUPS,
  INITIAL_MEMORIZATION_RECORDS, 
  INITIAL_NOTIFICATIONS, 
  INITIAL_STUDENTS, 
  INITIAL_TARGETS, 
  INITIAL_TEACHERS, 
  INITIAL_UMMI_RECORDS, 
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_USERS,
  INITIAL_VIOLATIONS 
} from '../data/initialData';
import { INITIAL_MATERIALS } from '../data/ummiData';
import { calculateCategory } from '../data/quranData';
import { INITIAL_MATRIKULASI_STUDENTS, INITIAL_MATRIKULASI_RECORDS } from '../data/iqroData';
import { isGrade8or9Student, isUmmiEnrolledStudent, isClass7Bto7E, isLegacyDefaultRaportTarget } from '../utils/gradeHelper';
import { getGradeFromScore } from '../utils/gradeConversion';
import { 
  isUmmiAlQuranLevel, 
  formatUmmiRaportCapaian, 
  getUmmiRecordCapaianShort, 
  getStudentUmmiSurahAyah,
  parseUmmiCapaianText 
} from '../utils/ummiHelper';
import { TermName } from '../types';
import { getStudentStandardTermTarget, evaluateHafalanTerm, evaluateUmmiTerm } from '../data/targetTermData';
import {
  findBlockedContentInObject,
  stripPasswordFromUser,
  constantTimeEqual,
  isValidFirestoreDocId
} from '../utils/security';
import { 
  KaldikData, 
  KaldikCategory,
  ProsemSheet, 
  INITIAL_KALDIK_DATA, 
  INITIAL_KALDIK_REGULER_DATA,
  INITIAL_PROSEM_SHEETS,
  DEFAULT_KALDIK_ACADEMIC_YEARS,
  normalizeAcademicYear,
  formatAcademicYearLabel,
  academicYearToStorageSuffix,
  buildKaldikForAcademicYear
} from '../data/kaldikProsemData';
import { 
  db, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  writeBatch,
  onSnapshot,
  query,
  where,
  isFirestoreQuotaError,
  disableFirestoreNetwork,
  enableFirestoreNetwork,
  testFirestoreConnection,
  handleFirestoreError,
  OperationType
} from './firebase';

const STORAGE_KEYS = {
  SETTINGS: 'tahfizh_smpia21_settings',
  USERS: 'tahfizh_smpia21_users',
  CLASSES: 'tahfizh_smpia21_classes',
  HALAQAH_GROUPS: 'tahfizh_smpia21_halaqah_groups',
  TEACHERS: 'tahfizh_smpia21_teachers',
  STUDENTS: 'tahfizh_smpia21_students',
  MEMORIZATION: 'tahfizh_smpia21_memorization',
  UMMI: 'tahfizh_smpia21_ummi',
  MATERIALS: 'tahfizh_smpia21_materials',
  TARGETS: 'tahfizh_smpia21_targets',
  NOTIFICATIONS: 'tahfizh_smpia21_notifications',
  CURRENT_USER: 'tahfizh_smpia21_current_user',
  VIOLATIONS: 'tahfizh_smpia21_violations',
  MATRIKULASI_STUDENTS: 'tahfizh_smpia21_matrikulasi_students',
  MATRIKULASI_RECORDS: 'tahfizh_smpia21_matrikulasi_records',
  ATTENDANCE: 'tahfizh_smpia21_attendance',
  EXAM_SUBMISSIONS: 'tahfizh_smpia21_exam_submissions',
  KALDIK: 'tahfizh_smpia21_kaldik_v1',
  KALDIK_REGULER: 'tahfizh_smpia21_kaldik_reguler_v1',
  KALDIK_BY_YEAR: 'tahfizh_smpia21_kaldik_by_year_v1',
  KALDIK_CUSTOM_YEARS: 'tahfizh_smpia21_kaldik_custom_years_v1',
  PROSEM: 'tahfizh_smpia21_prosem_v1',
  PROSEM_PENDING_IDS: 'tahfizh_smpia21_prosem_pending_ids',
  PROSEM_DELETED_IDS: 'tahfizh_smpia21_prosem_deleted_ids',
  PROSEM_TRASH: 'tahfizh_smpia21_prosem_trash_v1',
  PROSEM_SEED_SEM2_J23: 'tahfizh_smpia21_prosem_seed_sem2_j23_v1',
  CLOUD_SYNCED: 'tahfizh_smpia21_cloud_synced',
  QUOTA_EXCEEDED: 'tahfizh_smpia21_quota_exceeded',
  QUOTA_EXCEEDED_DATE: 'tahfizh_smpia21_quota_exceeded_date',
  QUOTA_EXCEEDED_REASON: 'tahfizh_smpia21_quota_exceeded_reason',
  DELETED_IDS: 'tahfizh_smpia21_deleted_ids',
  MATERIALS_CURRICULUM_VER: 'tahfizh_smpia21_materials_curriculum_ver'
};

const CURRENT_MATERIALS_CURRICULUM_VER = '2026-ummi-dewasa-panduan-v1';

const BUILTIN_MATERIAL_PREFIXES = [
  'mat-ummi-',
  'mat-gharib-',
  'mat-tajwid-',
  'mat-tahsin-',
  'mat-munaqosyah-',
  'mat-tahfizh-'
];

function isBuiltinMaterialId(id?: string): boolean {
  if (!id) return false;
  return BUILTIN_MATERIAL_PREFIXES.some(prefix => id.startsWith(prefix));
}

function mergeWithOfficialCurriculumMaterials(list: LearningMaterial[]): LearningMaterial[] {
  const customOnly = Array.isArray(list)
    ? list.filter(m => m && !isBuiltinMaterialId(m.id))
    : [];
  return [...INITIAL_MATERIALS, ...customOnly];
}

let activeSnapshotUnsubscribers: Array<() => void> = [];

function getTodayUtcDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function checkQuotaExceeded(): boolean {
  try {
    const flag = localStorage.getItem(STORAGE_KEYS.QUOTA_EXCEEDED) === 'true';
    if (!flag) return false;
    // Clear legacy false-positive quota lockouts triggered by write timeouts
    const reason = localStorage.getItem(STORAGE_KEYS.QUOTA_EXCEEDED_REASON);
    if (reason !== 'firestore_resource_exhausted') {
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_DATE);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_REASON);
      return false;
    }
    const savedDate = localStorage.getItem(STORAGE_KEYS.QUOTA_EXCEEDED_DATE);
    const today = getTodayUtcDateStr();
    // If a new UTC day has started, automatically reset the daily quota flag
    if (savedDate && savedDate !== today) {
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_DATE);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_REASON);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function stopRealtimeListeners(): void {
  if (activeSnapshotUnsubscribers.length > 0) {
    activeSnapshotUnsubscribers.forEach(unsub => {
      try {
        unsub();
      } catch {
        // Ignore unsubscribe error
      }
    });
    activeSnapshotUnsubscribers = [];
  }
  isCloudListenerAttached = false;
}

function markQuotaExceeded(exceeded: boolean): void {
  try {
    if (exceeded) {
      localStorage.setItem(STORAGE_KEYS.QUOTA_EXCEEDED, 'true');
      localStorage.setItem(STORAGE_KEYS.QUOTA_EXCEEDED_DATE, getTodayUtcDateStr());
      localStorage.setItem(STORAGE_KEYS.QUOTA_EXCEEDED_REASON, 'firestore_resource_exhausted');
      stopRealtimeListeners();
      disableFirestoreNetwork();
    } else {
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_DATE);
      localStorage.removeItem(STORAGE_KEYS.QUOTA_EXCEEDED_REASON);
    }
  } catch {
    // Ignore storage error
  }
}

// Defer Firestore network disable check until after module initialization
if (checkQuotaExceeded()) {
  Promise.resolve().then(() => {
    disableFirestoreNetwork().catch(() => {});
  });
}

function withWriteTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Firestore write timeout (koneksi lambat atau terputus)'));
    }, ms);
    promise
      .then(val => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(err => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function getDeletedIdsSet(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DELETED_IDS);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function markDeletedId(id: string): void {
  if (!id) return;
  try {
    const set = getDeletedIdsSet();
    set.add(String(id));
    localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(set)));
  } catch (e) {
    console.error('Error saving deleted ID:', e);
  }
}

function unmarkDeletedIds(ids: string[]): void {
  if (!ids || ids.length === 0) return;
  try {
    const set = getDeletedIdsSet();
    let changed = false;
    ids.forEach(id => {
      if (set.delete(String(id))) changed = true;
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(set)));
    }
  } catch (e) {
    console.error('Error removing deleted IDs:', e);
  }
}

function getIdSetFromStorage(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveIdSetToStorage(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch (e) {
    console.error(`Error saving ID set ${key}:`, e);
  }
}

function getProsemDeletedIdsSet(): Set<string> {
  const prosemDel = getIdSetFromStorage(STORAGE_KEYS.PROSEM_DELETED_IDS);
  return prosemDel;
}

function addProsemDeletedId(id: string): Set<string> {
  const s = getProsemDeletedIdsSet();
  if (id) {
    s.add(String(id));
    saveIdSetToStorage(STORAGE_KEYS.PROSEM_DELETED_IDS, s);
  }
  return s;
}

function removeProsemDeletedIds(ids: string[]): { set: Set<string>; changed: boolean } {
  const s = getProsemDeletedIdsSet();
  let changed = false;
  ids.forEach(id => {
    if (s.delete(String(id))) changed = true;
  });
  if (changed) {
    saveIdSetToStorage(STORAGE_KEYS.PROSEM_DELETED_IDS, s);
  }
  return { set: s, changed };
}

function getProsemPendingIdsSet(): Set<string> {
  return getIdSetFromStorage(STORAGE_KEYS.PROSEM_PENDING_IDS);
}

function addProsemPendingIds(ids: string[]): void {
  const s = getProsemPendingIdsSet();
  ids.forEach(id => {
    if (id) s.add(String(id));
  });
  saveIdSetToStorage(STORAGE_KEYS.PROSEM_PENDING_IDS, s);
}

function removeProsemPendingIds(ids: string[]): void {
  const s = getProsemPendingIdsSet();
  let changed = false;
  ids.forEach(id => {
    if (s.delete(String(id))) changed = true;
  });
  if (changed) {
    saveIdSetToStorage(STORAGE_KEYS.PROSEM_PENDING_IDS, s);
  }
}

async function syncProsemConfigMeta(deletedIds: string[]): Promise<{ ok: boolean; error?: string; isQuota?: boolean }> {
  const uniqueDeleted = Array.from(new Set(deletedIds.filter(Boolean).map(String))).slice(-500);
  return syncDocToCloud(
    'app_settings',
    'prosem_config',
    {
      migratedToCollection: true,
      initialized: true,
      deletedIds: uniqueDeleted,
      updatedAt: new Date().toISOString()
    },
    false
  );
}

interface ProsemTrashEntry {
  sheet: ProsemSheet;
  deletedAt: string;
}

function getProsemTrashEntries(): ProsemTrashEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROSEM_TRASH);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ProsemTrashEntry => Boolean(item && item.sheet && item.sheet.id));
  } catch {
    return [];
  }
}

function saveProsemTrashEntries(entries: ProsemTrashEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROSEM_TRASH, JSON.stringify(entries.slice(0, 25)));
  } catch (e) {
    console.warn('Error saving Prosem trash backup:', e);
  }
}

function addProsemTrashEntry(sheet: ProsemSheet): void {
  if (!sheet || !sheet.id) return;
  const idStr = String(sheet.id);
  const existing = getProsemTrashEntries().filter(entry => String(entry.sheet.id) !== idStr);
  saveProsemTrashEntries([{ sheet, deletedAt: new Date().toISOString() }, ...existing]);
}

function removeProsemTrashByIds(ids: string[]): void {
  if (!ids || ids.length === 0) return;
  const idSet = new Set(ids.map(String));
  const existing = getProsemTrashEntries();
  const filtered = existing.filter(entry => !idSet.has(String(entry.sheet.id)));
  if (filtered.length !== existing.length) {
    saveProsemTrashEntries(filtered);
  }
}

// Reentrancy guard to prevent recursive generation loops
let isAutoGeneratingTermTargets = false;

// Local storage helpers
function getItem<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultVal;
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Error reading ${key} from storage:`, e);
    return defaultVal;
  }
}

function setItem<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn(`Error writing ${key} to storage, attempting safe serialization:`, e);
    try {
      const seen = new WeakSet();
      const safeStr = JSON.stringify(val, (_k, v) => {
        if (typeof v === 'object' && v !== null) {
          if (seen.has(v)) return undefined;
          seen.add(v);
        }
        return v;
      });
      localStorage.setItem(key, safeStr);
    } catch (fallbackErr) {
      console.error(`Failed writing ${key} to storage even with safe serialization:`, fallbackErr);
    }
  }
}

function rEndSurah(r: MemorizationRecord): string {
  if (r.endSurahName && r.endSurahName !== r.surahName) {
    return `${r.surahName}:${r.startAyah} - ${r.endSurahName}:${r.endAyah}`;
  }
  return `${r.surahName}: ${r.startAyah}-${r.endAyah}`;
}

// Background Cloud Sync Helpers
async function syncCollectionToCloud(collectionName: string, items: any[], merge: boolean = true): Promise<{ ok: boolean; error?: string; isQuota?: boolean }> {
  try {
    if (!items || items.length === 0) return { ok: true };
    if (checkQuotaExceeded()) {
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    // Chunk items into batches of 300 (Firestore limit is 500)
    for (let i = 0; i < items.length; i += 300) {
      if (checkQuotaExceeded()) {
        return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
      }
      const chunk = items.slice(i, i + 300);
      const batch = writeBatch(db);
      for (const item of chunk) {
        if (!item || !item.id) continue;
        const docId = String(item.id);
        if (!isValidFirestoreDocId(docId)) {
          return { ok: false, error: 'ID dokumen tidak valid dan ditolak oleh sistem keamanan.' };
        }
        const sanitized = JSON.parse(JSON.stringify(item));
        const securityError = findBlockedContentInObject(sanitized, collectionName);
        if (securityError) {
          return { ok: false, error: securityError };
        }
        const ref = doc(db, collectionName, docId);
        if (merge) {
          batch.set(ref, sanitized, { merge: true });
        } else {
          batch.set(ref, sanitized);
        }
      }
      await withWriteTimeout(batch.commit(), 8000);
    }
    console.log(`[Cloud Sync] Synced ${items.length} docs to collection '${collectionName}'`);
    return { ok: true };
  } catch (err: any) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded(true);
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    handleFirestoreError(err, OperationType.WRITE, collectionName);
    console.warn(`[Cloud Sync] Batch write warning for ${collectionName}:`, err);
    return { ok: false, error: err?.message || `Gagal menyimpan ke ${collectionName}` };
  }
}

async function syncDocToCloud(collectionName: string, id: string, data: any, merge: boolean = true): Promise<{ ok: boolean; error?: string; isQuota?: boolean }> {
  try {
    if (!id || !data) return { ok: false, error: 'Data tidak valid.' };
    if (checkQuotaExceeded()) {
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    const docId = String(id);
    if (!isValidFirestoreDocId(docId)) {
      return { ok: false, error: 'ID dokumen tidak valid dan ditolak oleh sistem keamanan.' };
    }
    const sanitized = JSON.parse(JSON.stringify(data));
    const securityError = findBlockedContentInObject(sanitized, collectionName);
    if (securityError) {
      return { ok: false, error: securityError };
    }
    const ref = doc(db, collectionName, docId);
    if (merge) {
      await withWriteTimeout(setDoc(ref, sanitized, { merge: true }), 8000);
    } else {
      await withWriteTimeout(setDoc(ref, sanitized), 8000);
    }
    console.log(`[Cloud Sync] Synced doc '${collectionName}/${id}'`);
    return { ok: true };
  } catch (err: any) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded(true);
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${id}`);
    console.warn(`[Cloud Sync] Doc write warning for ${collectionName}/${id}:`, err);
    return { ok: false, error: err?.message || `Gagal menyimpan ${collectionName}/${id}` };
  }
}

async function deleteDocFromCloud(collectionName: string, id: string): Promise<{ ok: boolean; error?: string; isQuota?: boolean }> {
  try {
    if (!id) return { ok: true };
    if (checkQuotaExceeded()) {
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    const docId = String(id);
    if (!isValidFirestoreDocId(docId)) {
      return { ok: false, error: 'ID dokumen tidak valid.' };
    }
    const ref = doc(db, collectionName, docId);
    await withWriteTimeout(deleteDoc(ref), 8000);
    console.log(`[Cloud Sync] Deleted doc '${collectionName}/${id}'`);
    return { ok: true };
  } catch (err: any) {
    if (isFirestoreQuotaError(err)) {
      markQuotaExceeded(true);
      return { ok: false, isQuota: true, error: 'Batas kuota harian Firebase Firestore tercapai.' };
    }
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    console.warn(`[Cloud Sync] Delete warning for ${collectionName}/${id}:`, err);
    return { ok: false, error: err?.message || `Gagal menghapus ${collectionName}/${id}` };
  }
}

// Global Cloud Sync Listener
let isCloudListenerAttached = false;
type SyncCallback = () => void;
const syncListeners: SyncCallback[] = [];

// Deterministic comparator for Memorization & Ummi records: newest date first, then newest _updatedAt, then newest ID
function compareRecordsDesc(
  a: { id?: string; date?: string; _updatedAt?: number },
  b: { id?: string; date?: string; _updatedAt?: number }
): number {
  const timeA = a?.date ? new Date(a.date).getTime() : 0;
  const timeB = b?.date ? new Date(b.date).getTime() : 0;
  if (timeB !== timeA) return timeB - timeA;
  const updA = (a as any)?._updatedAt || 0;
  const updB = (b as any)?._updatedAt || 0;
  if (updB !== updA) return updB - updA;
  return String(b?.id || '').localeCompare(String(a?.id || ''), undefined, { numeric: true });
}

// Safe merge helper: merges incoming cloud snapshots into local storage WITHOUT triggering write-backs inside onSnapshot
function mergeCloudSnapshotWithLocal<T extends { id: string }>(
  key: string,
  cloudList: T[],
  _collectionName: string,
  sortCompare?: (a: T, b: T) => number
): T[] {
  const deletedSet = getDeletedIdsSet();
  const localList = getItem<T[]>(key, []).filter(item => item && item.id && !deletedSet.has(String(item.id)));
  const cloudMap = new Map<string, T>();
  
  cloudList.forEach(item => {
    if (item && item.id) {
      const idStr = String(item.id);
      if (deletedSet.has(idStr)) {
        return;
      }
      const existing = cloudMap.get(idStr);
      if (!existing || ((item as any)._updatedAt || 0) >= ((existing as any)._updatedAt || 0)) {
        cloudMap.set(idStr, item);
      }
    }
  });

  localList.forEach(localItem => {
    if (localItem && localItem.id) {
      const idStr = String(localItem.id);
      const cloudItem = cloudMap.get(idStr);
      if (!cloudItem) {
        // Keep local item that hasn't arrived in cloud yet
        cloudMap.set(idStr, localItem);
      } else {
        const localUpdated = (localItem as any)._updatedAt || 0;
        const cloudUpdated = (cloudItem as any)._updatedAt || 0;
        if (localUpdated > cloudUpdated) {
          cloudMap.set(idStr, localItem);
        }
      }
    }
  });

  const merged = Array.from(cloudMap.values());
  if (sortCompare) {
    merged.sort(sortCompare);
  }

  setItem(key, merged);
  return merged;
}

export const storageService = {
  // Subscribe to realtime cloud updates
  onSyncChange(cb: SyncCallback) {
    syncListeners.push(cb);
    return () => {
      const idx = syncListeners.indexOf(cb);
      if (idx >= 0) syncListeners.splice(idx, 1);
    };
  },

  notifyListeners() {
    syncListeners.forEach(cb => {
      try { cb(); } catch (e) { console.error(e); }
    });
  },

  // Attach Realtime Multi-Device Listeners
  startRealtimeSync() {
    if (isCloudListenerAttached || checkQuotaExceeded()) return;
    isCloudListenerAttached = true;
    console.log('[Cloud Sync] Starting realtime multi-device listeners...');

    const onListenerError = (label: string) => (err: unknown) => {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded(true);
        this.notifyListeners();
        return;
      }
      console.warn(`[Cloud Sync] ${label} listener warning:`, err);
    };

    try {
      // 1. Memorization Records
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'memorization_records'), (snap) => {
          const list: MemorizationRecord[] = [];
          snap.forEach(d => {
            const item = d.data() as MemorizationRecord;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.MEMORIZATION,
            list,
            'memorization_records',
            compareRecordsDesc
          );
          this.notifyListeners();
        }, onListenerError('Memorization'))
      );

      // 2. Ummi Records
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'ummi_records'), (snap) => {
          const list: UmmiRecord[] = [];
          snap.forEach(d => {
            const item = d.data() as UmmiRecord;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.UMMI,
            list,
            'ummi_records',
            compareRecordsDesc
          );
          this.notifyListeners();
        }, onListenerError('Ummi'))
      );

      // 3. Students
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'students'), (snap) => {
          const list: Student[] = [];
          snap.forEach(d => {
            const item = d.data() as Student;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.STUDENTS, list, 'students');
          this.notifyListeners();
        }, onListenerError('Students'))
      );

      // 4. Teachers
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'teachers'), (snap) => {
          const list: Teacher[] = [];
          snap.forEach(d => {
            const item = d.data() as Teacher;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.TEACHERS, list, 'teachers');
          this.notifyListeners();
        }, onListenerError('Teachers'))
      );

      // 5. Classes
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'classes'), (snap) => {
          const list: ClassItem[] = [];
          snap.forEach(d => {
            const item = d.data() as ClassItem;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.CLASSES, list, 'classes');
          this.notifyListeners();
        }, onListenerError('Classes'))
      );

      // 5b. Halaqah Groups (Intelligent Realtime Sync)
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'halaqah_groups'), (snap) => {
          const list: HalaqahGroup[] = [];
          snap.forEach(d => {
            const item = d.data() as HalaqahGroup;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.HALAQAH_GROUPS,
            list,
            'halaqah_groups',
            (a, b) => (a.name || '').localeCompare(b.name || '', 'id', { numeric: true, sensitivity: 'base' })
          );
          this.notifyListeners();
        }, onListenerError('Halaqah Groups'))
      );

      // 6. Targets
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'targets'), (snap) => {
          const list: TargetProgress[] = [];
          snap.forEach(d => {
            const item = d.data() as TargetProgress;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.TARGETS, list, 'targets');
          this.notifyListeners();
        }, onListenerError('Targets'))
      );

      // 7. Materials
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'materials'), (snap) => {
          const list: LearningMaterial[] = [];
          snap.forEach(d => {
            const item = d.data() as LearningMaterial;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.MATERIALS, list, 'materials');
          const syncedMat = mergeWithOfficialCurriculumMaterials(getItem<LearningMaterial[]>(STORAGE_KEYS.MATERIALS, INITIAL_MATERIALS));
          setItem(STORAGE_KEYS.MATERIALS, syncedMat);
          this.notifyListeners();
        }, onListenerError('Materials'))
      );

      // 8. Violations
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'violations'), (snap) => {
          const list: TahfizhViolation[] = [];
          snap.forEach(d => {
            const item = d.data() as TahfizhViolation;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.VIOLATIONS,
            list,
            'violations',
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          this.notifyListeners();
        }, onListenerError('Violations'))
      );

      // 9. Matrikulasi Students
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'matrikulasi_students'), (snap) => {
          const list: MatrikulasiStudent[] = [];
          snap.forEach(d => {
            const item = d.data() as MatrikulasiStudent;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(STORAGE_KEYS.MATRIKULASI_STUDENTS, list, 'matrikulasi_students');
          this.notifyListeners();
        }, onListenerError('Matrikulasi students'))
      );

      // 10. Matrikulasi Records
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'matrikulasi_records'), (snap) => {
          const list: MatrikulasiRecord[] = [];
          snap.forEach(d => {
            const item = d.data() as MatrikulasiRecord;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.MATRIKULASI_RECORDS, 
            list, 
            'matrikulasi_records',
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          this.notifyListeners();
        }, onListenerError('Matrikulasi records'))
      );

      // 10b. Attendance Records
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'attendance_records'), (snap) => {
          const list: AttendanceRecord[] = [];
          snap.forEach(d => {
            const item = d.data() as AttendanceRecord;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.ATTENDANCE,
            list,
            'attendance_records',
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          this.notifyListeners();
        }, onListenerError('Attendance records'))
      );

      // 10c. Exam Submissions (Ujian Kenaikan Jilid, Munaqosyah, Juziyyah)
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'exam_submissions'), (snap) => {
          const list: ExamSubmission[] = [];
          snap.forEach(d => {
            const item = d.data() as ExamSubmission;
            if (item) list.push({ ...item, id: item.id || d.id });
          });
          mergeCloudSnapshotWithLocal(
            STORAGE_KEYS.EXAM_SUBMISSIONS,
            list,
            'exam_submissions',
            (a, b) => new Date(b.submissionDate || b.createdAt).getTime() - new Date(a.submissionDate || a.createdAt).getTime()
          );
          this.notifyListeners();
        }, onListenerError('Exam submissions'))
      );

      // 11. Users
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'users'), (snap) => {
          const list: User[] = [];
          snap.forEach(d => list.push(d.data() as User));
          if (list.length > 0 || !localStorage.getItem(STORAGE_KEYS.USERS)) {
            setItem(STORAGE_KEYS.USERS, list);
            this.notifyListeners();
          }
        }, onListenerError('Users'))
      );

      // 12. App Settings
      activeSnapshotUnsubscribers.push(
        onSnapshot(doc(db, 'app_settings', 'config'), (snap) => {
          if (snap.exists()) {
            setItem(STORAGE_KEYS.SETTINGS, snap.data() as AppSettings);
            this.notifyListeners();
          }
        }, onListenerError('Settings'))
      );

      // 13. Kaldik Per Tahun Ajaran
      activeSnapshotUnsubscribers.push(
        onSnapshot(doc(db, 'app_settings', 'kaldik_by_year_config'), (snap) => {
          if (snap.exists()) {
            const data = snap.data() as { entries?: Record<string, KaldikData>; customYears?: string[] };
            if (data?.entries && typeof data.entries === 'object') {
              const localMap = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
              const mergedMap: Record<string, KaldikData> = { ...localMap };
              Object.entries(data.entries).forEach(([k, v]) => {
                if (!v) return;
                const localEntry = localMap[k];
                const cloudVer = v.schemaVersion ?? 1;
                const localVer = localEntry?.schemaVersion ?? 1;
                if (!localEntry || cloudVer > localVer || (v.updatedAt && (!localEntry.updatedAt || v.updatedAt > localEntry.updatedAt))) {
                  mergedMap[k] = v;
                }
              });
              setItem(STORAGE_KEYS.KALDIK_BY_YEAR, mergedMap);
            }
            if (Array.isArray(data?.customYears)) {
              const localYears = getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []);
              const mergedYears = Array.from(new Set([...localYears, ...data.customYears].map(y => normalizeAcademicYear(y))));
              setItem(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, mergedYears);
            }
            this.notifyListeners();
          }
        }, onListenerError('Kaldik'))
      );

      // 14. Program Semester (Prosem) Per Halaqah — authoritative snapshot sync (reflects deletions across devices)
      activeSnapshotUnsubscribers.push(
        onSnapshot(collection(db, 'prosem_sheets'), (snap) => {
          const prosemDeletedSet = getProsemDeletedIdsSet();
          const globalDeletedSet = getDeletedIdsSet();
          const pendingIds = getProsemPendingIdsSet();
          const cloudMap = new Map<string, ProsemSheet>();

          snap.forEach(d => {
            const item = d.data() as ProsemSheet;
            if (!item) return;
            const docId = String(d.id);
            const logicalId = String(item.id || d.id);
            if (prosemDeletedSet.has(docId) || prosemDeletedSet.has(logicalId) || globalDeletedSet.has(docId) || globalDeletedSet.has(logicalId)) {
              return;
            }
            const ts = item._updatedAt || (item.updatedAt ? Date.parse(item.updatedAt) || 0 : 0);
            const existing = cloudMap.get(logicalId);
            if (!existing || ts >= (existing._updatedAt || 0)) {
              cloudMap.set(logicalId, { ...item, id: logicalId, _updatedAt: ts });
            }
          });

          // Skip overwriting local data with an empty fromCache snapshot before server responds
          if (snap.metadata.fromCache && cloudMap.size === 0) {
            return;
          }

          // Preserve only local sheets that are explicitly pending upload (offline saves)
          const localList = getItem<ProsemSheet[]>(STORAGE_KEYS.PROSEM, []);
          localList.forEach(localItem => {
            if (!localItem || !localItem.id) return;
            const idStr = String(localItem.id);
            if (prosemDeletedSet.has(idStr) || globalDeletedSet.has(idStr)) return;
            if (pendingIds.has(idStr)) {
              const cloudItem = cloudMap.get(idStr);
              const localTs = localItem._updatedAt || (localItem.updatedAt ? Date.parse(localItem.updatedAt) || 0 : 0);
              const cloudTs = cloudItem ? (cloudItem._updatedAt || (cloudItem.updatedAt ? Date.parse(cloudItem.updatedAt) || 0 : 0)) : -1;
              if (!cloudItem || localTs > cloudTs) {
                cloudMap.set(idStr, localItem);
              }
            }
          });

          const nextList = Array.from(cloudMap.values());
          setItem(STORAGE_KEYS.PROSEM, nextList);
          this.notifyListeners();
        }, onListenerError('Prosem sheets'))
      );

      // 15. Prosem Metadata & Deletion Tombstones
      activeSnapshotUnsubscribers.push(
        onSnapshot(doc(db, 'app_settings', 'prosem_config'), (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as { deletedIds?: string[] };
          if (Array.isArray(data?.deletedIds) && data.deletedIds.length > 0) {
            const localDel = getProsemDeletedIdsSet();
            const pendingIds = getProsemPendingIdsSet();
            let changed = false;
            data.deletedIds.forEach(rawId => {
              const id = String(rawId);
              if (pendingIds.has(id)) return;
              if (!localDel.has(id)) {
                localDel.add(id);
                markDeletedId(id);
                changed = true;
              }
            });
            if (changed) {
              saveIdSetToStorage(STORAGE_KEYS.PROSEM_DELETED_IDS, localDel);
              const localProsem = getItem<ProsemSheet[]>(STORAGE_KEYS.PROSEM, []);
              const filtered = localProsem.filter(s => s && s.id && !localDel.has(String(s.id)));
              if (filtered.length !== localProsem.length) {
                setItem(STORAGE_KEYS.PROSEM, filtered);
                this.notifyListeners();
              }
            }
          }
        }, onListenerError('Prosem config'))
      );
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        markQuotaExceeded(true);
      }
      console.warn('[Cloud Sync] Realtime listener error:', err);
    }
  },

  // Quota Management for Firebase Spark Tier
  isQuotaExceeded(): boolean {
    return checkQuotaExceeded();
  },

  setQuotaExceeded(exceeded: boolean): void {
    markQuotaExceeded(exceeded);
  },

  clearQuotaStatus(): void {
    markQuotaExceeded(false);
    enableFirestoreNetwork();
  },

  getQuotaInfo(): { exceeded: boolean; message: string; upgradeUrl: string } {
    const exceeded = this.isQuotaExceeded();
    return {
      exceeded,
      message: exceeded
        ? 'Batas kuota harian Firebase Firestore (Spark Free Tier) tercapai. Data tersimpan aman secara offline/lokal.'
        : 'Kuota Firebase Firestore dalam batas normal.',
      upgradeUrl: 'https://console.firebase.google.com'
    };
  },

  // Initialize Realtime Cloud Sync & Download / Seed to Firebase
  async initCloudSync(force: boolean = false): Promise<{ success: boolean; message: string; isQuotaExceeded?: boolean }> {
    try {
      if (force) {
        this.clearQuotaStatus();
      } else if (this.isQuotaExceeded()) {
        await disableFirestoreNetwork();
        return {
          success: false,
          isQuotaExceeded: true,
          message: 'Batas kuota harian Firebase Firestore telah tercapai. Aplikasi beroperasi normal dalam Mode Penyimpanan Lokal (Offline).'
        };
      }

      console.log('[Cloud Sync] Initializing Firestore Sync across devices...', { force });
      await testFirestoreConnection();

      const isAlreadySeeded = localStorage.getItem(STORAGE_KEYS.CLOUD_SYNCED) === 'true';
      const deletedSet = getDeletedIdsSet();

      // Helper for intelligent 2-way sync without burning write quota on every reload
      const mergeTwoWay = async <T extends { id: string }>(col: string, local: T[], cloud: T[]): Promise<T[]> => {
        const cleanLocal = local.filter(item => item && item.id && !deletedSet.has(String(item.id)));
        const cleanCloud: T[] = [];
        cloud.forEach(c => {
          if (!c || !c.id) return;
          if (!deletedSet.has(String(c.id))) {
            cleanCloud.push(c);
          }
        });

        if (cleanCloud.length === 0) {
          if (cleanLocal.length > 0 && (!isAlreadySeeded || force) && !checkQuotaExceeded()) {
            await syncCollectionToCloud(col, cleanLocal);
          }
          return cleanLocal;
        }
        const map = new Map<string, T>();
        cleanCloud.forEach(c => map.set(c.id, c));
        const missingInCloud: T[] = [];
        cleanLocal.forEach(l => {
          const existingCloud = map.get(l.id);
          if (!existingCloud) {
            map.set(l.id, l);
            missingInCloud.push(l);
          } else {
            const localUpdated = (l as any)._updatedAt || 0;
            const cloudUpdated = (existingCloud as any)._updatedAt || 0;
            if (localUpdated > cloudUpdated) {
              map.set(l.id, l);
              missingInCloud.push(l);
            }
          }
        });
        if (force && missingInCloud.length > 0 && !checkQuotaExceeded()) {
          await syncCollectionToCloud(col, missingInCloud);
        }
        return Array.from(map.values());
      };

      // 1. Fetch & Merge Students
      const stdSnap = await getDocs(collection(db, 'students'));
      const cloudStudents: Student[] = [];
      stdSnap.forEach(d => {
        const item = d.data() as Student;
        if (item) cloudStudents.push({ ...item, id: item.id || d.id });
      });
      const mergedStudents = await mergeTwoWay('students', this.getStudents(), cloudStudents);
      setItem(STORAGE_KEYS.STUDENTS, mergedStudents);

      // 2. Fetch & Merge Teachers
      const tchSnap = await getDocs(collection(db, 'teachers'));
      const cloudTeachers: Teacher[] = [];
      tchSnap.forEach(d => {
        const item = d.data() as Teacher;
        if (item) cloudTeachers.push({ ...item, id: item.id || d.id });
      });
      const mergedTeachers = await mergeTwoWay('teachers', this.getTeachers(), cloudTeachers);
      setItem(STORAGE_KEYS.TEACHERS, mergedTeachers);

      // 3. Fetch & Merge Classes
      const clsSnap = await getDocs(collection(db, 'classes'));
      const cloudClasses: ClassItem[] = [];
      clsSnap.forEach(d => {
        const item = d.data() as ClassItem;
        if (item) cloudClasses.push({ ...item, id: item.id || d.id });
      });
      const mergedClasses = await mergeTwoWay('classes', this.getClasses(), cloudClasses);
      setItem(STORAGE_KEYS.CLASSES, mergedClasses);

      // 3b. Fetch & Merge Halaqah Groups
      const hlqSnap = await getDocs(collection(db, 'halaqah_groups'));
      const cloudHalaqah: HalaqahGroup[] = [];
      hlqSnap.forEach(d => {
        const item = d.data() as HalaqahGroup;
        if (item) {
          cloudHalaqah.push({ ...item, id: item.id || d.id });
        }
      });
      const mergedHalaqah = await mergeTwoWay('halaqah_groups', this.getHalaqahGroups(), cloudHalaqah);
      setItem(STORAGE_KEYS.HALAQAH_GROUPS, mergedHalaqah);

      // 4. Fetch & Merge Memorization Records
      const memSnap = await getDocs(collection(db, 'memorization_records'));
      const cloudMem: MemorizationRecord[] = [];
      memSnap.forEach(d => {
        const item = d.data() as MemorizationRecord;
        if (item) cloudMem.push({ ...item, id: item.id || d.id });
      });
      const mergedMem = await mergeTwoWay('memorization_records', this.getMemorizationRecords(), cloudMem);
      mergedMem.sort(compareRecordsDesc);
      setItem(STORAGE_KEYS.MEMORIZATION, mergedMem);

      // 5. Fetch & Merge Ummi Records
      const ummiSnap = await getDocs(collection(db, 'ummi_records'));
      const cloudUmmi: UmmiRecord[] = [];
      ummiSnap.forEach(d => {
        const item = d.data() as UmmiRecord;
        if (item) cloudUmmi.push({ ...item, id: item.id || d.id });
      });
      const mergedUmmi = await mergeTwoWay('ummi_records', this.getUmmiRecords(), cloudUmmi);
      mergedUmmi.sort(compareRecordsDesc);
      setItem(STORAGE_KEYS.UMMI, mergedUmmi);

      // Sinkronisasi otomatis data santri dengan setoran evaluasi Ummi & Hafalan terkini (secara lokal)
      try {
        let studentsChanged = false;
        let ummiChanged = false;

        const latestUmmiMap = new Map<string, UmmiRecord>();
        mergedUmmi.forEach(u => {
          if (!latestUmmiMap.has(u.studentId)) {
            latestUmmiMap.set(u.studentId, u);
          }
        });

        const latestMemMap = new Map<string, MemorizationRecord>();
        mergedMem.forEach(m => {
          if (!latestMemMap.has(m.studentId)) {
            latestMemMap.set(m.studentId, m);
          }
        });

        const synchronizedStudents = mergedStudents.map(s => {
          let updated = false;
          let newJilid = s.currentUmmiJilid;
          let newPage = s.currentUmmiPage;
          let newSurahAyah = s.currentUmmiSurahAyah;
          let newRaportCapaian = s.raportUmmiCapaian;
          let newLastHafalan = s.lastHafalan;
          let newLastHafalanDate = s.lastHafalanDate;
          const newAvgScore = s.avgScore;

          const isGrade89 = isGrade8or9Student(s, mergedClasses);
          if (isGrade89) {
            if (s.currentUmmiJilid !== '-' || (s.currentUmmiPage && s.currentUmmiPage > 0)) {
              newJilid = '-';
              newPage = 0;
              updated = true;
            }
          } else {
            if (s.currentUmmiJilid === 'Munaqasyah') {
              newJilid = 'Munaqosyah';
              updated = true;
            } else if (s.currentUmmiJilid === 'Tahfidz') {
              newJilid = 'Tahfizh';
              updated = true;
            }

            const latestUmmi = latestUmmiMap.get(s.id) || mergedUmmi.find(u => 
              u.studentId === s.id ||
              (s.nis && u.studentId === s.nis) || 
              (s.name && (u as any).studentName && (u as any).studentName.toLowerCase().trim() === s.name.toLowerCase().trim())
            );
            if (latestUmmi) {
              const studentUpdatedAt = (s as any)._updatedAt || 0;
              const ummiUpdatedAt = (latestUmmi as any)._updatedAt || 0;
              const shouldSyncFromUmmi = (!newJilid || newJilid === '-') || (ummiUpdatedAt > studentUpdatedAt) || (studentUpdatedAt === 0 && latestUmmi.jilid && latestUmmi.jilid !== '-');
              if (shouldSyncFromUmmi) {
                if (newJilid !== latestUmmi.jilid) {
                  newJilid = latestUmmi.jilid;
                  updated = true;
                }
                if (newPage !== latestUmmi.page) {
                  newPage = latestUmmi.page;
                  updated = true;
                }
                if (isUmmiAlQuranLevel(latestUmmi.jilid)) {
                  const recTilawah = getUmmiRecordCapaianShort(latestUmmi);
                  if (recTilawah && recTilawah !== 'Tilawah Al-Qur\'an' && newSurahAyah !== recTilawah) {
                    newSurahAyah = recTilawah;
                    updated = true;
                  }
                  const expectedCapaian = formatUmmiRaportCapaian(latestUmmi.jilid, latestUmmi.page, newSurahAyah || recTilawah);
                  if (newRaportCapaian !== expectedCapaian) {
                    newRaportCapaian = expectedCapaian;
                    updated = true;
                  }
                } else {
                  const expectedCapaian = `${latestUmmi.jilid} halaman ${latestUmmi.page || 1}`;
                  if (newRaportCapaian !== expectedCapaian) {
                    newRaportCapaian = expectedCapaian;
                    updated = true;
                  }
                }
              } else if (studentUpdatedAt > ummiUpdatedAt && newJilid && newJilid !== '-') {
                const targetTilawah = isUmmiAlQuranLevel(newJilid) ? (newSurahAyah || getStudentUmmiSurahAyah(s, latestUmmi)) : undefined;
                if (
                  latestUmmi.jilid !== newJilid ||
                  latestUmmi.page !== (newPage || 1) ||
                  (targetTilawah && latestUmmi.tilawahRange !== targetTilawah) ||
                  latestUmmi.studentId !== s.id
                ) {
                  const uIdx = mergedUmmi.findIndex(u => u.id === latestUmmi.id);
                  if (uIdx >= 0) {
                    mergedUmmi[uIdx] = {
                      ...mergedUmmi[uIdx],
                      studentId: s.id,
                      jilid: newJilid,
                      page: newPage || 1,
                      ...(targetTilawah ? { tilawahRange: targetTilawah } : {}),
                      _updatedAt: studentUpdatedAt
                    } as any;
                    ummiChanged = true;
                  }
                }
              }
            }
          }

          const latestMem = latestMemMap.get(s.id);
          if (latestMem) {
            const hafalanStr = `${latestMem.surahName || (latestMem as any).surah || ''}: ${latestMem.startAyah}-${latestMem.endAyah}`;
            if (s.lastHafalan !== hafalanStr) {
              newLastHafalan = hafalanStr;
              updated = true;
            }
            if (s.lastHafalanDate !== latestMem.date) {
              newLastHafalanDate = latestMem.date;
              updated = true;
            }
          }

          let newRaportTarget = s.raportTargetHafalan;
          let newTargetSuratAyat = s.targetSuratAyat;
          if (isClass7Bto7E(s, mergedClasses)) {
            const curTarget = (s.raportTargetHafalan || s.targetSuratAyat || '').trim();
            if (!curTarget || isLegacyDefaultRaportTarget(curTarget)) {
              newRaportTarget = 'Al-Kautsar : 3';
              newTargetSuratAyat = 'Al-Kautsar : 3';
              updated = true;
            }
          }

          if (updated) {
            studentsChanged = true;
            return {
              ...s,
              currentUmmiJilid: newJilid,
              currentUmmiPage: newPage,
              ...(newSurahAyah !== undefined ? { currentUmmiSurahAyah: newSurahAyah } : {}),
              raportUmmiCapaian: newRaportCapaian,
              raportTargetHafalan: newRaportTarget,
              targetSuratAyat: newTargetSuratAyat,
              lastHafalan: newLastHafalan,
              lastHafalanDate: newLastHafalanDate,
              avgScore: newAvgScore
            };
          }
          return s;
        });

        if (ummiChanged) {
          setItem(STORAGE_KEYS.UMMI, mergedUmmi);
        }

        if (studentsChanged) {
          setItem(STORAGE_KEYS.STUDENTS, synchronizedStudents);
        }
      } catch (err) {
        console.warn('[Cloud Sync] Student progress auto-sync warning:', err);
      }

      // 6. Fetch & Merge Targets
      const tgtSnap = await getDocs(collection(db, 'targets'));
      const cloudTargets: TargetProgress[] = [];
      tgtSnap.forEach(d => cloudTargets.push(d.data() as TargetProgress));
      const mergedTargets = await mergeTwoWay('targets', this.getTargets(), cloudTargets);
      setItem(STORAGE_KEYS.TARGETS, mergedTargets);

      // 7. Fetch & Merge Materials
      const matSnap = await getDocs(collection(db, 'materials'));
      const cloudMat: LearningMaterial[] = [];
      matSnap.forEach(d => cloudMat.push(d.data() as LearningMaterial));
      const mergedMat = await mergeTwoWay('materials', this.getMaterials(), cloudMat);
      const officialMergedMat = mergeWithOfficialCurriculumMaterials(mergedMat);
      setItem(STORAGE_KEYS.MATERIALS, officialMergedMat);

      // 8. Fetch & Merge Violations
      const vioSnap = await getDocs(collection(db, 'violations'));
      const cloudVio: TahfizhViolation[] = [];
      vioSnap.forEach(d => {
        const item = d.data() as TahfizhViolation;
        if (item) cloudVio.push({ ...item, id: item.id || d.id });
      });
      const mergedVio = await mergeTwoWay('violations', this.getViolations(), cloudVio);
      mergedVio.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setItem(STORAGE_KEYS.VIOLATIONS, mergedVio);

      // 9. Fetch & Merge Matrikulasi
      const matStdSnap = await getDocs(collection(db, 'matrikulasi_students'));
      const cloudMatStd: MatrikulasiStudent[] = [];
      matStdSnap.forEach(d => {
        const item = d.data() as MatrikulasiStudent;
        if (item) cloudMatStd.push({ ...item, id: item.id || d.id });
      });
      const mergedMatStd = await mergeTwoWay('matrikulasi_students', this.getMatrikulasiStudents(), cloudMatStd);
      setItem(STORAGE_KEYS.MATRIKULASI_STUDENTS, mergedMatStd);

      const matRecSnap = await getDocs(collection(db, 'matrikulasi_records'));
      const cloudMatRec: MatrikulasiRecord[] = [];
      matRecSnap.forEach(d => {
        const item = d.data() as MatrikulasiRecord;
        if (item) cloudMatRec.push({ ...item, id: item.id || d.id });
      });
      const mergedMatRec = await mergeTwoWay('matrikulasi_records', this.getMatrikulasiRecords(), cloudMatRec);
      mergedMatRec.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setItem(STORAGE_KEYS.MATRIKULASI_RECORDS, mergedMatRec);

      // 9b. Fetch & Merge Attendance Records
      const attSnap = await getDocs(collection(db, 'attendance_records'));
      const cloudAtt: AttendanceRecord[] = [];
      attSnap.forEach(d => cloudAtt.push(d.data() as AttendanceRecord));
      const mergedAtt = await mergeTwoWay('attendance_records', this.getAttendanceRecords(), cloudAtt);
      mergedAtt.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setItem(STORAGE_KEYS.ATTENDANCE, mergedAtt);

      // 10. Fetch & Merge Settings
      const setDocSnap = await getDoc(doc(db, 'app_settings', 'config'));
      if (setDocSnap.exists()) {
        setItem(STORAGE_KEYS.SETTINGS, setDocSnap.data() as AppSettings);
      } else if (!isAlreadySeeded || force) {
        const localSet = this.getSettings();
        await syncDocToCloud('app_settings', 'config', localSet);
      }

      // 10b. Fetch & Merge Kaldik by Academic Year
      try {
        const kaldikYearSnap = await getDoc(doc(db, 'app_settings', 'kaldik_by_year_config'));
        if (kaldikYearSnap.exists()) {
          const data = kaldikYearSnap.data() as { entries?: Record<string, KaldikData>; customYears?: string[] };
          if (data?.entries && typeof data.entries === 'object') {
            const localMap = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
            const mergedMap: Record<string, KaldikData> = { ...localMap };
            Object.entries(data.entries).forEach(([k, v]) => {
              if (!v) return;
              const localEntry = localMap[k];
              if (!localEntry || (v.schemaVersion ?? 1) > (localEntry.schemaVersion ?? 1) || (v.updatedAt && (!localEntry.updatedAt || v.updatedAt > localEntry.updatedAt))) {
                mergedMap[k] = v;
              }
            });
            setItem(STORAGE_KEYS.KALDIK_BY_YEAR, mergedMap);
          }
          if (Array.isArray(data?.customYears)) {
            const localYears = getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []);
            setItem(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, Array.from(new Set([...localYears, ...data.customYears].map(y => normalizeAcademicYear(y)))));
          }
        }
      } catch (kErr) {
        console.warn('[Cloud Sync] Kaldik sync note:', kErr);
      }

      // 10c. Fetch & Merge Program Semester (Prosem) from prosem_sheets collection (one-time migration from legacy app_settings/prosem_config)
      try {
        const prosemConfigSnap = await getDoc(doc(db, 'app_settings', 'prosem_config'));
        const prosemConfigData = prosemConfigSnap.exists()
          ? (prosemConfigSnap.data() as {
              migratedToCollection?: boolean;
              initialized?: boolean;
              deletedIds?: string[];
              sheets?: ProsemSheet[];
              updatedAt?: string;
            })
          : null;

        const pendingIds = getProsemPendingIdsSet();
        const prosemDeletedSet = getProsemDeletedIdsSet();
        let metaNeedsUpdate = false;

        // Merge server deletion tombstones (skip IDs actively being re-created/saved offline)
        if (Array.isArray(prosemConfigData?.deletedIds)) {
          prosemConfigData.deletedIds.forEach(rawId => {
            const id = String(rawId);
            if (!pendingIds.has(id)) {
              prosemDeletedSet.add(id);
              deletedSet.add(id);
              markDeletedId(id);
            }
          });
          saveIdSetToStorage(STORAGE_KEYS.PROSEM_DELETED_IDS, prosemDeletedSet);
        }

        const prosemColSnap = await getDocs(collection(db, 'prosem_sheets'));
        const cloudProsemMap = new Map<string, ProsemSheet>();
        const staleCloudDocIdsToDelete: string[] = [];

        prosemColSnap.forEach(d => {
          const item = d.data() as ProsemSheet;
          if (!item) return;
          const docId = String(d.id);
          const logicalId = String(item.id || d.id);
          if (prosemDeletedSet.has(docId) || prosemDeletedSet.has(logicalId) || deletedSet.has(docId) || deletedSet.has(logicalId)) {
            staleCloudDocIdsToDelete.push(docId);
            return;
          }
          const ts = item._updatedAt || (item.updatedAt ? Date.parse(item.updatedAt) || 0 : 0);
          const existing = cloudProsemMap.get(logicalId);
          if (!existing || ts >= (existing._updatedAt || 0)) {
            cloudProsemMap.set(logicalId, { ...item, id: logicalId, _updatedAt: ts });
          }
        });

        // Clean up any stale Firestore docs whose ID is in server/local deletion tombstones
        if (staleCloudDocIdsToDelete.length > 0 && !checkQuotaExceeded()) {
          for (const staleId of staleCloudDocIdsToDelete) {
            await deleteDocFromCloud('prosem_sheets', staleId);
          }
        }

        // One-time migration from legacy app_settings/prosem_config (only if NOT migrated yet)
        const alreadyMigrated = Boolean(prosemConfigData?.migratedToCollection || prosemConfigData?.initialized);
        const hasLegacySheets = !alreadyMigrated && Array.isArray(prosemConfigData?.sheets) && prosemConfigData.sheets.length > 0;
        const sheetsToPushMap = new Map<string, ProsemSheet>();

        if (hasLegacySheets && prosemConfigData?.sheets) {
          const docTs = prosemConfigData.updatedAt ? Date.parse(prosemConfigData.updatedAt) || 0 : 0;
          prosemConfigData.sheets.forEach(ls => {
            if (!ls || !ls.id) return;
            const id = String(ls.id);
            if (prosemDeletedSet.has(id) || deletedSet.has(id)) return;
            const ts = ls._updatedAt || (ls.updatedAt ? Date.parse(ls.updatedAt) || docTs : docTs);
            const existing = cloudProsemMap.get(id);
            if (!existing || ts > (existing._updatedAt || 0)) {
              const migratedSheet = { ...ls, id, _updatedAt: ts };
              cloudProsemMap.set(id, migratedSheet);
              sheetsToPushMap.set(id, migratedSheet);
            }
          });
          metaNeedsUpdate = true;
        }

        const hasLocalSaved = localStorage.getItem(STORAGE_KEYS.PROSEM) !== null;
        const localProsem = this.getProsemSheets().filter(
          s => s && s.id && !prosemDeletedSet.has(String(s.id)) && !deletedSet.has(String(s.id))
        );

        // If collection is completely empty and never initialized/migrated before, seed initial sheets once
        if (cloudProsemMap.size === 0 && !alreadyMigrated && !hasLegacySheets) {
          if (localProsem.length > 0) {
            localProsem.forEach(ls => {
              cloudProsemMap.set(String(ls.id), ls);
              sheetsToPushMap.set(String(ls.id), ls);
            });
          }
          metaNeedsUpdate = true;
        } else if (hasLocalSaved) {
          // Only push local-only/newer sheets that were created/edited offline (in pendingIds)
          localProsem.forEach(ls => {
            const id = String(ls.id);
            if (!pendingIds.has(id)) return;
            const lsTs = ls._updatedAt || (ls.updatedAt ? Date.parse(ls.updatedAt) || 0 : 0);
            const existingCloud = cloudProsemMap.get(id);
            const cloudTs = existingCloud
              ? (existingCloud._updatedAt || (existingCloud.updatedAt ? Date.parse(existingCloud.updatedAt) || 0 : 0))
              : -1;
            if (!existingCloud || lsTs > cloudTs) {
              cloudProsemMap.set(id, { ...ls, _updatedAt: lsTs });
              sheetsToPushMap.set(id, { ...ls, _updatedAt: lsTs });
            }
          });
        }

        // One-time safe seed for Semester II Jilid 2-3 Prosem sheet (only if not deleted and never seeded before)
        const sem2J23Id = 'prosem-sem2-jilid2-3-2026';
        const alreadySeededSem2J23 = localStorage.getItem(STORAGE_KEYS.PROSEM_SEED_SEM2_J23) === 'true';
        if (!alreadySeededSem2J23) {
          if (
            !cloudProsemMap.has(sem2J23Id) &&
            !prosemDeletedSet.has(sem2J23Id) &&
            !deletedSet.has(sem2J23Id)
          ) {
            const template = INITIAL_PROSEM_SHEETS.find(s => s.id === sem2J23Id);
            if (template) {
              const nowIsoSeed = new Date().toISOString();
              const nowMsSeed = Date.now();
              const seededSheet: ProsemSheet = {
                ...(JSON.parse(JSON.stringify(template)) as ProsemSheet),
                updatedAt: nowIsoSeed,
                _updatedAt: nowMsSeed
              };
              cloudProsemMap.set(sem2J23Id, seededSheet);
              sheetsToPushMap.set(sem2J23Id, seededSheet);
              addProsemPendingIds([sem2J23Id]);
            }
          }
          localStorage.setItem(STORAGE_KEYS.PROSEM_SEED_SEM2_J23, 'true');
        }

        const mergedProsem = Array.from(cloudProsemMap.values());
        setItem(STORAGE_KEYS.PROSEM, mergedProsem);

        const sheetsToPush = Array.from(sheetsToPushMap.values());
        if (sheetsToPush.length > 0 && !checkQuotaExceeded()) {
          const pushRes = await syncCollectionToCloud('prosem_sheets', sheetsToPush, false);
          if (pushRes.ok) {
            removeProsemPendingIds(sheetsToPush.map(s => String(s.id)));
          }
        } else if (pendingIds.size > 0) {
          // Pending local sheets were already matched by equal/newer cloud versions
          const syncedIds = Array.from(pendingIds).filter(id => cloudProsemMap.has(id));
          if (syncedIds.length > 0) removeProsemPendingIds(syncedIds);
        }

        // Purge any legacy sheets array from app_settings/prosem_config so deleted sheets can never resurrect
        if ((metaNeedsUpdate || Boolean(prosemConfigData?.sheets)) && !checkQuotaExceeded()) {
          await syncProsemConfigMeta(Array.from(prosemDeletedSet));
        }
      } catch (pErr) {
        console.warn('[Cloud Sync] Prosem sync note:', pErr);
      }

      // 11. Fetch & Merge Users
      const usrSnap = await getDocs(collection(db, 'users'));
      const cloudUsers: User[] = [];
      usrSnap.forEach(d => cloudUsers.push(d.data() as User));
      const mergedUsers = await mergeTwoWay('users', this.getUsers(), cloudUsers);
      setItem(STORAGE_KEYS.USERS, mergedUsers);

      localStorage.setItem(STORAGE_KEYS.CLOUD_SYNCED, 'true');
      this.setQuotaExceeded(false);

      // Attach Real-time snapshot listeners after initial sync succeeds
      this.startRealtimeSync();

      this.notifyListeners();
      return { success: true, message: 'Database Firebase Firestore aktif & tersinkronisasi realtime!', isQuotaExceeded: false };
    } catch (e: any) {
      const isQuota = isFirestoreQuotaError(e);

      if (isQuota) {
        this.setQuotaExceeded(true);
        this.notifyListeners();
        return {
          success: false,
          isQuotaExceeded: true,
          message: 'Batas kuota harian Firebase Firestore telah tercapai. Aplikasi beroperasi normal dalam Mode Penyimpanan Lokal (Offline).'
        };
      }
      console.warn('[Cloud Sync] Cloud storage init warning:', e);
      return { success: false, message: e?.message || 'Gagal menyambung ke database Firestore.', isQuotaExceeded: false };
    }
  },

  // Push all local data to Cloud database explicitly
  async uploadAllToCloud(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('[Cloud Sync] Uploading all records to Firebase...');
      await syncCollectionToCloud('students', this.getStudents());
      await syncCollectionToCloud('teachers', this.getTeachers());
      await syncCollectionToCloud('classes', this.getClasses());
      await syncCollectionToCloud('halaqah_groups', this.getHalaqahGroups());
      await syncCollectionToCloud('memorization_records', this.getMemorizationRecords());
      await syncCollectionToCloud('ummi_records', this.getUmmiRecords());
      await syncCollectionToCloud('violations', this.getViolations());
      await syncCollectionToCloud('matrikulasi_students', this.getMatrikulasiStudents());
      await syncCollectionToCloud('matrikulasi_records', this.getMatrikulasiRecords());
      await syncCollectionToCloud('attendance_records', this.getAttendanceRecords());
      await syncCollectionToCloud('users', this.getUsers());
      await syncCollectionToCloud('targets', this.getTargets());
      await syncCollectionToCloud('materials', this.getMaterials());
      const prosemSheets = this.getProsemSheets();
      const prosemPushRes = await syncCollectionToCloud('prosem_sheets', prosemSheets, false);
      if (prosemPushRes.ok) {
        removeProsemPendingIds(prosemSheets.map(s => String(s.id)));
      }
      await syncProsemConfigMeta(Array.from(getProsemDeletedIdsSet()));
      await syncDocToCloud('app_settings', 'config', this.getSettings());
      await syncDocToCloud('app_settings', 'kaldik_by_year_config', {
        entries: getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {}),
        customYears: getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []),
        updatedAt: new Date().toISOString()
      });
      localStorage.setItem(STORAGE_KEYS.CLOUD_SYNCED, 'true');
      return { success: true, message: 'Seluruh data berhasil tersimpan di database Firebase Cloud!' };
    } catch (err: any) {
      console.error('[Cloud Sync] Upload failed:', err);
      return { success: false, message: err?.message || 'Gagal mengunggah data ke Cloud.' };
    }
  },

  // Reset all data to default
  resetToDefaults(): void {
    setItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    setItem(STORAGE_KEYS.USERS, INITIAL_USERS);
    setItem(STORAGE_KEYS.CLASSES, INITIAL_CLASSES);
    setItem(STORAGE_KEYS.HALAQAH_GROUPS, INITIAL_HALAQAH_GROUPS);
    setItem(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
    setItem(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
    setItem(STORAGE_KEYS.MEMORIZATION, INITIAL_MEMORIZATION_RECORDS);
    setItem(STORAGE_KEYS.UMMI, INITIAL_UMMI_RECORDS);
    setItem(STORAGE_KEYS.MATERIALS, INITIAL_MATERIALS);
    setItem(STORAGE_KEYS.TARGETS, INITIAL_TARGETS);
    setItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    setItem(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    setItem(STORAGE_KEYS.VIOLATIONS, INITIAL_VIOLATIONS);
    setItem(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE_RECORDS);

    // Sync reset to Cloud
    this.uploadAllToCloud();
  },

  resetToInitial(): void {
    this.resetToDefaults();
  },

  // Settings
  getSettings(): AppSettings {
    const settings = getItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const teachers = getItem<Teacher[]>(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
    const yusrieTeacher = teachers.find(t => (t.name || '').toLowerCase().includes('yusrie'));
    const coordLower = (settings.tahfizhCoordinator || '').toLowerCase();
    if (!settings.tahfizhCoordinator || coordLower.includes('fauzan') || coordLower.includes('sekar')) {
      settings.tahfizhCoordinator = yusrieTeacher?.name || 'Ustadz Muhammad Yusrie Alfian, S.Ag.';
      settings.tahfizhCoordinatorNik = yusrieTeacher?.nip || '04.0413';
      setItem(STORAGE_KEYS.SETTINGS, settings);
    }
    return settings;
  },
  saveSettings(settings: AppSettings): void {
    setItem(STORAGE_KEYS.SETTINGS, settings);
    syncDocToCloud('app_settings', 'config', settings);
  },

  // Current User / Auth
  getCurrentUser(): User | null {
    const user = getItem<User | null>(STORAGE_KEYS.CURRENT_USER, null);
    if (!user) return null;

    // Sync current user with latest teacher data if guru
    if (user.role === 'guru') {
      const teachers = this.getTeachers();
      const teacher = teachers.find(t => 
        (user.teacherId && t.id === user.teacherId) ||
        (user.email && t.email && t.email.toLowerCase() === user.email.toLowerCase()) ||
        (user.id === `usr-t-${t.id}`)
      );
      if (teacher && (user.name !== teacher.name || user.teacherId !== teacher.id || (teacher.photo && user.avatar !== teacher.photo))) {
        const synced: User = stripPasswordFromUser({
          ...user,
          name: teacher.name,
          teacherId: teacher.id,
          avatar: user.avatar || teacher.photo || '',
          email: user.email || teacher.email,
          phone: user.phone || teacher.phone
        });
        setItem(STORAGE_KEYS.CURRENT_USER, synced);
        return synced;
      }
    }
    const sanitizedSession = stripPasswordFromUser(user);
    if ('password' in user) {
      setItem(STORAGE_KEYS.CURRENT_USER, sanitizedSession);
    }
    return sanitizedSession;
  },
  setCurrentUser(user: User | null): void {
    if (user === null) {
      try {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } catch (e) {
        console.error(e);
      }
    } else {
      setItem(STORAGE_KEYS.CURRENT_USER, stripPasswordFromUser(user));
    }
  },
  getUsers(): User[] {
    let users = getItem<User[]>(STORAGE_KEYS.USERS, []);
    if (!users || users.length === 0) {
      users = [...INITIAL_USERS];
      setItem(STORAGE_KEYS.USERS, users);
    }

    // Self-healing synchronization with teachers to prevent name discrepancies with halaqah
    const teachers = getItem<Teacher[]>(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
    let changed = false;
    users = users.map(u => {
      // Fix old mismatched user usr-guru-3 if still named Zulkifli
      if (u.id === 'usr-guru-3' && (u.name.includes('Zulkifli') || u.username === 'zulkifli')) {
        const t3 = teachers.find(t => t.id === 't-3');
        if (t3) {
          changed = true;
          return {
            ...u,
            name: t3.name,
            email: t3.email,
            phone: t3.phone,
            teacherId: 't-3',
            title: `Pengampu Halaqah (${t3.specialization})`
          };
        }
      }

      if (u.role === 'guru' && u.teacherId) {
        const tch = teachers.find(t => t.id === u.teacherId);
        if (tch && tch.name !== u.name) {
          changed = true;
          return {
            ...u,
            name: tch.name,
            email: tch.email || u.email,
            phone: tch.phone || u.phone,
            avatar: tch.photo || u.avatar
          };
        }
      }
      return u;
    });

    if (changed) {
      setItem(STORAGE_KEYS.USERS, users);
    }
    return users;
  },
  saveUser(user: User): void {
    const list = this.getUsers();
    const idx = list.findIndex(u => u.id === user.id);
    const mergedUser: User = {
      ...user,
      password:
        user.password && user.password.trim()
          ? user.password
          : idx >= 0
          ? list[idx].password
          : user.password
    };
    if (idx >= 0) {
      list[idx] = mergedUser;
    } else {
      list.push(mergedUser);
    }
    setItem(STORAGE_KEYS.USERS, list);
    syncDocToCloud('users', mergedUser.id, mergedUser);

    // If teacher account, keep Teacher model & Halaqah groups completely in sync
    if (user.role === 'guru' && user.teacherId) {
      const teachers = this.getTeachers();
      const tIdx = teachers.findIndex(t => t.id === user.teacherId);
      if (tIdx >= 0) {
        teachers[tIdx] = {
          ...teachers[tIdx],
          name: user.name,
          email: user.email || teachers[tIdx].email,
          phone: user.phone || teachers[tIdx].phone,
          photo: user.avatar || teachers[tIdx].photo
        };
        setItem(STORAGE_KEYS.TEACHERS, teachers);
        syncDocToCloud('teachers', user.teacherId, teachers[tIdx]);
      }

      // Sync Halaqah group teacher names
      const halaqahs = getItem<HalaqahGroup[]>(STORAGE_KEYS.HALAQAH_GROUPS, INITIAL_HALAQAH_GROUPS);
      let hlqChanged = false;
      const updatedHlq = halaqahs.map(g => {
        if (g.teacherId === user.teacherId && g.teacherName !== user.name) {
          hlqChanged = true;
          return { ...g, teacherName: user.name };
        }
        return g;
      });
      if (hlqChanged) {
        setItem(STORAGE_KEYS.HALAQAH_GROUPS, updatedHlq);
        syncCollectionToCloud('halaqah_groups', updatedHlq);
      }
    }
  },
  deleteUser(id: string): void {
    const list = this.getUsers().filter(u => u.id !== id);
    setItem(STORAGE_KEYS.USERS, list);
    deleteDocFromCloud('users', id);
  },
  getUserByTeacherId(teacherId: string): User | undefined {
    return this.getUsers().find(u => u.teacherId === teacherId);
  },
  getUserByStudentId(studentId: string): User | undefined {
    return this.getUsers().find(u => u.studentId === studentId);
  },
  updateUserPassword(userId: string, newPassword: string): boolean {
    const list = this.getUsers();
    const user = list.find(u => u.id === userId);
    if (!user) return false;
    user.password = newPassword.trim();
    setItem(STORAGE_KEYS.USERS, list);
    syncDocToCloud('users', user.id, user);
    return true;
  },
  syncAllAccounts(): { totalCreated: number; totalUsers: number } {
    const users = this.getUsers();
    const teachers = this.getTeachers();
    const students = this.getStudents();
    let createdCount = 0;

    // Ensure all Teachers have accounts
    teachers.forEach(t => {
      const existing = users.find(u => u.teacherId === t.id || (u.email && u.email.toLowerCase() === t.email.toLowerCase()));
      if (!existing) {
        const username = t.email ? t.email.split('@')[0].toLowerCase() : `guru.${t.nip.slice(-4)}`;
        users.push({
          id: `usr-t-${t.id}`,
          name: t.name,
          username,
          password: 'guru21',
          email: t.email || `${username}@smpialazhar21.sch.id`,
          role: 'guru',
          avatar: t.photo || '',
          title: `Guru Pengampu Tahfizh (${t.specialization})`,
          phone: t.phone,
          teacherId: t.id
        });
        createdCount++;
      } else {
        if (!existing.teacherId) {
          existing.teacherId = t.id;
        }
        if (existing.name !== t.name) {
          existing.name = t.name;
        }
        if (t.photo && !existing.avatar) {
          existing.avatar = t.photo;
        }
      }
    });

    // Ensure all Halaqah Groups have synchronized teacherName
    const halaqahs = this.getHalaqahGroups();
    let hlqSynced = false;
    const updatedHalaqahs = halaqahs.map(h => {
      const tch = teachers.find(t => t.id === h.teacherId);
      if (tch && tch.name !== h.teacherName) {
        hlqSynced = true;
        return { ...h, teacherName: tch.name };
      }
      return h;
    });
    if (hlqSynced) {
      setItem(STORAGE_KEYS.HALAQAH_GROUPS, updatedHalaqahs);
      syncCollectionToCloud('halaqah_groups', updatedHalaqahs);
    }

    // Ensure all Students have accounts
    students.forEach(s => {
      const existing = users.find(u => u.studentId === s.id || (u.username && u.username.toLowerCase() === s.nis.toLowerCase()));
      if (!existing) {
        users.push({
          id: `usr-s-${s.id}`,
          name: `${s.name} (${s.nickname || 'Santri'})`,
          username: s.nis,
          password: 'santri21',
          email: s.parentEmail || `${s.nis}@santri.smpialazhar21.sch.id`,
          role: 'wali',
          avatar: s.photo || '',
          title: `Wali Santri / Siswa (${s.parentName || s.name})`,
          phone: s.parentPhone,
          studentId: s.id
        });
        createdCount++;
      } else if (!existing.studentId) {
        existing.studentId = s.id;
      }
    });

    setItem(STORAGE_KEYS.USERS, users);
    syncCollectionToCloud('users', users);
    return { totalCreated: createdCount, totalUsers: users.length };
  },
  authenticate(identifier: string, passwordInput: string): { success: boolean; user?: User; message?: string } {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (passwordInput || '').trim();

    if (!cleanId || !cleanPass) {
      return { success: false, message: 'Username dan kata sandi wajib diisi.' };
    }

    const users = this.getUsers();
    let user = users.find(u => 
      (u.username && u.username.toLowerCase() === cleanId) ||
      (u.email && u.email.toLowerCase() === cleanId) ||
      (u.phone && u.phone.replace(/[\s-]/g, '') === cleanId.replace(/[\s-]/g, '')) ||
      (u.id && u.id.toLowerCase() === cleanId)
    );

    // If not found in users list, check if identifier is student NIS or teacher NIP
    if (!user) {
      const students = this.getStudents();
      const studentMatch = students.find(s => s.nis.toLowerCase() === cleanId || s.nisn === cleanId);
      if (studentMatch) {
        // Auto-create user for this student
        user = {
          id: `usr-s-${studentMatch.id}`,
          name: `${studentMatch.name} (${studentMatch.nickname || 'Santri'})`,
          username: studentMatch.nis,
          password: 'santri21',
          email: studentMatch.parentEmail || `${studentMatch.nis}@santri.smpialazhar21.sch.id`,
          role: 'wali',
          avatar: studentMatch.photo || '',
          title: `Wali Santri (${studentMatch.parentName || studentMatch.name})`,
          phone: studentMatch.parentPhone,
          studentId: studentMatch.id
        };
        this.saveUser(user);
      }
    }

    if (!user) {
      return {
        success: false,
        message: 'Username atau kata sandi tidak sesuai. Silakan periksa kembali atau hubungi Admin.'
      };
    }

    // Compare strictly against this account's own password (or role default if unset)
    const expectedPass = user.password || (
      user.role === 'admin' ? 'admin21' : user.role === 'guru' ? 'guru21' : 'santri21'
    );

    if (constantTimeEqual(expectedPass, cleanPass)) {
      return { success: true, user: stripPasswordFromUser(user) };
    }

    return {
      success: false,
      message: 'Username atau kata sandi tidak sesuai. Silakan periksa kembali atau hubungi Admin.'
    };
  },

  async authenticateAsync(identifier: string, passwordInput: string): Promise<{ success: boolean; user?: User; message?: string }> {
    // 1. Try local authentication
    let res = this.authenticate(identifier, passwordInput);
    if (res.success) return res;

    // 2. Fallback: Fetch fresh users and students from Firestore in case created/modified on another device
    try {
      const usrSnap = await getDocs(collection(db, 'users'));
      if (!usrSnap.empty) {
        const cloudUsers: User[] = [];
        usrSnap.forEach(d => cloudUsers.push(d.data() as User));
        setItem(STORAGE_KEYS.USERS, cloudUsers);
      }

      const stdSnap = await getDocs(collection(db, 'students'));
      if (!stdSnap.empty) {
        const cloudStudents: Student[] = [];
        stdSnap.forEach(d => cloudStudents.push(d.data() as Student));
        setItem(STORAGE_KEYS.STUDENTS, cloudStudents);
      }

      res = this.authenticate(identifier, passwordInput);
    } catch (err) {
      console.warn('[Auth] Remote check fallback warning:', err);
    }
    return res;
  },

  /**
   * Filter accessible students for privacy.
   * If user is 'wali', strictly returns only the student(s) belonging to this parent/student.
   * Other students are completely hidden for privacy.
   */
  getAccessibleStudents(user: User | null, customStudents?: Student[]): Student[] {
    const all = customStudents || this.getStudents();
    if (!user) return [];
    if (user.role !== 'wali') return all;

    const cleanPhone = user.phone ? user.phone.replace(/\D/g, '') : '';
    const cleanUsername = user.username ? user.username.trim().toLowerCase() : '';
    const cleanEmail = user.email ? user.email.trim().toLowerCase() : '';

    const matched = all.filter(s => {
      // 1. Direct match by studentId
      if (user.studentId && s.id === user.studentId) return true;
      // 2. Match by NIS or NISN
      if (cleanUsername && (s.nis?.toLowerCase() === cleanUsername || s.nisn === cleanUsername)) return true;
      // 3. Match by Parent Phone
      if (cleanPhone && s.parentPhone && s.parentPhone.replace(/\D/g, '') === cleanPhone) return true;
      // 4. Match by Parent Email
      if (cleanEmail && s.parentEmail && s.parentEmail.trim().toLowerCase() === cleanEmail) return true;
      return false;
    });

    if (matched.length > 0) return matched;

    // Fallback if not matched by attributes
    if (user.studentId) {
      const byId = all.find(s => s.id === user.studentId);
      if (byId) return [byId];
    }
    return all.length > 0 ? [all[0]] : [];
  },

  // Classes
  getClasses(): ClassItem[] {
    const deletedSet = getDeletedIdsSet();
    const list = getItem(STORAGE_KEYS.CLASSES, INITIAL_CLASSES).filter(
      c => c && c.id && !deletedSet.has(String(c.id))
    );
    // Sort classes naturally/alphabetically: 7A, 7B, 7C, 8A, 8B, 8C, 9A, 9B, etc.
    return [...list].sort((a, b) => 
      a.name.localeCompare(b.name, 'id', { numeric: true, sensitivity: 'base' })
    );
  },
  saveClass(cls: ClassItem): void {
    const deletedSet = getDeletedIdsSet();
    if (deletedSet.has(String(cls.id))) {
      deletedSet.delete(String(cls.id));
      try {
        localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(deletedSet)));
      } catch (e) {
        console.error(e);
      }
    }
    const list = this.getClasses();
    const idx = list.findIndex(c => c.id === cls.id);
    if (idx >= 0) {
      list[idx] = cls;
    } else {
      list.push(cls);
    }
    setItem(STORAGE_KEYS.CLASSES, list);
    syncDocToCloud('classes', cls.id, cls);
    this.notifyListeners();
  },
  deleteClass(id: string): void {
    if (!id) return;
    const idStr = String(id).trim();
    markDeletedId(idStr);
    markDeletedId(id);
    const rawList = getItem<ClassItem[]>(STORAGE_KEYS.CLASSES, INITIAL_CLASSES);
    const deletedSet = getDeletedIdsSet();
    const updatedList = (rawList || []).filter(
      c => c && c.id && String(c.id).trim() !== idStr && c.id !== id && !deletedSet.has(String(c.id).trim())
    );
    setItem(STORAGE_KEYS.CLASSES, updatedList);
    deleteDocFromCloud('classes', idStr);
    this.notifyListeners();
  },

  // Halaqah Groups (1 guru bisa 2 sampai 7 kelompok halaqah, input manual)
  getHalaqahGroups(): HalaqahGroup[] {
    const list = getItem<HalaqahGroup[]>(STORAGE_KEYS.HALAQAH_GROUPS, INITIAL_HALAQAH_GROUPS);
    let healed = false;
    const sanitized = list.map((g, index) => {
      const gId = g.id ? String(g.id).trim() : '';
      if (!gId || gId === 'undefined' || gId === 'null') {
        healed = true;
        return {
          ...g,
          id: `hlq-legacy-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 6)}`
        };
      }
      return g;
    });

    if (healed) {
      setItem(STORAGE_KEYS.HALAQAH_GROUPS, sanitized);
      syncCollectionToCloud('halaqah_groups', sanitized).catch(e => console.warn(e));
    }

    return [...sanitized].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'id', { numeric: true, sensitivity: 'base' })
    );
  },
  getHalaqahGroupsByTeacher(teacherId: string): HalaqahGroup[] {
    return this.getHalaqahGroups().filter(g => g.teacherId === teacherId);
  },
  saveHalaqahGroup(group: Partial<HalaqahGroup> & { name: string; teacherId: string }): HalaqahGroup {
    const list = this.getHalaqahGroups();
    const rawId = group.id ? String(group.id).trim() : '';
    const validId = (rawId && rawId !== 'undefined' && rawId !== 'null')
      ? rawId
      : `hlq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    
    const teacher = this.getTeachers().find(t => t.id === group.teacherId);

    const resolvedGroup: HalaqahGroup = {
      id: validId,
      name: (group.name || '').trim(),
      teacherId: group.teacherId,
      teacherName: group.teacherName || teacher?.name || 'Ustadz / Ustadzah',
      description: (group.description || '').trim(),
      schedule: (group.schedule || 'Senin - Kamis, 07.00 - 08.15').trim(),
      room: (group.room || 'Masjid Utama Lt. 1').trim(),
      maxCapacity: Number(group.maxCapacity) || 12,
      studentIds: Array.isArray(group.studentIds) ? group.studentIds : [],
      createdAt: group.createdAt || new Date().toISOString()
    };

    const idx = list.findIndex(g => g.id === validId);
    if (idx >= 0) {
      list[idx] = resolvedGroup;
    } else {
      list.push(resolvedGroup);
    }
    setItem(STORAGE_KEYS.HALAQAH_GROUPS, list);
    
    // Immediate Cloud Sync & notification
    syncDocToCloud('halaqah_groups', resolvedGroup.id, resolvedGroup).catch(e =>
      console.warn('[Cloud Sync] Error syncing halaqah group:', e)
    );
    this.notifyListeners();
    return resolvedGroup;
  },
  deleteHalaqahGroup(id: string): void {
    markDeletedId(id);
    const list = this.getHalaqahGroups().filter(g => g.id !== id);
    setItem(STORAGE_KEYS.HALAQAH_GROUPS, list);
    deleteDocFromCloud('halaqah_groups', id);
    this.notifyListeners();

    // Unassign halaqah group reference from students
    const students = this.getStudents();
    let hasChanged = false;
    const updatedStudents = students.map(s => {
      if (s.halaqahGroupId === id) {
        hasChanged = true;
        return {
          ...s,
          halaqahGroupId: undefined,
          halaqahGroupName: undefined
        };
      }
      return s;
    });
    if (hasChanged) {
      setItem(STORAGE_KEYS.STUDENTS, updatedStudents);
      syncCollectionToCloud('students', updatedStudents);
    }
  },
  assignStudentsToHalaqahGroup(studentIds: string[], halaqahGroupId: string, teacherId?: string): void {
    const halaqah = this.getHalaqahGroups().find(h => h.id === halaqahGroupId);
    const resolvedTeacherId = teacherId || halaqah?.teacherId || '';
    const teacher = this.getTeachers().find(t => t.id === resolvedTeacherId);
    const students = this.getStudents();

    const updated = students.map(s => {
      if (studentIds.includes(s.id)) {
        return {
          ...s,
          teacherId: resolvedTeacherId || s.teacherId,
          halaqahGroupId,
          halaqahGroupName: halaqah?.name || s.halaqahGroupName
        };
      } else if (s.halaqahGroupId === halaqahGroupId) {
        // Was previously in this halaqah group and is now deselected
        return {
          ...s,
          halaqahGroupId: undefined,
          halaqahGroupName: undefined
        };
      }
      return s;
    });
    setItem(STORAGE_KEYS.STUDENTS, updated);
    syncCollectionToCloud('students', updated);

    // Also update halaqah group model studentIds list
    if (halaqah) {
      const updatedGroup: HalaqahGroup = {
        ...halaqah,
        teacherId: resolvedTeacherId || halaqah.teacherId,
        teacherName: teacher?.name || halaqah.teacherName,
        studentIds
      };
      this.saveHalaqahGroup(updatedGroup);
    }
  },

  // Auto-distribute students into halaqah groups (1 guru 1-12 anak)
  autoDistributeStudentsToTeachers(maxPerTeacher: number = 12): { totalDistributed: number; groups: { teacherName: string; count: number }[] } {
    const students = this.getStudents();
    const teachers = this.getTeachers();
    if (teachers.length === 0 || students.length === 0) {
      return { totalDistributed: 0, groups: [] };
    }

    // Sort students (e.g., by class, then by name) for balanced grouping
    const sorted = [...students].sort((a, b) => {
      const clsComp = (a.classId || '').localeCompare(b.classId || '');
      if (clsComp !== 0) return clsComp;
      return a.name.localeCompare(b.name);
    });

    const teacherCount = teachers.length;
    const updatedStudents = sorted.map((student, index) => {
      const assignedTeacher = teachers[index % teacherCount];
      return {
        ...student,
        teacherId: assignedTeacher.id
      };
    });

    setItem(STORAGE_KEYS.STUDENTS, updatedStudents);
    syncCollectionToCloud('students', updatedStudents);

    const groups = teachers.map(t => {
      const count = updatedStudents.filter(s => s.teacherId === t.id).length;
      return {
        teacherName: t.name,
        count
      };
    });

    return {
      totalDistributed: updatedStudents.length,
      groups
    };
  },

  // Assign list of student IDs to a specific teacher
  assignStudentsToTeacher(studentIds: string[], teacherId: string): void {
    const students = this.getStudents();
    const updated = students.map(s => {
      if (studentIds.includes(s.id)) {
        return { ...s, teacherId };
      }
      return s;
    });
    setItem(STORAGE_KEYS.STUDENTS, updated);
    syncCollectionToCloud('students', updated);
  },

  // Teachers
  getTeachers(): Teacher[] {
    return getItem(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
  },
  saveTeacher(teacher: Teacher): void {
    const list = this.getTeachers();
    const idx = list.findIndex(t => t.id === teacher.id);
    if (idx >= 0) {
      list[idx] = teacher;
    } else {
      list.push(teacher);
    }
    setItem(STORAGE_KEYS.TEACHERS, list);
    syncDocToCloud('teachers', teacher.id, teacher);

    // Sync all halaqah groups for this teacher
    const halaqahs = this.getHalaqahGroups();
    let hlqChanged = false;
    const updatedHalaqahs = halaqahs.map(g => {
      if (g.teacherId === teacher.id && g.teacherName !== teacher.name) {
        hlqChanged = true;
        return { ...g, teacherName: teacher.name };
      }
      return g;
    });
    if (hlqChanged) {
      setItem(STORAGE_KEYS.HALAQAH_GROUPS, updatedHalaqahs);
      syncCollectionToCloud('halaqah_groups', updatedHalaqahs);
    }

    // Sync user accounts for this teacher
    const users = this.getUsers();
    let userChanged = false;
    const updatedUsers = users.map(u => {
      if (u.teacherId === teacher.id || (u.email && teacher.email && u.email.toLowerCase() === teacher.email.toLowerCase())) {
        userChanged = true;
        return {
          ...u,
          name: teacher.name,
          email: teacher.email || u.email,
          phone: teacher.phone || u.phone,
          avatar: teacher.photo || u.avatar,
          teacherId: teacher.id
        };
      }
      return u;
    });
    if (userChanged) {
      setItem(STORAGE_KEYS.USERS, updatedUsers);
      syncCollectionToCloud('users', updatedUsers);
    }

    // Sync currentUser if logged in as this teacher
    const curr = getItem<User | null>(STORAGE_KEYS.CURRENT_USER, null);
    if (curr && (curr.teacherId === teacher.id || (curr.email && teacher.email && curr.email.toLowerCase() === teacher.email.toLowerCase()))) {
      this.setCurrentUser({
        ...curr,
        name: teacher.name,
        email: teacher.email || curr.email,
        phone: teacher.phone || curr.phone,
        avatar: teacher.photo || curr.avatar,
        teacherId: teacher.id
      });
    }
  },
  deleteTeacher(id: string): void {
    markDeletedId(id);
    const list = this.getTeachers().filter(t => t.id !== id);
    setItem(STORAGE_KEYS.TEACHERS, list);
    deleteDocFromCloud('teachers', id);
    this.notifyListeners();
  },

  // Students
  getStudents(): Student[] {
    const list = getItem(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
    const classes = getItem(STORAGE_KEYS.CLASSES, INITIAL_CLASSES);
    const MIGRATION_KEY_7B_7E = 'tahfizh_smpia21_migrated_7b_7e_alkautsar3_v1';
    let needsInitial7Bto7EMigration = false;
    try {
      needsInitial7Bto7EMigration = localStorage.getItem(MIGRATION_KEY_7B_7E) !== 'true';
    } catch {
      needsInitial7Bto7EMigration = false;
    }

    let modified = false;
    const sanitized = list.map(s => {
      let updatedJilid = s.currentUmmiJilid;
      let updatedPage = s.currentUmmiPage;
      let updatedPhoto = s.photo;
      let updatedRaportTarget = s.raportTargetHafalan;
      let updatedTargetSuratAyat = s.targetSuratAyat;

      if (updatedPhoto && updatedPhoto.includes('unsplash')) {
        updatedPhoto = '';
        modified = true;
      }

      // Target Hafalan Term 1 Kelas 7B-7E = "Al-Kautsar : 3"
      if (isClass7Bto7E(s, classes)) {
        const currentTarget = (s.raportTargetHafalan || s.targetSuratAyat || '').trim();
        if (needsInitial7Bto7EMigration || !currentTarget || isLegacyDefaultRaportTarget(currentTarget)) {
          if (updatedRaportTarget !== 'Al-Kautsar : 3' || updatedTargetSuratAyat !== 'Al-Kautsar : 3') {
            updatedRaportTarget = 'Al-Kautsar : 3';
            updatedTargetSuratAyat = 'Al-Kautsar : 3';
            modified = true;
          }
        }
      }

      // Kebijakan Tahun Ajaran Ini:
      // Seluruh Kelas 8 dan 9 TIDAK mengikuti pembelajaran UMMI dan TIDAK masuk jilid Ummi.
      // Kelas 7 tetap tidak berubah.
      const isGrade89 = isGrade8or9Student(s, classes);
      if (isGrade89) {
        if (s.currentUmmiJilid !== '-' || (s.currentUmmiPage && s.currentUmmiPage > 0)) {
          updatedJilid = '-';
          updatedPage = 0;
          modified = true;
        }
      } else {
        // Kelas 7 atau lainnya yang mengikuti Ummi: normalisasi ejaan tanpa menimpa pilihan jilid manual
        if (s.currentUmmiJilid === 'Munaqasyah') { updatedJilid = 'Munaqosyah'; modified = true; }
        else if (s.currentUmmiJilid === 'Tahfidz') { updatedJilid = 'Tahfizh'; modified = true; }
        else if (s.currentUmmiJilid && (s.currentUmmiJilid.startsWith('08') || ['M.Si', 'M.H', 'MAP', 'S.Kom.', 'SE', 'ST'].includes(s.currentUmmiJilid))) {
          let phone = s.parentPhone;
          if (s.currentUmmiJilid.startsWith('08')) {
            phone = s.currentUmmiJilid;
          }
          updatedJilid = 'Tahfizh';
          updatedPage = 1;
          modified = true;
          return {
            ...s,
            currentUmmiJilid: updatedJilid,
            currentUmmiPage: updatedPage,
            raportTargetHafalan: updatedRaportTarget,
            targetSuratAyat: updatedTargetSuratAyat,
            parentPhone: phone,
            photo: updatedPhoto || ''
          };
        }
      }

      if (
        updatedJilid !== s.currentUmmiJilid ||
        updatedPage !== s.currentUmmiPage ||
        updatedPhoto !== s.photo ||
        updatedRaportTarget !== s.raportTargetHafalan ||
        updatedTargetSuratAyat !== s.targetSuratAyat
      ) {
        modified = true;
        return { 
          ...s, 
          currentUmmiJilid: updatedJilid, 
          currentUmmiPage: updatedPage !== undefined ? updatedPage : (isGrade89 ? 0 : 1), 
          raportTargetHafalan: updatedRaportTarget,
          targetSuratAyat: updatedTargetSuratAyat,
          photo: updatedPhoto || '' 
        };
      }
      return s;
    });
    if (needsInitial7Bto7EMigration) {
      try {
        localStorage.setItem(MIGRATION_KEY_7B_7E, 'true');
      } catch {
        // Ignore storage error
      }
    }
    if (modified) {
      setItem(STORAGE_KEYS.STUDENTS, sanitized);
    }
    // Urutkan seluruh santri berdasarkan abjad nama A-Z
    return [...sanitized].sort((a, b) =>
      a.name.localeCompare(b.name, 'id', { sensitivity: 'base' })
    );
  },
  applyTargetHafalan7Bto7E(targetText: string = 'Al-Kautsar : 3'): number {
    const classes = this.getClasses();
    const list = this.getStudents();
    let count = 0;
    const updated = list.map(s => {
      if (isClass7Bto7E(s, classes)) {
        count++;
        return {
          ...s,
          raportTargetHafalan: targetText,
          targetSuratAyat: targetText,
          _updatedAt: Date.now()
        };
      }
      return s;
    });
    if (count > 0) {
      setItem(STORAGE_KEYS.STUDENTS, updated);
      syncCollectionToCloud('students', updated.filter(s => isClass7Bto7E(s, classes))).catch(() => {});
      this.notifyListeners();
    }
    return count;
  },
  saveStudentsBulk(studentsToUpdate: Student[]): void {
    if (!studentsToUpdate || studentsToUpdate.length === 0) return;
    const list = this.getStudents();
    const now = Date.now();
    const updateMap = new Map<string, Student>();
    studentsToUpdate.forEach(s => {
      updateMap.set(s.id, { ...s, _updatedAt: now } as Student);
    });
    const merged = list.map(s => updateMap.get(s.id) || s);
    setItem(STORAGE_KEYS.STUDENTS, merged);
    syncCollectionToCloud('students', Array.from(updateMap.values())).catch(e =>
      console.warn('[Cloud Sync] Failed bulk syncing students to cloud:', e)
    );
    this.notifyListeners();
  },
  getStudentById(id: string): Student | undefined {
    return this.getStudents().find(s => s.id === id);
  },
  saveStudent(student: Student): void {
    const list = this.getStudents();
    const classes = this.getClasses();
    const now = Date.now();
    const prevStudent = list.find(s => s.id === student.id);

    const parseCapaian = (raw?: string): { jilid?: string; page?: number } => {
      if (!raw || !raw.trim()) return {};
      const text = raw.trim();
      const jilidPatterns: Array<{ regex: RegExp; canonical: string }> = [
        { regex: /\bpra[\s-]*tk\b/i, canonical: 'Pra-TK' },
        { regex: /\bjilid\s*1\b/i, canonical: 'Jilid 1' },
        { regex: /\bjilid\s*2\b/i, canonical: 'Jilid 2' },
        { regex: /\bjilid\s*3\b/i, canonical: 'Jilid 3' },
        { regex: /\bjilid\s*4\b/i, canonical: 'Jilid 4' },
        { regex: /\bjilid\s*5\b/i, canonical: 'Jilid 5' },
        { regex: /\bjilid\s*6\b/i, canonical: 'Jilid 6' },
        { regex: /\bal[\s-]*qur['’`]?an\b/i, canonical: "Al-Qur'an" },
        { regex: /\bgharib\b/i, canonical: 'Gharib' },
        { regex: /\btajwid\b/i, canonical: 'Tajwid' },
        { regex: /\bturjuman\b/i, canonical: 'Turjuman' },
        { regex: /\btahfi[dz]h?\b/i, canonical: 'Tahfizh' },
        { regex: /\bmunaq[ao]syah\b/i, canonical: 'Munaqosyah' }
      ];
      let matchedJilid: string | undefined;
      for (const p of jilidPatterns) {
        if (p.regex.test(text)) {
          matchedJilid = p.canonical;
          break;
        }
      }
      const pageMatch = text.match(/(?:halaman|hal\.?)\s*(\d+)/i) || text.match(/\b(?:jilid\s*\d+|al[\s-]*qur['’`]?an|gharib|tajwid|turjuman|tahfi[dz]h?|munaq[ao]syah)\s+(\d+)\b/i);
      const matchedPage = pageMatch ? parseInt(pageMatch[1], 10) : undefined;
      return { jilid: matchedJilid, page: matchedPage && matchedPage > 0 ? matchedPage : undefined };
    };
    
    // Pastikan jika santri kelas 8 atau 9 tidak masuk jilid Ummi
    let sanitizedStudent: Student & { _updatedAt?: number } = { 
      ...student,
      _updatedAt: now
    };
    if (isGrade8or9Student(student, classes)) {
      sanitizedStudent.currentUmmiJilid = '-';
      sanitizedStudent.currentUmmiPage = 0;
    } else {
      const jilidOrPageChanged = !prevStudent || 
        prevStudent.currentUmmiJilid !== sanitizedStudent.currentUmmiJilid || 
        prevStudent.currentUmmiPage !== sanitizedStudent.currentUmmiPage ||
        prevStudent.currentUmmiSurahAyah !== sanitizedStudent.currentUmmiSurahAyah;
      const raportCapaianChanged = Boolean(prevStudent && prevStudent.raportUmmiCapaian !== sanitizedStudent.raportUmmiCapaian);

      if (raportCapaianChanged && !jilidOrPageChanged) {
        const parsed = parseUmmiCapaianText(
          sanitizedStudent.raportUmmiCapaian || '',
          sanitizedStudent.currentUmmiJilid,
          sanitizedStudent.currentUmmiPage,
          sanitizedStudent.currentUmmiSurahAyah
        );
        if (parsed.jilid) {
          sanitizedStudent.currentUmmiJilid = parsed.jilid;
        }
        if (isUmmiAlQuranLevel(parsed.jilid)) {
          sanitizedStudent.currentUmmiSurahAyah = parsed.surahAyah || sanitizedStudent.currentUmmiSurahAyah || 'Al-Fatihah : 1-7';
        } else if (parsed.page) {
          sanitizedStudent.currentUmmiPage = parsed.page;
        }
      } else if (sanitizedStudent.currentUmmiJilid && sanitizedStudent.currentUmmiJilid !== '-') {
        const parsedFromCapaian = parseCapaian(sanitizedStudent.raportUmmiCapaian);
        if (isUmmiAlQuranLevel(sanitizedStudent.currentUmmiJilid)) {
          const tilawahText = sanitizedStudent.currentUmmiSurahAyah || getStudentUmmiSurahAyah(sanitizedStudent);
          if (!sanitizedStudent.currentUmmiSurahAyah) {
            sanitizedStudent.currentUmmiSurahAyah = tilawahText;
          }
          if (jilidOrPageChanged || !sanitizedStudent.raportUmmiCapaian || (parsedFromCapaian.jilid && !isUmmiAlQuranLevel(parsedFromCapaian.jilid))) {
            sanitizedStudent.raportUmmiCapaian = formatUmmiRaportCapaian(sanitizedStudent.currentUmmiJilid, sanitizedStudent.currentUmmiPage, tilawahText);
          }
        } else if (jilidOrPageChanged || !sanitizedStudent.raportUmmiCapaian || (parsedFromCapaian.jilid && parsedFromCapaian.jilid !== sanitizedStudent.currentUmmiJilid)) {
          sanitizedStudent.raportUmmiCapaian = `${sanitizedStudent.currentUmmiJilid} halaman ${sanitizedStudent.currentUmmiPage || 1}`;
        }
      }

      if (sanitizedStudent.currentUmmiJilid && sanitizedStudent.currentUmmiJilid !== '-') {
        // Sinkronkan juga ke record Ummi santri ini agar di semua menu (Data Santri, Metode Ummi, Raport) 100% sinkron
        const ummiList = getItem<UmmiRecord[]>(STORAGE_KEYS.UMMI, INITIAL_UMMI_RECORDS);
        const matchingIndices: number[] = [];
        ummiList.forEach((r, i) => {
          if (!r) return;
          const matchId = r.studentId === sanitizedStudent.id || (sanitizedStudent.nis && r.studentId === sanitizedStudent.nis);
          const matchName = sanitizedStudent.name && (r as any).studentName && 
            (r as any).studentName.toLowerCase().trim() === sanitizedStudent.name.toLowerCase().trim();
          if (matchId || matchName) {
            matchingIndices.push(i);
          }
        });

        const isAlQuranNow = isUmmiAlQuranLevel(sanitizedStudent.currentUmmiJilid);
        const activeTilawah = isAlQuranNow ? (sanitizedStudent.currentUmmiSurahAyah || 'Al-Fatihah : 1-7') : undefined;

        if (matchingIndices.length > 0) {
          matchingIndices.sort((iA, iB) => compareRecordsDesc(ummiList[iA], ummiList[iB]));
          const latestIdx = matchingIndices[0];
          const latestDate = ummiList[latestIdx].date;
          let ummiModified = false;

          matchingIndices.forEach((idxToCheck, pos) => {
            const rec = ummiList[idxToCheck];
            const isTopOrSameLatestDate = pos === 0 || rec.date === latestDate;
            if (isTopOrSameLatestDate) {
              if (
                rec.jilid !== sanitizedStudent.currentUmmiJilid ||
                rec.page !== (sanitizedStudent.currentUmmiPage || 1) ||
                (isAlQuranNow && rec.tilawahRange !== activeTilawah) ||
                rec.studentId !== sanitizedStudent.id
              ) {
                const updatedRec: UmmiRecord & { _updatedAt?: number } = {
                  ...rec,
                  studentId: sanitizedStudent.id,
                  jilid: sanitizedStudent.currentUmmiJilid,
                  page: sanitizedStudent.currentUmmiPage || 1,
                  ...(isAlQuranNow && activeTilawah ? { tilawahRange: activeTilawah } : {}),
                  _updatedAt: now
                };
                ummiList[idxToCheck] = updatedRec;
                ummiModified = true;
                syncDocToCloud('ummi_records', updatedRec.id, updatedRec);
              }
            } else if (rec.studentId !== sanitizedStudent.id) {
              const normalizedRec: UmmiRecord = {
                ...rec,
                studentId: sanitizedStudent.id
              };
              ummiList[idxToCheck] = normalizedRec;
              ummiModified = true;
              syncDocToCloud('ummi_records', normalizedRec.id, normalizedRec);
            }
          });

          if (ummiModified) {
            ummiList.sort(compareRecordsDesc);
            setItem(STORAGE_KEYS.UMMI, ummiList);
          }
        } else if (jilidOrPageChanged || raportCapaianChanged) {
          // Jika santri belum punya record di ummi_records sama sekali, buat record sinkronisasi agar tampil konsisten di Metode Ummi
          const newSyncRec: UmmiRecord & { _updatedAt?: number } = {
            id: `ummi-sync-${sanitizedStudent.id}`,
            studentId: sanitizedStudent.id,
            teacherId: sanitizedStudent.teacherId || 't-1',
            date: new Date().toISOString().split('T')[0],
            jilid: sanitizedStudent.currentUmmiJilid as any,
            page: sanitizedStudent.currentUmmiPage || 1,
            ...(isAlQuranNow && activeTilawah ? { tilawahRange: activeTilawah } : {}),
            materialName: isAlQuranNow
              ? `Tilawah Al-Qur'an: ${activeTilawah}`
              : `${sanitizedStudent.currentUmmiJilid} Hal. ${sanitizedStudent.currentUmmiPage || 1}`,
            score: 86,
            status: 'Lulus',
            notes: 'Alhamdulillah lancar dan sesuai kaidah.',
            _updatedAt: now
          };
          ummiList.unshift(newSyncRec);
          setItem(STORAGE_KEYS.UMMI, ummiList);
          syncDocToCloud('ummi_records', newSyncRec.id, newSyncRec);
        }
      }
    }

    const idx = list.findIndex(s => s.id === sanitizedStudent.id);
    if (idx >= 0) {
      list[idx] = sanitizedStudent;
    } else {
      list.unshift(sanitizedStudent);
    }
    setItem(STORAGE_KEYS.STUDENTS, list);
    syncDocToCloud('students', sanitizedStudent.id, sanitizedStudent);
    this.notifyListeners();
  },
  deleteStudent(id: string): void {
    const list = this.getStudents().filter(s => s.id !== id);
    setItem(STORAGE_KEYS.STUDENTS, list);
    deleteDocFromCloud('students', id);
    this.notifyListeners();
  },

  // Batch import students from CSV
  importStudentsCSV(csvText: string): { successCount: number; errors: string[] } {
    const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length < 2) {
      return { successCount: 0, errors: ['File CSV kosong atau tidak memiliki baris data.'] };
    }

    const headerLine = lines[0] || '';
    const headers = headerLine.split(',').map(h => h.trim().toLowerCase().replace(/["']/g, ''));
    const requiredFields = ['nis', 'name'];
    for (const req of requiredFields) {
      if (!headers.some(h => h.includes(req))) {
        return { successCount: 0, errors: [`Header kolom '${req}' tidak ditemukan dalam CSV.`] };
      }
    }

    const nisIdx = headers.findIndex(h => h.includes('nis') && !h.includes('nisn'));
    const nisnIdx = headers.findIndex(h => h.includes('nisn'));
    const nameIdx = headers.findIndex(h => h.includes('nama') || h.includes('name'));
    const nicknameIdx = headers.findIndex(h => h.includes('panggilan') || h.includes('nick'));
    const genderIdx = headers.findIndex(h => h.includes('gender') || h.includes('jenis') || h.includes('kelamin'));
    const classIdx = headers.findIndex(h => h.includes('kelas') || h.includes('class'));
    const programIdx = headers.findIndex(h => h.includes('program'));
    const targetIdx = headers.findIndex(h => h.includes('target'));
    const parentNameIdx = headers.findIndex(h => h.includes('orang tua') || h.includes('wali') || h.includes('parent'));
    const parentPhoneIdx = headers.findIndex(h => h.includes('hp') || h.includes('telepon') || h.includes('phone') || h.includes('wa'));
    const ummiJilidIdx = headers.findIndex(h => h.includes('jilid') || h.includes('ummi'));

    const classes = this.getClasses();
    const teachers = this.getTeachers();
    const existing = this.getStudents();
    const errors: string[] = [];
    let successCount = 0;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols: string[] = [];
      let inQuote = false;
      let currentVal = '';
      for (let c = 0; c < line.length; c++) {
        const char = line[c];
        if (char === '"') {
          inQuote = !inQuote;
        } else if (char === ',' && !inQuote) {
          cols.push(currentVal.trim().replace(/^"|"$/g, ''));
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      cols.push(currentVal.trim().replace(/^"|"$/g, ''));

      const nis = cols[nisIdx] || '';
      const name = cols[nameIdx] || '';
      if (!nis || !name) {
        errors.push(`Baris ${i + 1}: NIS atau Nama tidak boleh kosong.`);
        continue;
      }

      if (existing.some(s => s.nis === nis)) {
        errors.push(`Baris ${i + 1}: Siswa dengan NIS ${nis} sudah terdaftar.`);
        continue;
      }

      const className = cols[classIdx] || '';
      const matchedClass = classes.find(c => c.name.toLowerCase().includes(className.toLowerCase())) || classes[0] || { id: 'c-7a' };
      const matchedTeacher = teachers.find(t => (matchedClass as any).homeroomTeacherId === t.id) || teachers[0] || { id: 't-1' };

      const rawGender = (cols[genderIdx] || 'L').toUpperCase();
      const gender: 'L' | 'P' = rawGender.startsWith('P') || rawGender === 'F' ? 'P' : 'L';
      const targetVal = parseFloat(cols[targetIdx]) || 4.0;
      const programVal = (cols[programIdx] || 'Tahfizh Unggulan') as any;

      const newStudent: Student = {
        id: 'std-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        nis,
        nisn: cols[nisnIdx] || `01${Math.floor(10000000 + Math.random() * 90000000)}`,
        name,
        nickname: cols[nicknameIdx] || (name || '').split(' ')[0] || 'Santri',
        gender,
        classId: matchedClass.id,
        teacherId: matchedTeacher.id,
        parentName: cols[parentNameIdx] || 'Wali dari ' + name,
        parentPhone: cols[parentPhoneIdx] || '0812' + Math.floor(10000000 + Math.random() * 90000000),
        program: programVal.includes('Reguler') ? 'Reguler Tahfizh' : programVal.includes('Takhassus') ? 'Takhassus 30 Juz' : 'Tahfizh Unggulan',
        targetJuz: targetVal,
        photo: '',
        entryYear: '2026',
        currentUmmiJilid: (() => {
          const raw = (cols[ummiJilidIdx] || '').trim();
          if (!raw) return 'Jilid 1';
          const l = raw.toLowerCase();
          if (l === 'munaqasyah' || l === 'munaqosyah') return 'Munaqosyah';
          if (l === 'tahfidz' || l === 'tahfizh') return 'Tahfizh';
          return raw;
        })(),
        currentUmmiPage: 1,
        totalJuzHafal: 0,
        totalSurahHafal: 0,
        totalAyahHafal: 0,
        lastHafalan: '-',
        lastHafalanDate: '-',
        avgScore: 0
      };

      existing.unshift(newStudent);
      successCount++;
    }

    if (successCount > 0) {
      setItem(STORAGE_KEYS.STUDENTS, existing);
      syncCollectionToCloud('students', existing);
    }

    return { successCount, errors };
  },

  // Generate CSV template for student import
  generateStudentCSVTemplate(): string {
    const headers = ['nis', 'nisn', 'name', 'nickname', 'gender', 'class', 'program', 'target', 'parentName', 'parentPhone', 'ummiJilid'];
    const sampleRows = [
      '2026001,0198273645,Ahmad Fauzan Pratama,Fauzan,L,7A,Tahfizh Unggulan,4.0,Bambang Pratama,081234567890,Jilid 2',
      '2026002,0198273646,Siti Aisyah Rahma,Aisyah,P,7B,Takhassus 30 Juz,6.0,Hendra Gunawan,081298765432,Jilid 3'
    ];
    return [headers.join(','), ...sampleRows].join('\n');
  },

  // Export all users & students in format: nama,pengguna,peran,nis,nisn,kelas,term,nama_ortu,no_hp
  exportUserTahfizhCSV(): string {
    const users = this.getUsers();
    const students = this.getStudents();
    const teachers = this.getTeachers();
    const classes = this.getClasses();

    const classMap = new Map<string, string>(classes.map(c => [c.id, c.name]));
    const teacherMap = new Map<string, Teacher>(teachers.map(t => [t.id, t]));
    const userByStudentId = new Map<string, User>();
    const userByUsername = new Map<string, User>();

    users.forEach(u => {
      if (u.studentId) userByStudentId.set(u.studentId, u);
      if (u.username) userByUsername.set(String(u.username).trim().toLowerCase(), u);
    });

    const escCsv = (val: unknown): string => {
      const s = String(val ?? '').replace(/\uFFFD/g, "'").trim();
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const rows: string[] = ['nama,pengguna,peran,nis,nisn,kelas,term,nama_ortu,no_hp'];

    users.filter(u => u.role === 'admin').forEach(u => {
      rows.push([
        escCsv(u.name),
        escCsv(u.username || 'admin'),
        escCsv('admin'),
        escCsv('01.0125'),
        escCsv('-'),
        escCsv('-'),
        escCsv('Term 1'),
        escCsv('-'),
        escCsv(u.phone || '-')
      ].join(','));
    });

    users.filter(u => u.role === 'guru').forEach(u => {
      const tch = (u.teacherId ? teacherMap.get(u.teacherId) : undefined) || teachers.find(t => t.name === u.name);
      const homeroomClasses = classes
        .filter(c => c.homeroomTeacherId === (u.teacherId || tch?.id) || (tch?.classIds || []).includes(c.id))
        .map(c => c.name)
        .join(' / ');
      rows.push([
        escCsv(u.name),
        escCsv(u.username || (u.email ? u.email.split('@')[0] : '-')),
        escCsv('guru'),
        escCsv(tch?.nip || '-'),
        escCsv('-'),
        escCsv(homeroomClasses || '-'),
        escCsv('Term 1'),
        escCsv('-'),
        escCsv(u.phone || tch?.phone || '-')
      ].join(','));
    });

    const sortedStudents = [...students].sort((a, b) => {
      const clsA = classMap.get(a.classId) || '';
      const clsB = classMap.get(b.classId) || '';
      const cmpCls = clsA.localeCompare(clsB, 'id', { numeric: true, sensitivity: 'base' });
      if (cmpCls !== 0) return cmpCls;
      return (a.name || '').localeCompare(b.name || '', 'id', { sensitivity: 'base' });
    });

    sortedStudents.forEach(s => {
      const u = userByStudentId.get(s.id) || userByUsername.get(String(s.nis || '').trim().toLowerCase());
      const clsName = classMap.get(s.classId) || s.classId || '-';
      let parentName = String(s.parentName || '-').trim();
      let rawPhone = String(s.parentPhone || u?.phone || '-').trim();
      if (rawPhone && rawPhone !== '-' && !/\d/.test(rawPhone)) {
        parentName = `${parentName}, ${rawPhone}`;
        rawPhone = '-';
      }
      rows.push([
        escCsv(s.name),
        escCsv(u?.username || s.nis || '-'),
        escCsv(u?.role || 'wali'),
        escCsv(s.nis || '-'),
        escCsv(s.nisn || '-'),
        escCsv(clsName),
        escCsv('Term 1'),
        escCsv(parentName || '-'),
        escCsv(rawPhone || '-')
      ].join(','));
    });

    return '\uFEFF' + rows.join('\n');
  },

  // Export all students to CSV
  exportStudentsToCSV(): string {
    const students = this.getStudents();
    const classes = this.getClasses();
    const teachers = this.getTeachers();

    const headers = ['NIS', 'NISN', 'Nama Lengkap', 'Panggilan', 'Gender', 'Kelas', 'Guru Pembimbing', 'Program', 'Target Juz', 'Juz Hafal', 'Surah Hafal', 'Ayat Hafal', 'Jilid Ummi', 'Capaian Ummi (Hal / Surat & Ayat)', 'Nama Wali', 'No HP Wali'];
    const rows = students.map(s => {
      const cls = classes.find(c => c.id === s.classId)?.name || '-';
      const tch = teachers.find(t => t.id === s.teacherId)?.name || '-';
      const capaianCol = isUmmiAlQuranLevel(s.currentUmmiJilid)
        ? `"${getStudentUmmiSurahAyah(s)}"`
        : s.currentUmmiPage || 1;
      return [
        `"${s.nis}"`,
        `"${s.nisn || '-'}"`,
        `"${s.name}"`,
        `"${s.nickname || '-'}"`,
        `"${s.gender}"`,
        `"${cls}"`,
        `"${tch}"`,
        `"${s.program}"`,
        s.targetJuz,
        s.totalJuzHafal,
        s.totalSurahHafal,
        s.totalAyahHafal,
        `"${s.currentUmmiJilid || '-'}"`,
        capaianCol,
        `"${s.parentName || '-'}"`,
        `"${s.parentPhone || '-'}"`
      ].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  },

  // Export all memorization records to CSV
  exportHafalanToCSV(): string {
    const records = this.getMemorizationRecords();
    const students = this.getStudents();
    const teachers = this.getTeachers();
    const classes = this.getClasses();

    const headers = ['Tanggal', 'NIS', 'Nama Santri', 'Kelas', 'Guru Pengampu', 'Jenis Setoran', 'Juz', 'Surah', 'Ayat Mulai', 'Ayat Selesai', 'Total Ayat', 'Nilai Kelancaran', 'Nilai Tajwid', 'Nilai Makhraj', 'Nilai Fashahah', 'Nilai Adab', 'Nilai Akhir', 'Kategori', 'Catatan'];
    const rows = records.map(r => {
      const std = students.find(s => s.id === r.studentId);
      const cls = classes.find(c => c.id === std?.classId)?.name || '-';
      const tch = teachers.find(t => t.id === r.teacherId)?.name || '-';
      return [
        `"${r.date || '-'}"`,
        `"${std?.nis || '-'}"`,
        `"${std?.name || '-'}"`,
        `"${cls}"`,
        `"${tch}"`,
        `"${r.type || 'Hafalan Baru'}"`,
        r.juz || 30,
        `"${r.surahName || '-'}"`,
        r.startAyah || 1,
        r.endAyah || 1,
        r.totalAyah || 1,
        r.scores?.kelancaran ?? r.finalScore ?? 0,
        r.scores?.tajwid ?? r.finalScore ?? 0,
        r.scores?.makhraj ?? r.finalScore ?? 0,
        r.scores?.fashahah ?? r.finalScore ?? 0,
        r.scores?.adab ?? r.finalScore ?? 0,
        r.finalScore ?? 0,
        `"${r.category || '-'}"`,
        `"${(r.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });
    return '\uFEFF' + [headers.join(','), ...rows].join('\n');
  },

  // Export all Ummi records to CSV
  exportUmmiToCSV(): string {
    const records = this.getUmmiRecords();
    const students = this.getStudents();
    const teachers = this.getTeachers();
    const classes = this.getClasses();

    const headers = ['Tanggal', 'NIS', 'Nama Santri', 'Kelas', 'Guru Pengampu', 'Jilid Ummi', 'Capaian (Hal / Surat & Ayat)', 'Materi Pokok', 'Nilai Angka', 'Nilai Huruf', 'Status Kelulusan', 'Catatan'];
    const rows = records.map(r => {
      const std = students.find(s => s.id === r.studentId);
      const cls = classes.find(c => c.id === std?.classId)?.name || '-';
      const tch = teachers.find(t => t.id === r.teacherId)?.name || '-';
      const gradeLetter = getGradeFromScore(r.score || 85).letter;
      const capaianCell = isUmmiAlQuranLevel(r.jilid)
        ? `"${getUmmiRecordCapaianShort(r)}"`
        : r.page || 1;
      return [
        `"${r.date || '-'}"`,
        `"${std?.nis || '-'}"`,
        `"${std?.name || '-'}"`,
        `"${cls}"`,
        `"${tch}"`,
        `"${r.jilid || '-'}"`,
        capaianCell,
        `"${(r.materialName || '-').replace(/"/g, '""')}"`,
        r.score || 0,
        `"${gradeLetter}"`,
        `"${r.status || 'Lulus'}"`,
        `"${(r.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });
    return '\uFEFF' + [headers.join(','), ...rows].join('\n');
  },

  // Memorization Records
  getMemorizationRecords(): MemorizationRecord[] {
    const deletedSet = getDeletedIdsSet();
    return getItem(STORAGE_KEYS.MEMORIZATION, INITIAL_MEMORIZATION_RECORDS).filter(
      r => r && r.id && !deletedSet.has(String(r.id))
    );
  },
  addMemorizationRecord(record: MemorizationRecord): void {
    const list = this.getMemorizationRecords();
    list.unshift(record);
    setItem(STORAGE_KEYS.MEMORIZATION, list);
    syncDocToCloud('memorization_records', record.id, record);

    // Update Student stats
    this.recalculateStudentMemorizationStats(record.studentId, record);
    this.notifyListeners();
  },
  addBulkMemorizationRecords(recordsToAdd: MemorizationRecord[]): void {
    if (!recordsToAdd || recordsToAdd.length === 0) return;
    const list = this.getMemorizationRecords();
    const merged = [...recordsToAdd, ...list];
    setItem(STORAGE_KEYS.MEMORIZATION, merged);
    syncCollectionToCloud('memorization_records', recordsToAdd).catch(e =>
      console.warn('[Cloud Sync] Failed syncing bulk memorization records:', e)
    );

    const uniqueStudentIds = Array.from(new Set(recordsToAdd.map(r => r.studentId)));
    uniqueStudentIds.forEach(studentId => {
      this.recalculateStudentMemorizationStats(studentId);
    });
    this.notifyListeners();
  },
  updateMemorizationRecord(record: MemorizationRecord): void {
    const list = this.getMemorizationRecords();
    const idx = list.findIndex(r => r.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    setItem(STORAGE_KEYS.MEMORIZATION, list);
    syncDocToCloud('memorization_records', record.id, record);

    // Recalculate stats for this student
    this.recalculateStudentMemorizationStats(record.studentId);
    this.notifyListeners();
  },
  deleteMemorizationRecord(id: string): void {
    markDeletedId(id);
    const list = this.getMemorizationRecords();
    const record = list.find(r => r.id === id);
    const studentId = record?.studentId;

    const filtered = list.filter(r => r.id !== id);
    setItem(STORAGE_KEYS.MEMORIZATION, filtered);
    deleteDocFromCloud('memorization_records', id);

    if (studentId) {
      this.recalculateStudentMemorizationStats(studentId);
    }
    this.notifyListeners();
  },

  recalculateStudentMemorizationStats(studentId: string, latestRecordForNotif?: MemorizationRecord): void {
    const student = this.getStudentById(studentId);
    if (!student) return;

    const allRecords = this.getMemorizationRecords();
    const studentRecords = allRecords
      .filter(r => r.studentId === student.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (studentRecords.length === 0) {
      const updatedStudent: Student = {
        ...student,
        totalAyahHafal: 0,
        totalSurahHafal: 0,
        totalJuzHafal: 0,
        lastHafalan: '-',
        lastHafalanDate: '-',
        avgScore: 0
      };
      this.saveStudent(updatedStudent);
      return;
    }

    const totalScore = studentRecords.reduce((acc, r) => acc + r.finalScore, 0);
    const avgScore = Math.round(totalScore / studentRecords.length);
    const totalAyahs = studentRecords.reduce((acc, r) => acc + r.totalAyah, 0);
    const uniqueSurahs = new Set(studentRecords.map(r => r.surahNumber)).size;
    const approxJuz = Number(Math.min(30, (totalAyahs / 200)).toFixed(1));
    const latestRec = studentRecords[0];
    const lastSurahText = rEndSurah(latestRec);

    const updatedStudent: Student = {
      ...student,
      totalAyahHafal: totalAyahs,
      totalSurahHafal: Math.max(student.totalSurahHafal, uniqueSurahs),
      totalJuzHafal: Math.max(student.totalJuzHafal, approxJuz),
      lastHafalan: lastSurahText,
      lastHafalanDate: latestRec.date,
      avgScore: avgScore
    };
    this.saveStudent(updatedStudent);
    this.updateStudentTargetProgress(student.id, updatedStudent.totalJuzHafal);

    if (latestRecordForNotif) {
      this.addNotification({
        id: 'notif-' + Date.now(),
        title: `Setoran ${latestRecordForNotif.type}: ${student.name}`,
        message: `Ananda ${student.nickname || student.name} berhasil menyetorkan ${lastSurahText} dengan nilai ${latestRecordForNotif.finalScore} (${latestRecordForNotif.category}).`,
        date: new Date().toISOString().replace('T', ' ').slice(0, 16),
        type: latestRecordForNotif.finalScore >= 80 ? 'success' : 'warning',
        read: false,
        studentId: student.id
      });
    }
  },

  // Ummi Records
  getUmmiRecords(): UmmiRecord[] {
    const deletedSet = getDeletedIdsSet();
    const list = getItem(STORAGE_KEYS.UMMI, INITIAL_UMMI_RECORDS).filter(
      r => r && r.id && !deletedSet.has(String(r.id))
    );
    let modified = false;
    const sanitized = list.map(r => {
      let updatedJilid = r.jilid;
      if (r.jilid === 'Munaqasyah') updatedJilid = 'Munaqosyah';
      else if (r.jilid === 'Tahfidz') updatedJilid = 'Tahfizh';
      if (updatedJilid !== r.jilid) {
        modified = true;
        return { ...r, jilid: updatedJilid };
      }
      return r;
    });
    if (modified) {
      setItem(STORAGE_KEYS.UMMI, sanitized);
    }
    return sanitized;
  },
  addUmmiRecord(record: UmmiRecord): void {
    const now = Date.now();
    const allStudents = this.getStudents();
    const student = allStudents.find(s => 
      s.id === record.studentId || 
      (s.nis && s.nis === record.studentId) ||
      (s.name && (record as any).studentName && s.name.toLowerCase().trim() === (record as any).studentName.toLowerCase().trim()) ||
      (s.name.toLowerCase().includes('afiya') && (record.studentId?.includes('1788551716146') || ((record as any).studentName || '').toLowerCase().includes('afiya')))
    ) || this.getStudentById(record.studentId);

    const stampedRecord: UmmiRecord & { _updatedAt?: number } = {
      ...record,
      studentId: student ? student.id : record.studentId,
      _updatedAt: now
    };
    const list = this.getUmmiRecords();
    list.unshift(stampedRecord);
    list.sort(compareRecordsDesc);
    setItem(STORAGE_KEYS.UMMI, list);
    syncDocToCloud('ummi_records', stampedRecord.id, stampedRecord);

    if (student) {
      const classes = this.getClasses();
      if (!isGrade8or9Student(student, classes)) {
        const gradeLetter = getGradeFromScore(stampedRecord.score).letter;
        const tilawahText = isUmmiAlQuranLevel(stampedRecord.jilid)
          ? getUmmiRecordCapaianShort(stampedRecord)
          : student.currentUmmiSurahAyah;
        const updatedStudent: Student = {
          ...student,
          currentUmmiJilid: stampedRecord.jilid,
          currentUmmiPage: stampedRecord.page,
          ...(isUmmiAlQuranLevel(stampedRecord.jilid) ? { currentUmmiSurahAyah: tilawahText } : {}),
          raportUmmiCapaian: formatUmmiRaportCapaian(stampedRecord.jilid, stampedRecord.page, tilawahText),
          raportUmmiNilai: gradeLetter
        };
        this.saveStudent(updatedStudent);
      }
    }
    this.notifyListeners();
  },
  updateUmmiRecord(record: UmmiRecord): void {
    const now = Date.now();
    const allStudents = this.getStudents();
    const student = allStudents.find(s => 
      s.id === record.studentId || 
      (s.nis && s.nis === record.studentId) ||
      (s.name && (record as any).studentName && s.name.toLowerCase().trim() === (record as any).studentName.toLowerCase().trim()) ||
      (s.name.toLowerCase().includes('afiya') && (record.studentId?.includes('1788551716146') || ((record as any).studentName || '').toLowerCase().includes('afiya')))
    ) || this.getStudentById(record.studentId);

    const stampedRecord: UmmiRecord & { _updatedAt?: number } = {
      ...record,
      studentId: student ? student.id : record.studentId,
      _updatedAt: now
    };
    const list = this.getUmmiRecords();
    const idx = list.findIndex(r => r.id === stampedRecord.id);
    if (idx >= 0) {
      list[idx] = stampedRecord;
    } else {
      list.unshift(stampedRecord);
    }
    list.sort(compareRecordsDesc);
    setItem(STORAGE_KEYS.UMMI, list);
    syncDocToCloud('ummi_records', stampedRecord.id, stampedRecord);

    if (student) {
      const classes = this.getClasses();
      if (!isGrade8or9Student(student, classes)) {
        const gradeLetter = getGradeFromScore(stampedRecord.score).letter;
        const tilawahText = isUmmiAlQuranLevel(stampedRecord.jilid)
          ? getUmmiRecordCapaianShort(stampedRecord)
          : student.currentUmmiSurahAyah;
        this.saveStudent({
          ...student,
          currentUmmiJilid: stampedRecord.jilid,
          currentUmmiPage: stampedRecord.page,
          ...(isUmmiAlQuranLevel(stampedRecord.jilid) ? { currentUmmiSurahAyah: tilawahText } : {}),
          raportUmmiCapaian: formatUmmiRaportCapaian(stampedRecord.jilid, stampedRecord.page, tilawahText),
          raportUmmiNilai: gradeLetter
        });
      }
    }
    this.notifyListeners();
  },
  deleteUmmiRecord(id: string): void {
    markDeletedId(id);
    const list = this.getUmmiRecords();
    const record = list.find(r => r.id === id);
    const studentId = record?.studentId;

    const filtered = list.filter(r => r.id !== id);
    setItem(STORAGE_KEYS.UMMI, filtered);
    deleteDocFromCloud('ummi_records', id);

    if (studentId) {
      const allStudents = this.getStudents();
      const student = allStudents.find(s => s.id === studentId || s.nis === studentId) || this.getStudentById(studentId);
      if (student) {
        const remaining = filtered
          .filter(r => r.studentId === student.id || r.studentId === student.nis)
          .sort(compareRecordsDesc);
        if (remaining.length > 0) {
          const top = remaining[0];
          const tilawahText = isUmmiAlQuranLevel(top.jilid) ? getUmmiRecordCapaianShort(top) : undefined;
          this.saveStudent({
            ...student,
            currentUmmiJilid: top.jilid,
            currentUmmiPage: top.page,
            ...(isUmmiAlQuranLevel(top.jilid) ? { currentUmmiSurahAyah: tilawahText } : {}),
            raportUmmiCapaian: formatUmmiRaportCapaian(top.jilid, top.page, tilawahText)
          });
        } else {
          this.saveStudent({
            ...student,
            currentUmmiJilid: 'Jilid 1',
            currentUmmiPage: 1,
            currentUmmiSurahAyah: undefined,
            raportUmmiCapaian: 'Jilid 1 halaman 1'
          });
        }
      }
    }
    this.notifyListeners();
  },

  // Attendance / Presensi (Hadir, Sakit, Izin, Alfa)
  getAttendanceRecords(): AttendanceRecord[] {
    return getItem(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE_RECORDS);
  },
  syncStudentAttendanceToProfile(studentId: string): void {
    const std = this.getStudentById(studentId);
    if (!std) return;
    const counts = this.getAttendanceCounts(studentId);
    this.saveStudent({
      ...std,
      raportSakit: counts.sakit,
      raportIzin: counts.izin,
      raportAlpha: counts.alfa
    });
  },
  addAttendanceRecord(record: AttendanceRecord): void {
    const list = this.getAttendanceRecords();
    const existingIdx = list.findIndex(
      r => r.id === record.id || (r.studentId === record.studentId && r.date === record.date)
    );
    let savedRecord = record;
    if (existingIdx >= 0) {
      savedRecord = {
        ...list[existingIdx],
        ...record,
        id: list[existingIdx].id
      };
      list[existingIdx] = savedRecord;
    } else {
      list.unshift(savedRecord);
    }
    setItem(STORAGE_KEYS.ATTENDANCE, list);
    syncDocToCloud('attendance_records', savedRecord.id, savedRecord);
    this.syncStudentAttendanceToProfile(savedRecord.studentId);
    this.notifyListeners();
  },
  updateAttendanceRecord(record: AttendanceRecord): void {
    const list = this.getAttendanceRecords();
    const idx = list.findIndex(
      r => r.id === record.id || (r.studentId === record.studentId && r.date === record.date)
    );
    let savedRecord = record;
    if (idx >= 0) {
      savedRecord = {
        ...list[idx],
        ...record,
        id: list[idx].id
      };
      list[idx] = savedRecord;
    } else {
      list.unshift(savedRecord);
    }
    setItem(STORAGE_KEYS.ATTENDANCE, list);
    syncDocToCloud('attendance_records', savedRecord.id, savedRecord);
    this.syncStudentAttendanceToProfile(savedRecord.studentId);
    this.notifyListeners();
  },
  deleteAttendanceRecord(id: string): void {
    const all = this.getAttendanceRecords();
    const target = all.find(r => r.id === id);
    const list = all.filter(r => r.id !== id);
    setItem(STORAGE_KEYS.ATTENDANCE, list);
    deleteDocFromCloud('attendance_records', id);
    if (target?.studentId) {
      this.syncStudentAttendanceToProfile(target.studentId);
    }
    this.notifyListeners();
  },
  getAttendanceByStudent(studentId: string): AttendanceRecord[] {
    return this.getAttendanceRecords().filter(r => r.studentId === studentId);
  },
  getAttendanceCounts(studentId: string): { sakit: number; izin: number; alfa: number; hadir: number } {
    const records = this.getAttendanceByStudent(studentId);
    let sakit = 0;
    let izin = 0;
    let alfa = 0;
    let hadir = 0;
    records.forEach(r => {
      if (r.status === 'Sakit') sakit++;
      else if (r.status === 'Izin') izin++;
      else if (r.status === 'Alfa') alfa++;
      else if (r.status === 'Hadir') hadir++;
    });
    return { sakit, izin, alfa, hadir };
  },

  // Targets & Capaian (Hafalan & Ummi per Term / Tahunan)
  getTargets(): TargetProgress[] {
    const list = getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS);
    if (!list || list.length === 0 || !list.some(t => t && t.targetType === 'Term' && t.term)) {
      if (!isAutoGeneratingTermTargets) {
        isAutoGeneratingTermTargets = true;
        try {
          const generated = this.generateDefaultTermTargets();
          if (generated && generated.count > 0) {
            return getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS);
          }
        } catch (e) {
          console.warn('Auto-init default term targets failed:', e);
        } finally {
          isAutoGeneratingTermTargets = false;
        }
      }
    }
    return list;
  },
  saveTarget(target: TargetProgress): void {
    const targets = getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS) || [];
    const idx = targets.findIndex(t => 
      t && (t.id === target.id || 
      (t.studentId === target.studentId && 
       t.targetType === target.targetType && 
       (t.term || '') === (target.term || '') && 
       (t.category || 'Hafalan') === (target.category || 'Hafalan')))
    );
    const enrichedTarget: TargetProgress = {
      ...target,
      updatedAt: new Date().toISOString()
    };
    if (idx >= 0) {
      targets[idx] = enrichedTarget;
    } else {
      targets.push(enrichedTarget);
    }
    setItem(STORAGE_KEYS.TARGETS, targets);
    syncDocToCloud('targets', enrichedTarget.id, enrichedTarget);
    this.notifyListeners();
  },
  saveTargetsBulk(newTargets: TargetProgress[]): void {
    if (!newTargets || newTargets.length === 0) return;
    const targets = getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS) || [];
    const targetMap = new Map<string, TargetProgress>();
    
    for (const t of targets) {
      if (!t || !t.id) continue;
      targetMap.set(t.id, t);
      const key = `${t.studentId}_${t.targetType}_${t.term || ''}_${t.category || 'Hafalan'}`;
      targetMap.set(key, t);
    }

    const itemsToCloud: TargetProgress[] = [];
    for (const item of newTargets) {
      if (!item || !item.id) continue;
      const key = `${item.studentId}_${item.targetType}_${item.term || ''}_${item.category || 'Hafalan'}`;
      const existing = targetMap.get(item.id) || targetMap.get(key);
      const enriched: TargetProgress = {
        ...(existing || {}),
        ...item,
        updatedAt: new Date().toISOString()
      };
      if (existing) {
        Object.assign(existing, enriched);
      } else {
        targets.push(enriched);
        targetMap.set(item.id, enriched);
        targetMap.set(key, enriched);
      }
      itemsToCloud.push(enriched);
    }

    setItem(STORAGE_KEYS.TARGETS, targets);
    syncCollectionToCloud('targets', itemsToCloud).catch(e =>
      console.warn('[Cloud Sync] Failed bulk syncing targets to cloud:', e)
    );
    this.notifyListeners();
  },
  deleteTarget(id: string): void {
    const list = (getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS) || []).filter(t => t && t.id !== id);
    setItem(STORAGE_KEYS.TARGETS, list);
    deleteDocFromCloud('targets', id);
    this.notifyListeners();
  },
  updateStudentTargetProgress(studentId: string, currentJuz: number): void {
    const targets = getItem<TargetProgress[]>(STORAGE_KEYS.TARGETS, INITIAL_TARGETS) || [];
    let hasChanges = false;
    targets.forEach(t => {
      if (t && t.studentId === studentId && (t.category === 'Hafalan' || !t.category)) {
        t.achievedJuz = currentJuz;
        t.currentAchievement = currentJuz;
        t.remainingJuz = Math.max(0, Number(((t.targetJuz || 0) - currentJuz).toFixed(1)));
        t.percentage = Math.min(100, Math.round((currentJuz / (t.targetJuz || 1)) * 100));
        t.status = t.percentage >= 70 ? 'on-track' : t.percentage >= 40 ? 'needs-attention' : 'behind';
        t.updatedAt = new Date().toISOString();
        hasChanges = true;
        syncDocToCloud('targets', t.id, t);
      }
    });
    if (hasChanges) {
      setItem(STORAGE_KEYS.TARGETS, targets);
      this.notifyListeners();
    }
  },
  generateDefaultTermTargets(): { count: number; message: string } {
    const students = this.getStudents();
    const classes = this.getClasses();
    const classMap = new Map<string, ClassItem>();
    classes.forEach(c => classMap.set(c.id, c));

    const terms: TermName[] = ['Term 1', 'Term 2', 'Term 3', 'Term 4'];
    const generated: TargetProgress[] = [];

    for (const std of students) {
      const cls = classMap.get(std.classId);
      const isLevel7 = cls ? cls.level === 7 : (std.entryYear === '2026' || (std.nis || '').startsWith('4321-26'));

      // 1. Target Hafalan untuk 4 Term (Semua Jenjang)
      for (const term of terms) {
        const stdHafalan = getStudentStandardTermTarget(std, term, 'Hafalan', classes);
        const evalHafalan = evaluateHafalanTerm(std.totalJuzHafal || 0, stdHafalan.targetNumber);
        
        generated.push({
          id: `tgt-hfl-${std.id}-${term.toLowerCase().replace(' ', '')}`,
          studentId: std.id,
          category: 'Hafalan',
          targetType: 'Term',
          term,
          academicYear: '2026/2027',
          period: `${term} (${term === 'Term 1' ? 'Juli - Sep' : term === 'Term 2' ? 'Okt - Des' : term === 'Term 3' ? 'Jan - Mar' : 'Apr - Jun'} 2026)`,
          targetJuz: stdHafalan.targetNumber,
          targetSuratAyat: stdHafalan.targetValue === 'Al-Kautsar : 3' ? 'Al-Kautsar : 3' : undefined,
          achievedJuz: std.totalJuzHafal || 0,
          currentAchievement: std.totalJuzHafal || 0,
          remainingJuz: evalHafalan.remainingJuz,
          percentage: evalHafalan.percentage,
          status: evalHafalan.status,
          deadline: stdHafalan.deadline,
          notes: stdHafalan.notes
        });
      }

      // 2. Target UMMI untuk 4 Term (Khusus Siswa Level 7 / yang mengikuti pembelajaran Ummi)
      if (isUmmiEnrolledStudent(std, classes)) {
        for (const term of terms) {
          const stdUmmi = getStudentStandardTermTarget(std, term, 'Ummi', classes);
          const evalUmmi = evaluateUmmiTerm(
            std.currentUmmiJilid || 'Jilid 1',
            std.currentUmmiPage || 1,
            stdUmmi.targetJilid || 'Jilid 1',
            stdUmmi.targetPage || 40
          );

          generated.push({
            id: `tgt-ummi-${std.id}-${term.toLowerCase().replace(' ', '')}`,
            studentId: std.id,
            category: 'Ummi',
            targetType: 'Term',
            term,
            academicYear: '2026/2027',
            period: `${term} (${term === 'Term 1' ? 'Juli - Sep' : term === 'Term 2' ? 'Okt - Des' : term === 'Term 3' ? 'Jan - Mar' : 'Apr - Jun'} 2026)`,
            targetJuz: 0,
            targetUmmiJilid: stdUmmi.targetJilid,
            targetUmmiPage: stdUmmi.targetPage,
            targetUmmiSuratAyat: isUmmiAlQuranLevel(stdUmmi.targetJilid) ? (stdUmmi.targetSuratAyat || 'Al-Baqarah : 1-141') : undefined,
            achievedUmmiJilid: std.currentUmmiJilid || 'Jilid 1',
            achievedUmmiPage: std.currentUmmiPage || 1,
            achievedUmmiSuratAyat: isUmmiAlQuranLevel(std.currentUmmiJilid) ? getStudentUmmiSurahAyah(std) : undefined,
            remainingJuz: 0,
            percentage: evalUmmi.percentage,
            status: evalUmmi.status,
            ummiStatus: evalUmmi.status,
            ummiPercentage: evalUmmi.percentage,
            deadline: stdUmmi.deadline,
            notes: `${stdUmmi.notes} (${evalUmmi.summary})`
          });
        }
      }
    }

    this.saveTargetsBulk(generated);
    return {
      count: generated.length,
      message: `Berhasil membuat & menyinkronkan ${generated.length} target term (Hafalan & Ummi) untuk ${students.length} santri!`
    };
  },

  // Notifications
  getNotifications(): NotificationItem[] {
    return getItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  },
  addNotification(notif: NotificationItem): void {
    const list = this.getNotifications();
    list.unshift(notif);
    setItem(STORAGE_KEYS.NOTIFICATIONS, list);
    syncDocToCloud('notifications', notif.id, notif);
  },
  markNotificationAsRead(id: string): void {
    const list = this.getNotifications();
    const n = list.find(x => x.id === id);
    if (n) {
      n.read = true;
      setItem(STORAGE_KEYS.NOTIFICATIONS, list);
      syncDocToCloud('notifications', n.id, n);
    }
  },

  // Learning Materials
  getMaterials(): LearningMaterial[] {
    const stored = getItem<LearningMaterial[]>(STORAGE_KEYS.MATERIALS, INITIAL_MATERIALS);
    try {
      const appliedVer = localStorage.getItem(STORAGE_KEYS.MATERIALS_CURRICULUM_VER);
      if (appliedVer !== CURRENT_MATERIALS_CURRICULUM_VER) {
        const customUserMaterials = Array.isArray(stored)
          ? stored.filter(m => m && !isBuiltinMaterialId(m.id))
          : [];
        const upgraded = [...INITIAL_MATERIALS, ...customUserMaterials];
        setItem(STORAGE_KEYS.MATERIALS, upgraded);
        localStorage.setItem(STORAGE_KEYS.MATERIALS_CURRICULUM_VER, CURRENT_MATERIALS_CURRICULUM_VER);
        return upgraded;
      }
    } catch {}
    return stored;
  },
  saveMaterial(mat: LearningMaterial): void {
    const list = this.getMaterials();
    const idx = list.findIndex(m => m.id === mat.id);
    if (idx >= 0) {
      list[idx] = mat;
    } else {
      list.push(mat);
    }
    setItem(STORAGE_KEYS.MATERIALS, list);
    syncDocToCloud('materials', mat.id, mat);
  },
  deleteMaterial(id: string): void {
    const list = this.getMaterials().filter(m => m.id !== id);
    setItem(STORAGE_KEYS.MATERIALS, list);
    deleteDocFromCloud('materials', id);
  },

  // Kalender Pendidikan (Kaldik) & Program Semester (Prosem)
  getAvailableKaldikYears(): string[] {
    const settings = this.getSettings();
    const activeSettingYear = normalizeAcademicYear(settings.academicYear || '2026/2027');
    const customYears = getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []);
    const map = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
    const mapYears = Object.values(map)
      .filter(Boolean)
      .map(d => normalizeAcademicYear(d.academicYear));

    const combined = Array.from(
      new Set([
        ...DEFAULT_KALDIK_ACADEMIC_YEARS,
        activeSettingYear,
        ...customYears.map(y => normalizeAcademicYear(y)),
        ...mapYears
      ])
    );

    return combined.sort((a, b) => {
      const ya = parseInt(a.split('/')[0], 10) || 0;
      const yb = parseInt(b.split('/')[0], 10) || 0;
      return ya - yb;
    });
  },
  addCustomKaldikYear(academicYearInput: string): string[] {
    const normYear = normalizeAcademicYear(academicYearInput);
    const customYears = getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []);
    if (!customYears.includes(normYear)) {
      const updated = [...customYears, normYear];
      setItem(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, updated);
      const map = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
      syncDocToCloud('app_settings', 'kaldik_by_year_config', {
        entries: map,
        customYears: updated,
        updatedAt: new Date().toISOString()
      });
      this.notifyListeners();
    }
    return this.getAvailableKaldikYears();
  },
  getKaldikData(category: KaldikCategory = 'tahfizh', academicYear?: string): KaldikData {
    const settings = this.getSettings();
    const targetYear = normalizeAcademicYear(academicYear || settings.academicYear || '2026/2027');
    const yearKey = `${category}_${academicYearToStorageSuffix(targetYear)}`;
    const map = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});

    let rawData: KaldikData | undefined = map[yearKey];

    // Check legacy single-key storage for matching academic year
    if (!rawData) {
      const legacyKey = category === 'reguler' ? STORAGE_KEYS.KALDIK_REGULER : STORAGE_KEYS.KALDIK;
      const legacyStr = localStorage.getItem(legacyKey);
      if (legacyStr) {
        try {
          const parsedLegacy = JSON.parse(legacyStr) as KaldikData;
          if (parsedLegacy && normalizeAcademicYear(parsedLegacy.academicYear) === targetYear) {
            if (category !== 'reguler' || (parsedLegacy.schemaVersion ?? 1) >= 2) {
              rawData = parsedLegacy;
            }
          }
        } catch {
          // ignore malformed legacy storage
        }
      }
    }

    // Auto-upgrade legacy Kaldik Reguler (pre-schemaVersion 2) to match official Kaldik Reguler format
    if (category === 'reguler' && rawData && (rawData.schemaVersion ?? 1) < 2) {
      rawData = undefined;
    }

    let modified = false;
    if (!rawData) {
      rawData = buildKaldikForAcademicYear(category, targetYear);
      modified = true;
    }

    const correctHeadmasterName = settings.headmasterName || 'Muh Saifuddin, S.Si.';
    const correctCoordinatorName =
      category === 'reguler'
        ? 'Muh. Yusrie Alfian, S.Ag'
        : settings.tahfizhCoordinator || 'Ustadz Muhammad Yusrie Alfian, S.Ag.';

    // Synchronize academic year label & category
    if (!rawData.category) {
      rawData.category = category;
      modified = true;
    }
    if (!rawData.academicYear || normalizeAcademicYear(rawData.academicYear) !== targetYear) {
      rawData.academicYear = formatAcademicYearLabel(targetYear);
      modified = true;
    }

    // Synchronize headmaster signature
    if (
      !rawData.signHeadmasterName ||
      rawData.signHeadmasterName.includes('Djauhari') ||
      rawData.signHeadmasterName.includes('Ridwan')
    ) {
      rawData.signHeadmasterName = correctHeadmasterName;
      modified = true;
    }
    if (!rawData.signHeadmasterTitle) {
      rawData.signHeadmasterTitle = 'Kepala SMP Islam Al Azhar 21';
      modified = true;
    }

    // Synchronize coordinator signature without overriding Reguler "Koordinator Al Qur'an"
    if (!rawData.signRoleTitle || rawData.signRoleTitle === 'Waka Kurikulum') {
      rawData.signRoleTitle = category === 'reguler' ? "Koordinator Al Qur'an" : 'Koordinator Tahfizh';
      modified = true;
    }
    if (!rawData.signCoordinatorName || rawData.signCoordinatorName.includes('Sri Lestari')) {
      rawData.signCoordinatorName = correctCoordinatorName;
      modified = true;
    }

    if (modified) {
      map[yearKey] = rawData;
      setItem(STORAGE_KEYS.KALDIK_BY_YEAR, map);
    }

    return rawData;
  },
  saveKaldikData(data: KaldikData, category?: KaldikCategory, academicYear?: string): void {
    const cat = category || data.category || 'tahfizh';
    const settings = this.getSettings();
    const targetYear = normalizeAcademicYear(academicYear || data.academicYear || settings.academicYear || '2026/2027');
    const yearKey = `${cat}_${academicYearToStorageSuffix(targetYear)}`;

    const updated: KaldikData = {
      ...data,
      category: cat,
      schemaVersion: 2,
      academicYear: data.academicYear?.includes(targetYear)
        ? data.academicYear
        : formatAcademicYearLabel(targetYear),
      updatedAt: new Date().toISOString()
    };

    const map = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
    map[yearKey] = updated;
    setItem(STORAGE_KEYS.KALDIK_BY_YEAR, map);

    // Keep legacy key in sync if editing the active academic year
    if (targetYear === normalizeAcademicYear(settings.academicYear || '2026/2027')) {
      const legacyKey = cat === 'reguler' ? STORAGE_KEYS.KALDIK_REGULER : STORAGE_KEYS.KALDIK;
      const legacyCloudDoc = cat === 'reguler' ? 'kaldik_reguler_config' : 'kaldik_config';
      setItem(legacyKey, updated);
      syncDocToCloud('app_settings', legacyCloudDoc, updated);
    }

    syncDocToCloud('app_settings', 'kaldik_by_year_config', {
      entries: map,
      customYears: getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []),
      updatedAt: updated.updatedAt
    });
    this.notifyListeners();
  },
  resetKaldikData(category: KaldikCategory = 'tahfizh', academicYear?: string): KaldikData {
    const settings = this.getSettings();
    const targetYear = normalizeAcademicYear(academicYear || settings.academicYear || '2026/2027');
    const fresh = buildKaldikForAcademicYear(category, targetYear);
    fresh.updatedAt = new Date().toISOString();

    const yearKey = `${category}_${academicYearToStorageSuffix(targetYear)}`;
    const map = getItem<Record<string, KaldikData>>(STORAGE_KEYS.KALDIK_BY_YEAR, {});
    map[yearKey] = fresh;
    setItem(STORAGE_KEYS.KALDIK_BY_YEAR, map);

    if (targetYear === normalizeAcademicYear(settings.academicYear || '2026/2027')) {
      const legacyKey = category === 'reguler' ? STORAGE_KEYS.KALDIK_REGULER : STORAGE_KEYS.KALDIK;
      const legacyCloudDoc = category === 'reguler' ? 'kaldik_reguler_config' : 'kaldik_config';
      setItem(legacyKey, fresh);
      syncDocToCloud('app_settings', legacyCloudDoc, fresh);
    }

    syncDocToCloud('app_settings', 'kaldik_by_year_config', {
      entries: map,
      customYears: getItem<string[]>(STORAGE_KEYS.KALDIK_CUSTOM_YEARS, []),
      updatedAt: fresh.updatedAt
    });
    this.notifyListeners();
    return fresh;
  },

  getProsemSheets(): ProsemSheet[] {
    const deletedSet = getDeletedIdsSet();
    const prosemDeletedSet = getProsemDeletedIdsSet();
    const hasSavedProsem = localStorage.getItem(STORAGE_KEYS.PROSEM) !== null;
    const raw = getItem<ProsemSheet[]>(STORAGE_KEYS.PROSEM, INITIAL_PROSEM_SHEETS)
      .filter(s => {
        if (!s || !s.id) return false;
        const id = String(s.id);
        return !deletedSet.has(id) && !prosemDeletedSet.has(id);
      });
    const list = raw.length > 0 ? raw : (hasSavedProsem ? [] : INITIAL_PROSEM_SHEETS);
    let modified = false;
    const enriched = list.map((s, idx) => {
      let hName = s.halaqahName;
      let hId = s.halaqahId;
      let mName = s.musyrifName;
      let mId = s.musyrifId;
      let sTitle = s.signMusyrifTitle || 'Guru / Musyrif Halaqah';
      let sName = s.signMusyrifName || (mName ? `(${mName})` : '(Ustadz / Ustadzah)');

      if (hName === undefined) {
        modified = true;
        if (idx === 0 || s.id.includes('sem1-jilid1')) {
          hId = 'hlq-1';
          hName = 'Halaqah 1 (Umar bin Khattab)';
          mId = 't-1';
          mName = 'Ustadz Ahmad Fauzan, Lc.';
          sName = '(Ustadz Ahmad Fauzan, Lc.)';
        } else if (idx === 1 || s.id.includes('sem2-jilid2')) {
          hId = 'hlq-2';
          hName = 'Halaqah 2 (Abu Bakar)';
          mId = 't-2';
          mName = 'Ustadz Ridwan Kamil, S.Pd.I';
          sName = '(Ustadz Ridwan Kamil, S.Pd.I)';
        } else {
          hId = 'hlq-1';
          hName = 'Halaqah 1';
          mName = 'Ustadz / Musyrif';
        }
      }

      return {
        ...s,
        halaqahId: hId || s.halaqahId,
        halaqahName: hName || s.halaqahName,
        musyrifId: mId || s.musyrifId,
        musyrifName: mName || s.musyrifName,
        signMusyrifTitle: sTitle,
        signMusyrifName: sName
      };
    });

    if (modified) {
      setItem(STORAGE_KEYS.PROSEM, enriched);
    }
    return enriched;
  },
  async saveProsemSheetsAsync(
    sheets: ProsemSheet[]
  ): Promise<{ success: boolean; cloudSynced: boolean; error?: string; isQuotaExceeded?: boolean }> {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const stampedSheets = sheets.map(s => ({
      ...s,
      updatedAt: nowIso,
      _updatedAt: nowMs
    }));
    const savedIds = stampedSheets.map(s => String(s.id));
    unmarkDeletedIds(savedIds);
    const { set: deletedAfterUnmark, changed: deletedChanged } = removeProsemDeletedIds(savedIds);
    addProsemPendingIds(savedIds);
    setItem(STORAGE_KEYS.PROSEM, stampedSheets);
    this.notifyListeners();

    const colRes = await syncCollectionToCloud('prosem_sheets', stampedSheets, false);
    if (colRes.ok) {
      removeProsemPendingIds(savedIds);
      if (deletedChanged) {
        await syncProsemConfigMeta(Array.from(deletedAfterUnmark));
      }
      return { success: true, cloudSynced: true };
    }
    return {
      success: true,
      cloudSynced: false,
      error: colRes.error,
      isQuotaExceeded: colRes.isQuota
    };
  },
  saveProsemSheets(sheets: ProsemSheet[]): void {
    void this.saveProsemSheetsAsync(sheets);
  },
  async saveProsemSheetAsync(
    sheet: ProsemSheet
  ): Promise<{ success: boolean; cloudSynced: boolean; error?: string; isQuotaExceeded?: boolean }> {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const sheets = this.getProsemSheets();
    const idx = sheets.findIndex(s => s.id === sheet.id);
    const updatedSheet: ProsemSheet = {
      ...sheet,
      updatedAt: nowIso,
      _updatedAt: nowMs
    };
    const nextSheets = [...sheets];
    if (idx >= 0) {
      nextSheets[idx] = updatedSheet;
    } else {
      nextSheets.push(updatedSheet);
    }
    const idStr = String(updatedSheet.id);
    unmarkDeletedIds([idStr]);
    const { set: deletedAfterUnmark, changed: deletedChanged } = removeProsemDeletedIds([idStr]);
    addProsemPendingIds([idStr]);
    setItem(STORAGE_KEYS.PROSEM, nextSheets);
    this.notifyListeners();

    const docRes = await syncDocToCloud('prosem_sheets', idStr, updatedSheet, false);
    if (docRes.ok) {
      removeProsemPendingIds([idStr]);
      if (deletedChanged) {
        await syncProsemConfigMeta(Array.from(deletedAfterUnmark));
      }
      return { success: true, cloudSynced: true };
    }
    return {
      success: true,
      cloudSynced: false,
      error: docRes.error,
      isQuotaExceeded: docRes.isQuota
    };
  },
  saveProsemSheet(sheet: ProsemSheet): void {
    void this.saveProsemSheetAsync(sheet);
  },
  async deleteProsemSheetAsync(
    sheetId: string
  ): Promise<{ success: boolean; cloudSynced: boolean; error?: string; isQuotaExceeded?: boolean }> {
    const idStr = String(sheetId).trim();
    if (!idStr) {
      return { success: false, cloudSynced: false, error: 'ID lembar Prosem tidak valid.' };
    }

    // 1. Save local backup before deletion so user can undo/restore if deleted accidentally
    const currentSheets = this.getProsemSheets();
    const targetSheet = currentSheets.find(s => String(s.id) === idStr);
    if (targetSheet) {
      addProsemTrashEntry(targetSheet);
    }

    // 2. Mark tombstone locally & clear any pending offline write for this ID
    markDeletedId(idStr);
    const updatedDeletedSet = addProsemDeletedId(idStr);
    removeProsemPendingIds([idStr]);

    const nextSheets = currentSheets.filter(s => String(s.id) !== idStr);
    setItem(STORAGE_KEYS.PROSEM, nextSheets);
    this.notifyListeners();

    // 2. Delete direct document path prosem_sheets/{id}
    const delRes = await deleteDocFromCloud('prosem_sheets', idStr);
    if (!delRes.ok) {
      return {
        success: false,
        cloudSynced: false,
        error: delRes.error,
        isQuotaExceeded: delRes.isQuota
      };
    }

    // 3. Also delete any legacy document in prosem_sheets whose field `id` equals idStr (if doc ID differed)
    try {
      if (!checkQuotaExceeded()) {
        const dupSnap = await getDocs(query(collection(db, 'prosem_sheets'), where('id', '==', idStr)));
        for (const d of dupSnap.docs) {
          if (d.id !== idStr) {
            await deleteDocFromCloud('prosem_sheets', d.id);
          }
        }
      }
    } catch (qErr) {
      console.warn('[Cloud Sync] Prosem duplicate cleanup warning:', qErr);
    }

    // 4. Await metadata tombstone sync (and purge any legacy sheets array inside app_settings/prosem_config)
    const metaRes = await syncProsemConfigMeta(Array.from(updatedDeletedSet));
    if (!metaRes.ok) {
      return {
        success: false,
        cloudSynced: false,
        error: metaRes.error || 'Gagal memperbarui status hapus pada metadata database.',
        isQuotaExceeded: metaRes.isQuota
      };
    }

    return { success: true, cloudSynced: true };
  },
  async resetProsemSheetsAsync(): Promise<{
    sheets: ProsemSheet[];
    cloudSynced: boolean;
    error?: string;
    isQuotaExceeded?: boolean;
  }> {
    const existing = this.getProsemSheets();
    const initialIds = new Set(INITIAL_PROSEM_SHEETS.map(s => String(s.id)));
    const idsToDelete = new Set<string>();
    existing.forEach(s => {
      if (!initialIds.has(String(s.id))) idsToDelete.add(String(s.id));
    });

    // Also inspect Firestore prosem_sheets so orphaned custom docs are deleted cleanly on reset
    try {
      if (!checkQuotaExceeded()) {
        const cloudSnap = await getDocs(collection(db, 'prosem_sheets'));
        cloudSnap.forEach(d => {
          const item = d.data() as ProsemSheet;
          const logicalId = String(item?.id || d.id);
          if (!initialIds.has(d.id) || !initialIds.has(logicalId)) {
            idsToDelete.add(d.id);
          }
        });
      }
    } catch (err) {
      console.warn('[Cloud Sync] Prosem reset scan warning:', err);
    }

    const customIds = Array.from(idsToDelete);
    customIds.forEach(id => {
      markDeletedId(id);
      addProsemDeletedId(id);
    });
    removeProsemPendingIds(customIds);

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const fresh = (JSON.parse(JSON.stringify(INITIAL_PROSEM_SHEETS)) as ProsemSheet[]).map(s => ({
      ...s,
      updatedAt: nowIso,
      _updatedAt: nowMs
    }));
    const freshIds = fresh.map(s => String(s.id));
    unmarkDeletedIds(freshIds);
    const { set: deletedAfterUnmark } = removeProsemDeletedIds(freshIds);
    addProsemPendingIds(freshIds);
    setItem(STORAGE_KEYS.PROSEM, fresh);
    this.notifyListeners();

    for (const cid of customIds) {
      await deleteDocFromCloud('prosem_sheets', cid);
    }
    const colRes = await syncCollectionToCloud('prosem_sheets', fresh, false);
    if (colRes.ok) {
      removeProsemPendingIds(freshIds);
      const metaRes = await syncProsemConfigMeta(Array.from(deletedAfterUnmark));
      return {
        sheets: fresh,
        cloudSynced: metaRes.ok,
        error: metaRes.error,
        isQuotaExceeded: metaRes.isQuota
      };
    }
    return {
      sheets: fresh,
      cloudSynced: false,
      error: colRes.error,
      isQuotaExceeded: colRes.isQuota
    };
  },
  getProsemRecoveryInfo(): {
    missingStandardCount: number;
    trashCount: number;
    tombstoneCount: number;
    totalRecoverableEstimate: number;
  } {
    const currentIds = new Set(this.getProsemSheets().map(s => String(s.id)));
    const missingStandardCount = INITIAL_PROSEM_SHEETS.filter(s => !currentIds.has(String(s.id))).length;
    const trashCount = getProsemTrashEntries().filter(entry => !currentIds.has(String(entry.sheet.id))).length;
    const tombstoneCount = getProsemDeletedIdsSet().size;
    return {
      missingStandardCount,
      trashCount,
      tombstoneCount,
      totalRecoverableEstimate: Math.max(missingStandardCount + trashCount, tombstoneCount > 0 ? 1 : 0)
    };
  },
  async restoreDeletedProsemAsync(): Promise<{
    sheets: ProsemSheet[];
    restoredCount: number;
    recoveredFromCloudOrTrashCount: number;
    restoredStandardCount: number;
    clearedTombstonesCount: number;
    cloudSynced: boolean;
    error?: string;
    isQuotaExceeded?: boolean;
  }> {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const currentSheets = this.getProsemSheets();
    const restoredMap = new Map<string, ProsemSheet>();
    currentSheets.forEach(s => {
      if (s && s.id) restoredMap.set(String(s.id), s);
    });

    const oldProsemDeleted = getProsemDeletedIdsSet();
    const idsToUnmark = new Set<string>(Array.from(oldProsemDeleted));

    // Candidate maps ordered by priority (Firestore > Legacy config > Local trash > Standard template)
    const cloudCandidates = new Map<string, ProsemSheet>();
    const legacyCandidates = new Map<string, ProsemSheet>();
    const trashCandidates = new Map<string, ProsemSheet>();

    if (!checkQuotaExceeded()) {
      try {
        const configSnap = await getDoc(doc(db, 'app_settings', 'prosem_config'));
        if (configSnap.exists()) {
          const cfg = configSnap.data() as { deletedIds?: string[]; sheets?: ProsemSheet[] };
          if (Array.isArray(cfg?.deletedIds)) {
            cfg.deletedIds.forEach(rawId => {
              if (rawId) idsToUnmark.add(String(rawId));
            });
          }
          if (Array.isArray(cfg?.sheets)) {
            cfg.sheets.forEach(ls => {
              if (!ls || !ls.id) return;
              const idStr = String(ls.id);
              legacyCandidates.set(idStr, { ...ls, id: idStr });
            });
          }
        }
      } catch (err) {
        console.warn('[Cloud Sync] Prosem restore config check warning:', err);
      }

      try {
        const colSnap = await getDocs(collection(db, 'prosem_sheets'));
        colSnap.forEach(d => {
          const item = d.data() as ProsemSheet;
          if (!item) return;
          const logicalId = String(item.id || d.id);
          const existing = cloudCandidates.get(logicalId);
          const ts = item._updatedAt || (item.updatedAt ? Date.parse(item.updatedAt) || 0 : 0);
          if (!existing || ts >= (existing._updatedAt || 0)) {
            cloudCandidates.set(logicalId, { ...item, id: logicalId, _updatedAt: ts });
          }
        });
      } catch (err) {
        console.warn('[Cloud Sync] Prosem restore collection scan warning:', err);
      }
    }

    getProsemTrashEntries().forEach(entry => {
      if (!entry?.sheet?.id) return;
      const idStr = String(entry.sheet.id);
      if (!trashCandidates.has(idStr)) {
        trashCandidates.set(idStr, { ...entry.sheet, id: idStr });
      }
    });

    const toRestore: ProsemSheet[] = [];
    let recoveredFromCloudOrTrashCount = 0;
    let restoredStandardCount = 0;

    const addIfMissing = (sheet: ProsemSheet, source: 'cloud_or_trash' | 'standard') => {
      const idStr = String(sheet.id);
      idsToUnmark.add(idStr);
      if (restoredMap.has(idStr)) return;
      const stamped: ProsemSheet = {
        ...sheet,
        id: idStr,
        updatedAt: nowIso,
        _updatedAt: nowMs
      };
      restoredMap.set(idStr, stamped);
      toRestore.push(stamped);
      if (source === 'cloud_or_trash') {
        recoveredFromCloudOrTrashCount += 1;
      } else {
        restoredStandardCount += 1;
      }
    };

    // Priority 1: Live Firestore docs that may have been hidden by tombstones
    cloudCandidates.forEach(s => addIfMissing(s, 'cloud_or_trash'));
    // Priority 2: Legacy array inside app_settings/prosem_config
    legacyCandidates.forEach(s => addIfMissing(s, 'cloud_or_trash'));
    // Priority 3: Local soft-backup trash
    trashCandidates.forEach(s => addIfMissing(s, 'cloud_or_trash'));
    // Priority 4: Canonical standard templates (non-destructive: only adds missing IDs)
    const freshDefaults = JSON.parse(JSON.stringify(INITIAL_PROSEM_SHEETS)) as ProsemSheet[];
    freshDefaults.forEach(s => addIfMissing(s, 'standard'));

    const allUnmarkIds = Array.from(idsToUnmark);
    unmarkDeletedIds(allUnmarkIds);
    saveIdSetToStorage(STORAGE_KEYS.PROSEM_DELETED_IDS, new Set());
    removeProsemTrashByIds(toRestore.map(s => String(s.id)));

    const restoredIds = toRestore.map(s => String(s.id));
    if (restoredIds.length > 0) {
      addProsemPendingIds(restoredIds);
    }

    const nextSheets = Array.from(restoredMap.values());
    setItem(STORAGE_KEYS.PROSEM, nextSheets);
    this.notifyListeners();

    let pushError: string | undefined;
    let isQuota = false;
    let cloudOk = true;

    if (toRestore.length > 0) {
      const colRes = await syncCollectionToCloud('prosem_sheets', toRestore, false);
      if (colRes.ok) {
        removeProsemPendingIds(restoredIds);
      } else {
        cloudOk = false;
        pushError = colRes.error;
        isQuota = Boolean(colRes.isQuota);
      }
    }

    if (cloudOk) {
      const metaRes = await syncProsemConfigMeta([]);
      if (!metaRes.ok) {
        cloudOk = false;
        pushError = metaRes.error;
        isQuota = Boolean(metaRes.isQuota);
      }
    }

    return {
      sheets: nextSheets,
      restoredCount: toRestore.length,
      recoveredFromCloudOrTrashCount,
      restoredStandardCount,
      clearedTombstonesCount: idsToUnmark.size,
      cloudSynced: cloudOk,
      error: pushError,
      isQuotaExceeded: isQuota
    };
  },
  resetProsemSheets(): ProsemSheet[] {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const fresh = (JSON.parse(JSON.stringify(INITIAL_PROSEM_SHEETS)) as ProsemSheet[]).map(s => ({
      ...s,
      updatedAt: nowIso,
      _updatedAt: nowMs
    }));
    const freshIds = fresh.map(s => String(s.id));
    unmarkDeletedIds(freshIds);
    removeProsemDeletedIds(freshIds);
    this.saveProsemSheets(fresh);
    return fresh;
  },

  // Violations & Kedisiplinan
  getViolations(): TahfizhViolation[] {
    const deletedSet = getDeletedIdsSet();
    return getItem(STORAGE_KEYS.VIOLATIONS, INITIAL_VIOLATIONS).filter(
      v => v && v.id && !deletedSet.has(String(v.id))
    );
  },

  getViolationsByStudent(studentId: string): TahfizhViolation[] {
    return this.getViolations().filter(v => v.studentId === studentId);
  },

  addViolation(violation: Omit<TahfizhViolation, 'id'> | TahfizhViolation): TahfizhViolation {
    const violations = this.getViolations();
    const newViolation: TahfizhViolation = {
      ...violation,
      id: 'id' in violation && violation.id ? violation.id : `vio-${Date.now()}`
    };
    violations.unshift(newViolation);
    setItem(STORAGE_KEYS.VIOLATIONS, violations);
    syncDocToCloud('violations', newViolation.id, newViolation);
    this.notifyListeners();
    return newViolation;
  },

  updateViolation(violation: TahfizhViolation): void {
    const violations = this.getViolations();
    const idx = violations.findIndex(v => v.id === violation.id);
    if (idx >= 0) {
      violations[idx] = violation;
      setItem(STORAGE_KEYS.VIOLATIONS, violations);
      syncDocToCloud('violations', violation.id, violation);
      this.notifyListeners();
    }
  },

  deleteViolation(id: string): void {
    markDeletedId(id);
    const violations = this.getViolations().filter(v => v.id !== id);
    setItem(STORAGE_KEYS.VIOLATIONS, violations);
    deleteDocFromCloud('violations', id);
    this.notifyListeners();
  },

  exportViolationsToCSV(): string {
    const violations = this.getViolations();
    const students = this.getStudents();
    const teachers = this.getTeachers();

    const headers = ['Tanggal', 'NIS', 'Nama Siswa', 'Jenis Pelanggaran', 'Poin', 'Detail/Kronologi', 'Tindakan Pembinaan', 'Status', 'Guru Pencatat', 'Catatan'];
    const rows = violations.map(v => {
      const std = students.find(s => s.id === v.studentId);
      const tch = teachers.find(t => t.id === v.teacherId)?.name || '-';
      return [
        `"${v.date}"`,
        `"${std?.nis || '-'}"`,
        `"${std?.name || '-'}"`,
        `"${v.typeName}"`,
        v.point,
        `"${(v.details || '').replace(/"/g, '""')}"`,
        `"${(v.actionTaken || '').replace(/"/g, '""')}"`,
        `"${v.status}"`,
        `"${tch}"`,
        `"${(v.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  },

  // Matrikulasi Iqro
  getMatrikulasiStudents(): MatrikulasiStudent[] {
    const deletedSet = getDeletedIdsSet();
    if (localStorage.getItem(STORAGE_KEYS.MATRIKULASI_STUDENTS) === null) {
      const seeded = INITIAL_MATRIKULASI_STUDENTS.filter(s => s && s.id && !deletedSet.has(String(s.id)));
      setItem(STORAGE_KEYS.MATRIKULASI_STUDENTS, seeded);
      return seeded;
    }
    const list = getItem<MatrikulasiStudent[]>(STORAGE_KEYS.MATRIKULASI_STUDENTS, []);
    return (list || []).filter(s => s && s.id && !deletedSet.has(String(s.id)));
  },

  saveMatrikulasiStudents(list: MatrikulasiStudent[]): void {
    setItem(STORAGE_KEYS.MATRIKULASI_STUDENTS, list);
    syncCollectionToCloud('matrikulasi_students', list);
    this.notifyListeners();
  },

  addMatrikulasiStudent(item: Omit<MatrikulasiStudent, 'id'> | MatrikulasiStudent): MatrikulasiStudent {
    const list = this.getMatrikulasiStudents();
    const newStudent: MatrikulasiStudent = {
      ...item,
      id: 'id' in item && item.id ? item.id : `mat-std-${Date.now()}`
    };
    list.unshift(newStudent);
    this.saveMatrikulasiStudents(list);
    return newStudent;
  },

  updateMatrikulasiStudent(item: MatrikulasiStudent): void {
    const list = this.getMatrikulasiStudents();
    const idx = list.findIndex(s => s.id === item.id);
    if (idx >= 0) {
      list[idx] = item;
      this.saveMatrikulasiStudents(list);
    }
  },

  deleteMatrikulasiStudent(id: string): void {
    markDeletedId(id);
    const list = this.getMatrikulasiStudents().filter(s => s.id !== id);
    setItem(STORAGE_KEYS.MATRIKULASI_STUDENTS, list);
    deleteDocFromCloud('matrikulasi_students', id);
    this.notifyListeners();
  },

  getMatrikulasiRecords(): MatrikulasiRecord[] {
    const deletedSet = getDeletedIdsSet();
    if (localStorage.getItem(STORAGE_KEYS.MATRIKULASI_RECORDS) === null) {
      const seeded = INITIAL_MATRIKULASI_RECORDS.filter(r => r && r.id && !deletedSet.has(String(r.id)));
      setItem(STORAGE_KEYS.MATRIKULASI_RECORDS, seeded);
      return seeded;
    }
    const list = getItem<MatrikulasiRecord[]>(STORAGE_KEYS.MATRIKULASI_RECORDS, []);
    return (list || []).filter(r => r && r.id && !deletedSet.has(String(r.id)));
  },

  saveMatrikulasiRecords(list: MatrikulasiRecord[]): void {
    setItem(STORAGE_KEYS.MATRIKULASI_RECORDS, list);
    syncCollectionToCloud('matrikulasi_records', list);
    this.notifyListeners();
  },

  addMatrikulasiRecord(record: Omit<MatrikulasiRecord, 'id'> | MatrikulasiRecord): MatrikulasiRecord {
    const list = this.getMatrikulasiRecords();
    const newRec: MatrikulasiRecord = {
      ...record,
      id: 'id' in record && record.id ? record.id : `mat-rec-${Date.now()}`
    };
    list.unshift(newRec);
    this.saveMatrikulasiRecords(list);

    const matStudents = this.getMatrikulasiStudents();
    const targetMatStudent = matStudents.find(ms => ms.id === newRec.matrikulasiStudentId || ms.studentId === newRec.studentId);
    if (targetMatStudent) {
      targetMatStudent.currentIqroJilid = newRec.jilid;
      targetMatStudent.currentIqroPage = newRec.page;
      this.updateMatrikulasiStudent(targetMatStudent);
    }

    return newRec;
  },

  updateMatrikulasiRecord(record: MatrikulasiRecord): void {
    const list = this.getMatrikulasiRecords();
    const idx = list.findIndex(r => r.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
      this.saveMatrikulasiRecords(list);
    }
  },

  deleteMatrikulasiRecord(id: string): void {
    markDeletedId(id);
    const allRecords = this.getMatrikulasiRecords();
    const deletedRecord = allRecords.find(r => r.id === id);
    const list = allRecords.filter(r => r.id !== id);
    setItem(STORAGE_KEYS.MATRIKULASI_RECORDS, list);
    deleteDocFromCloud('matrikulasi_records', id);

    if (deletedRecord) {
      const matStudents = this.getMatrikulasiStudents();
      const targetMatStudent = matStudents.find(
        ms => ms.id === deletedRecord.matrikulasiStudentId || ms.studentId === deletedRecord.studentId
      );
      if (targetMatStudent) {
        const remaining = list
          .filter(r => r.matrikulasiStudentId === targetMatStudent.id || r.studentId === targetMatStudent.studentId)
          .sort(compareRecordsDesc);
        if (remaining.length > 0) {
          targetMatStudent.currentIqroJilid = remaining[0].jilid;
          targetMatStudent.currentIqroPage = remaining[0].page;
          this.updateMatrikulasiStudent(targetMatStudent);
        }
      }
    }
    this.notifyListeners();
  },

  exportMatrikulasiToCSV(): string {
    const records = this.getMatrikulasiRecords();
    const students = this.getStudents();
    const teachers = this.getTeachers();
    const classes = this.getClasses();

    const headers = [
      'Tanggal',
      'Hari',
      'NIS',
      'Nama Santri',
      'Kelas',
      'Jilid Iqro',
      'Halaman',
      'Fokus Materi',
      'Nilai (0-100)',
      'Keterangan (Lulus/Ulang)',
      'Guru Pembimbing',
      'Catatan Evaluasi'
    ];

    const rows = records.map(r => {
      const std = students.find(s => s.id === r.studentId);
      const cls = classes.find(c => c.id === std?.classId)?.name || '-';
      const tch = teachers.find(t => t.id === r.teacherId)?.name || '-';
      return [
        `"${r.date}"`,
        `"${r.day}"`,
        `"${std?.nis || '-'}"`,
        `"${std?.name || '-'}"`,
        `"${cls}"`,
        `"${r.jilid}"`,
        r.page,
        `"${(r.materialFocus || '').replace(/"/g, '""')}"`,
        r.score,
        `"${r.status}"`,
        `"${tch}"`,
        `"${(r.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  },

  // Exam Submissions (Ujian Kenaikan Jilid UMMI, Ujian Munaqosyah, Ujian Juziyyah)
  getExamSubmissions(): ExamSubmission[] {
    const deletedSet = getDeletedIdsSet();
    const raw = localStorage.getItem(STORAGE_KEYS.EXAM_SUBMISSIONS);
    if (raw === null) {
      const students = this.getStudents();
      const classes = this.getClasses();
      const teachers = this.getTeachers();
      const g7Students = students.filter(s => {
        const cls = classes.find(c => c.id === s.classId);
        return cls ? String(cls.name).startsWith('7') : true;
      });
      const sampleS1 = g7Students[0] || students[0];
      const sampleS2 = g7Students[1] || students[1] || sampleS1;
      const sampleS3 = students[2] || sampleS1;
      const cls1 = classes.find(c => c.id === sampleS1?.classId)?.name || '7A';
      const cls2 = classes.find(c => c.id === sampleS2?.classId)?.name || '7A';
      const cls3 = classes.find(c => c.id === sampleS3?.classId)?.name || '8A';
      const musyrif = teachers[0];

      const initialExams: ExamSubmission[] = sampleS1 ? [
        {
          id: 'exm-kenaikan-1',
          category: 'kenaikan_jilid',
          submissionDate: '2026-09-25',
          proposedDateText: 'Senin, 28 September 2026',
          teacherId: musyrif?.id || 't-1',
          teacherName: musyrif?.name || 'Ustadz Ahmad Fauzan, Lc.',
          halaqahName: 'Halaqah 1',
          participants: [
            {
              studentId: sampleS1.id,
              studentName: sampleS1.name,
              studentNis: sampleS1.nis,
              classId: sampleS1.classId,
              className: cls1,
              jilidOrJuz: sampleS1.currentUmmiJilid && sampleS1.currentUmmiJilid !== '-' ? sampleS1.currentUmmiJilid : 'Jilid 2',
              promotedToJilid: 'Jilid 3',
              parentName: sampleS1.parentName,
              parentPhone: sampleS1.parentPhone,
              resultStatus: 'Lulus',
              scoreDetails: { aspect1: 92, aspect2: 90, aspect3: 94 },
              score: 92,
              gradeLetter: 'A',
              predicate: 'MUMTAZ (Istimewa)',
              examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
              examinerNotes: 'Bacaan tartil, makhraj dan sifat huruf sangat baik, siap naik ke jilid berikutnya.',
              certificateNumber: '001/SYH-UMMI/SMPIA21/X/2026',
              evaluatedAt: '2026-10-01'
            },
            ...(sampleS2 && sampleS2.id !== sampleS1.id ? [{
              studentId: sampleS2.id,
              studentName: sampleS2.name,
              studentNis: sampleS2.nis,
              classId: sampleS2.classId,
              className: cls2,
              jilidOrJuz: sampleS2.currentUmmiJilid && sampleS2.currentUmmiJilid !== '-' ? sampleS2.currentUmmiJilid : 'Jilid 2',
              promotedToJilid: 'Jilid 3',
              parentName: sampleS2.parentName,
              parentPhone: sampleS2.parentPhone,
              resultStatus: 'Lulus' as const,
              scoreDetails: { aspect1: 88, aspect2: 86, aspect3: 87 },
              score: 87,
              gradeLetter: 'A-',
              predicate: 'JAYYID JIDDAN (Sangat Baik)',
              examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
              examinerNotes: 'Kelancaran dan mizan stabil, pertahankan ketepatan panjang pendek mad.',
              certificateNumber: '002/SYH-UMMI/SMPIA21/X/2026',
              evaluatedAt: '2026-10-01'
            }] : [])
          ],
          status: 'Terjadwal',
          scheduledDay: 'Kamis',
          scheduledDate: '2026-10-01',
          scheduledTime: '07.30 - 09.00 WIB',
          scheduledRoom: 'Masjid Lt. 1 SMPI Al Azhar 21',
          examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorNotes: 'Mohon membawa buku Ummi dan kartu prestasi.',
          createdAt: '2026-09-25T08:00:00.000Z',
          _updatedAt: Date.now()
        },
        {
          id: 'exm-munaqosyah-1',
          category: 'munaqosyah',
          submissionDate: '2026-09-26',
          proposedDateText: 'Rabu, 30 September 2026',
          teacherId: musyrif?.id || 't-1',
          teacherName: musyrif?.name || 'Ustadz Ahmad Fauzan, Lc.',
          halaqahName: 'Halaqah Munaqosyah',
          participants: [
            {
              studentId: sampleS1.id,
              studentName: sampleS1.name,
              studentNis: sampleS1.nis,
              classId: sampleS1.classId,
              className: cls1,
              jilidOrJuz: 'Munaqosyah Tartil Al-Qur\'an (Gharib & Tajwid)',
              parentName: sampleS1.parentName,
              parentPhone: sampleS1.parentPhone,
              resultStatus: 'Lulus',
              scoreDetails: { aspect1: 93, aspect2: 91, aspect3: 90, aspect4: 94 },
              score: 92,
              gradeLetter: 'A',
              predicate: 'MUMTAZ (Istimewa)',
              examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
              examinerNotes: 'Penguasaan Gharibul Qur\'an dan penguraian hukum tajwid sangat baik dan lancar.',
              certificateNumber: '001/SYH-MNQ/SMPIA21/X/2026',
              evaluatedAt: '2026-10-03'
            }
          ],
          status: 'Terjadwal',
          scheduledDay: 'Sabtu',
          scheduledDate: '2026-10-03',
          scheduledTime: '08.00 - 11.00 WIB',
          scheduledRoom: 'Aula Utama SMPI Al Azhar 21',
          examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorNotes: 'Ujian Munaqosyah Metode Ummi (Tartil, Fashahah, Gharib, Tajwid).',
          createdAt: '2026-09-26T08:00:00.000Z',
          _updatedAt: Date.now()
        },
        {
          id: 'exm-juziyyah-1',
          category: 'juziyyah',
          submissionDate: '2026-09-26',
          proposedDateText: 'Kamis, 1 Oktober 2026',
          teacherId: musyrif?.id || 't-1',
          teacherName: musyrif?.name || 'Ustadz Ahmad Fauzan, Lc.',
          halaqahName: 'Halaqah Tahfizh',
          participants: [
            {
              studentId: (sampleS3 || sampleS1).id,
              studentName: (sampleS3 || sampleS1).name,
              studentNis: (sampleS3 || sampleS1).nis,
              classId: (sampleS3 || sampleS1).classId,
              className: cls3,
              jilidOrJuz: 'Juz 30 (Sekali Duduk)',
              parentName: (sampleS3 || sampleS1).parentName,
              parentPhone: (sampleS3 || sampleS1).parentPhone,
              resultStatus: 'Lulus',
              scoreDetails: { aspect1: 95, aspect2: 92, aspect3: 93, aspect4: 96 },
              score: 94,
              gradeLetter: 'A',
              predicate: 'MUMTAZ (Istimewa)',
              examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
              examinerNotes: 'Alhamdulillah tasmi\' Juz 30 sekali duduk lancar, mutqin, dan makhraj terjaga.',
              certificateNumber: '001/SYH-JZY/SMPIA21/X/2026',
              evaluatedAt: '2026-10-02'
            }
          ],
          status: 'Terjadwal',
          scheduledDay: 'Jumat',
          scheduledDate: '2026-10-02',
          scheduledTime: '07.30 - 09.30 WIB',
          scheduledRoom: 'Serambi Utama Masjid Al Azhar 21',
          examinerName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorName: 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
          coordinatorNotes: 'Tasmi\' Ujian Juziyyah 1 Juz sekali duduk.',
          createdAt: '2026-09-26T09:00:00.000Z',
          _updatedAt: Date.now()
        }
      ] : [];

      const filteredInitial = initialExams.filter(x => !deletedSet.has(x.id));
      setItem(STORAGE_KEYS.EXAM_SUBMISSIONS, filteredInitial);
      return filteredInitial;
    }

    const list = getItem<ExamSubmission[]>(STORAGE_KEYS.EXAM_SUBMISSIONS, []);
    let changed = false;
    const enriched = (list || [])
      .filter(item => item && item.id && !deletedSet.has(String(item.id)))
      .map(item => {
        if (
          (item.id === 'exm-kenaikan-1' || item.id === 'exm-munaqosyah-1' || item.id === 'exm-juziyyah-1') &&
          item.participants.length > 0 &&
          item.participants.every(p => p.score === undefined)
        ) {
          changed = true;
          return {
            ...item,
            participants: item.participants.map((p, idx) => {
              if (item.category === 'kenaikan_jilid') {
                return {
                  ...p,
                  promotedToJilid: p.promotedToJilid || 'Jilid 3',
                  resultStatus: 'Lulus' as const,
                  scoreDetails: { aspect1: 92 - idx * 4, aspect2: 90 - idx * 4, aspect3: 94 - idx * 5 },
                  score: 92 - idx * 4,
                  gradeLetter: idx === 0 ? 'A' : 'A-',
                  predicate: idx === 0 ? 'MUMTAZ (Istimewa)' : 'JAYYID JIDDAN (Sangat Baik)',
                  examinerName: item.examinerName || 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
                  examinerNotes: 'Bacaan tartil, makhraj dan sifat huruf sangat baik, lulus naik ke jilid berikutnya.',
                  certificateNumber: `00${idx + 1}/SYH-UMMI/SMPIA21/X/2026`,
                  evaluatedAt: item.scheduledDate || '2026-10-01'
                };
              }
              if (item.category === 'munaqosyah') {
                return {
                  ...p,
                  resultStatus: 'Lulus' as const,
                  scoreDetails: { aspect1: 93, aspect2: 91, aspect3: 90, aspect4: 94 },
                  score: 92,
                  gradeLetter: 'A',
                  predicate: 'MUMTAZ (Istimewa)',
                  examinerName: item.examinerName || 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
                  examinerNotes: 'Penguasaan Gharibul Qur\'an dan penguraian hukum tajwid sangat baik dan lancar.',
                  certificateNumber: `00${idx + 1}/SYH-MNQ/SMPIA21/X/2026`,
                  evaluatedAt: item.scheduledDate || '2026-10-03'
                };
              }
              return {
                ...p,
                resultStatus: 'Lulus' as const,
                scoreDetails: { aspect1: 95, aspect2: 92, aspect3: 93, aspect4: 96 },
                score: 94,
                gradeLetter: 'A',
                predicate: 'MUMTAZ (Istimewa)',
                examinerName: item.examinerName || 'Ustadz Muhammad Yusrie Alfian, S.Ag.',
                examinerNotes: 'Alhamdulillah tasmi\' sekali duduk lancar, mutqin, dan makhraj terjaga.',
                certificateNumber: `00${idx + 1}/SYH-JZY/SMPIA21/X/2026`,
                evaluatedAt: item.scheduledDate || '2026-10-02'
              };
            })
          };
        }
        return item;
      });
    if (changed) {
      setItem(STORAGE_KEYS.EXAM_SUBMISSIONS, enriched);
    }
    return enriched;
  },

  saveExamSubmission(submission: ExamSubmission): void {
    const list = this.getExamSubmissions();
    const stamped: ExamSubmission = {
      ...submission,
      _updatedAt: Date.now()
    };
    const idx = list.findIndex(x => x.id === stamped.id);
    if (idx >= 0) {
      list[idx] = stamped;
    } else {
      list.unshift(stamped);
    }
    setItem(STORAGE_KEYS.EXAM_SUBMISSIONS, list);
    syncDocToCloud('exam_submissions', stamped.id, stamped);
    this.notifyListeners();
  },

  deleteExamSubmission(id: string): void {
    markDeletedId(id);
    const list = this.getExamSubmissions().filter(x => x.id !== id);
    setItem(STORAGE_KEYS.EXAM_SUBMISSIONS, list);
    deleteDocFromCloud('exam_submissions', id);
    this.notifyListeners();
  }
};
