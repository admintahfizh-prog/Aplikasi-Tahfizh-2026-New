/**
 * Security utilities for Tahfizh SMPIA 21.
 * Provides XSS escaping, anti-judol/anti-phishing content checks,
 * safe URL validation, session hygiene, and login brute-force throttling.
 */

const LOGIN_GUARD_STORAGE_KEY = 'tahfizh_login_guard_v1';
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MS = 60 * 1000; // 60 seconds cooldown
export const SESSION_IDLE_TIMEOUT_MS = 120 * 60 * 1000; // 2 hours (covers 80-min halaqah timer safely)

interface LoginGuardState {
  failedAttempts: number;
  lockedUntil: number;
}

const BLOCKED_SCRIPT_OR_SCHEME_RE =
  /<\s*\/?\s*(?:script|iframe|object|embed|meta|base|link)\b|\bon(?:error|load|click|mouseover|focus|blur|submit|change|input|keyup|keydown|animationstart|toggle)\s*=|\bsrcdoc\s*=|\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*text\/html/i;

const BLOCKED_JUDOL_SPAM_RE =
  /\b(?:slot\s*gacor|gacor\s*hari\s*ini|judol|judi\s*online|situs\s*judi|situs\s*slot|zeus\s*slot|link\s*alternatif\s*slot|maxwin|scatter\s*hitam|sbobet|depo\s*pulsa|deposit\s*slot|rtp\s*live|bocoran\s*rtp|gampang\s*menang|pragmatic\s*play|pg\s*soft\s*gacor|bonus\s*new\s*member\s*100|casino\s*online|poker\s*online|bandar\s*togel|togel\s*(?:online|hk|sgp|sdy|macau))\b/i;

const BLOCKED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizePlainText(input: unknown, maxLen: number = 2000): string {
  const str = String(input ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

export function isSafeExternalUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  if (/^data:image\/svg\+xml/i.test(trimmed)) {
    // Allow static/generated SVG only when free of scripts and inline event handlers
    const decoded = (() => {
      try {
        return decodeURIComponent(trimmed);
      } catch {
        return trimmed;
      }
    })();
    if (/<\s*script\b|\bon[a-z]+\s*=|javascript\s*:/i.test(decoded)) {
      return false;
    }
    return true;
  }
  return isSafeExternalUrl(trimmed);
}

export function containsBlockedSpamOrInjection(text: string): 'injection' | 'judol' | null {
  if (!text) return null;
  if (BLOCKED_SCRIPT_OR_SCHEME_RE.test(text)) {
    return 'injection';
  }
  if (BLOCKED_JUDOL_SPAM_RE.test(text)) {
    return 'judol';
  }
  return null;
}

/**
 * Recursively scans an object before writing to Firestore.
 * Returns a human-readable Indonesian error message if unsafe content is found, or null if clean.
 */
export function findBlockedContentInObject(
  value: unknown,
  path: string = 'data',
  depth: number = 0
): string | null {
  if (depth > 12 || value === null || value === undefined) return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    // Skip scanning massive raster base64 image payloads for speed, only verify header scheme
    if (trimmed.length > 250 && /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
      return null;
    }
    if (/^data:image\/svg\+xml/i.test(trimmed) && !isSafeImageUrl(trimmed)) {
      return 'Terdeteksi gambar SVG tidak aman (berpotensi skrip berbahaya).';
    }
    const reason = containsBlockedSpamOrInjection(trimmed);
    if (reason === 'injection') {
      return `Konten ditolak oleh sistem keamanan karena terdeteksi skrip atau tautan berbahaya pada ${path}.`;
    }
    if (reason === 'judol') {
      return `Konten ditolak oleh sistem keamanan karena terdeteksi indikasi spam/judi online pada ${path}.`;
    }
    return null;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const err = findBlockedContentInObject(value[i], `${path}[${i}]`, depth + 1);
      if (err) return err;
    }
    return null;
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (BLOCKED_OBJECT_KEYS.has(key)) {
        return 'Struktur data tidak diizinkan oleh sistem keamanan.';
      }
      const err = findBlockedContentInObject(record[key], key, depth + 1);
      if (err) return err;
    }
  }

  return null;
}

/**
 * Strips sensitive password field before storing the active user session in localStorage.
 */
export function stripPasswordFromUser<T extends { password?: string }>(user: T): T {
  const clone = { ...user };
  delete clone.password;
  return clone;
}

/**
 * Constant-time-style string comparison to avoid trivial timing differences.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function readLoginGuard(): LoginGuardState {
  try {
    const raw = localStorage.getItem(LOGIN_GUARD_STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LoginGuardState>;
    return {
      failedAttempts: typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

function writeLoginGuard(state: LoginGuardState): void {
  try {
    localStorage.setItem(LOGIN_GUARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getLoginLockoutStatus(): {
  isLocked: boolean;
  remainingSeconds: number;
  failedAttempts: number;
} {
  const state = readLoginGuard();
  const now = Date.now();
  if (state.lockedUntil > now) {
    return {
      isLocked: true,
      remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      failedAttempts: state.failedAttempts
    };
  }
  if (state.lockedUntil > 0 && state.lockedUntil <= now) {
    const cleared: LoginGuardState = { failedAttempts: 0, lockedUntil: 0 };
    writeLoginGuard(cleared);
    return { isLocked: false, remainingSeconds: 0, failedAttempts: 0 };
  }
  return {
    isLocked: false,
    remainingSeconds: 0,
    failedAttempts: state.failedAttempts
  };
}

export function recordLoginFailure(): {
  isLocked: boolean;
  remainingSeconds: number;
  failedAttempts: number;
} {
  const state = readLoginGuard();
  const nextAttempts = state.failedAttempts + 1;
  if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
    const nextState: LoginGuardState = {
      failedAttempts: nextAttempts,
      lockedUntil: Date.now() + LOGIN_LOCKOUT_MS
    };
    writeLoginGuard(nextState);
    return {
      isLocked: true,
      remainingSeconds: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
      failedAttempts: nextAttempts
    };
  }
  const nextState: LoginGuardState = {
    failedAttempts: nextAttempts,
    lockedUntil: 0
  };
  writeLoginGuard(nextState);
  return {
    isLocked: false,
    remainingSeconds: 0,
    failedAttempts: nextAttempts
  };
}

export function resetLoginFailures(): void {
  try {
    localStorage.removeItem(LOGIN_GUARD_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Checks if a Firestore document ID is valid and safe.
 */
export function isValidFirestoreDocId(id: string): boolean {
  const str = String(id ?? '').trim();
  if (!str || str.length > 128) return false;
  if (str === '.' || str === '..' || str.includes('/')) return false;
  return /^[a-zA-Z0-9_.\-]+$/.test(str);
}
