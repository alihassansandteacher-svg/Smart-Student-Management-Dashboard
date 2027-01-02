/* ==========================================================================
   Versioned LocalStorage Persistence & Backup Validation
   Note: LocalStorage is browser-specific demonstration storage only.
   ========================================================================== */

import { createDefaultPermissions, createSeedData, SCHEMA_VERSION } from './seed-data.js';

export const STORAGE_KEY = 'vision_institute_sms_v1';
export const SESSION_KEY = 'vision_institute_session_v1';
export const UI_PREFS_KEY = 'vision_institute_ui_v1';

const REQUIRED_ARRAY_KEYS = [
  'students',
  'studentCategories',
  'admissions',
  'inquiries',
  'classes',
  'courses',
  'subjects',
  'sections',
  'studentAttendance',
  'staffAttendance',
  'feeStructures',
  'payments',
  'examinations',
  'results',
  'employees',
  'timetable',
  'events',
  'books',
  'borrowings',
  'announcements',
  'messages',
  'notifications',
  'users',
  'activityLogs',
];

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function validateBackupPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }
  if (!Array.isArray(payload.students) || !Array.isArray(payload.classes) || !Array.isArray(payload.courses)) {
    return { valid: false, error: 'Backup is missing core collections (students, classes, or courses).' };
  }
  for (const key of REQUIRED_ARRAY_KEYS) {
    if (payload[key] !== undefined && !Array.isArray(payload[key])) {
      return { valid: false, error: `Invalid backup format: "${key}" must be an array.` };
    }
  }
  if (payload.settings !== undefined && (typeof payload.settings !== 'object' || Array.isArray(payload.settings))) {
    return { valid: false, error: 'Invalid backup format: "settings" must be an object.' };
  }
  return { valid: true };
}

export function normalizeData(raw) {
  const defaults = createSeedData();
  const merged = {
    ...defaults,
    version: SCHEMA_VERSION,
  };
  REQUIRED_ARRAY_KEYS.forEach((key) => {
    merged[key] = Array.isArray(raw[key]) ? raw[key] : [];
  });
  merged.settings = {
    ...defaults.settings,
    ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
  };
  if (!Array.isArray(merged.settings.gradingScale) || merged.settings.gradingScale.length === 0) {
    merged.settings.gradingScale = defaults.settings.gradingScale;
  }
  const defaultPerms = createDefaultPermissions();
  merged.permissions = {
    ...defaultPerms,
    ...(raw.permissions && typeof raw.permissions === 'object' ? raw.permissions : {}),
  };
  return merged;
}

export function loadDatabase() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveDatabase(seed);
      return { data: seed, recovered: false, initialized: true };
    }
    const parsed = safeParse(raw);
    const check = validateBackupPayload(parsed);
    if (!check.valid) {
      const seed = createSeedData();
      saveDatabase(seed);
      return { data: seed, recovered: true, initialized: false };
    }
    return { data: normalizeData(parsed), recovered: false, initialized: false };
  } catch {
    return { data: createSeedData(), recovered: true, initialized: false };
  }
}

export function saveDatabase(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetDatabase() {
  const seed = createSeedData();
  saveDatabase(seed);
  return seed;
}

export function getStorageSizeKB() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || '';
    return Math.max(1, Math.round((new Blob([raw]).size / 1024) * 10) / 10);
  } catch {
    return 0;
  }
}

export function loadSession() {
  try {
    const s = window.sessionStorage.getItem(SESSION_KEY) || window.localStorage.getItem(SESSION_KEY);
    if (!s) return null;
    const parsed = safeParse(s);
    return parsed && parsed.userId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(user, remember = false) {
  const payload = JSON.stringify({
    userId: user.id,
    remember: Boolean(remember),
    signedInAt: new Date().toISOString(),
  });
  try {
    window.sessionStorage.setItem(SESSION_KEY, payload);
    if (remember) {
      window.localStorage.setItem(SESSION_KEY, payload);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage quota issues for session token
  }
}

export function clearSession() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function loadUiPrefs() {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    return safeParse(raw) || {};
  } catch {
    return {};
  }
}

export function saveUiPrefs(prefs) {
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}
