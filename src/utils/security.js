/**
 * Tiện ích bảo mật phía client (Privacy-by-Design):
 *  - Băm SHA-256 cho mã PIN 4 số (kèm muối theo Mã hồ sơ)
 *  - Hỗ trợ fallback FNV-1a/SHA-lite nếu chạy ở môi trường HTTP LAN không có crypto.subtle
 *  - Giới hạn số lần thử sai PIN (tối đa 5 lần, khóa tạm 30 giây)
 */

const ATTEMPT_STATE = new Map();
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 5 * 60 * 1000;

export function generateSalt(length = 16) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function fallbackSaltedHash(input) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `lite_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

export async function hashCasePin(caseIdOrSalt, pin, explicitSalt = '') {
  const cleanPin = String(pin).trim();
  const salted = explicitSalt
    ? `${cleanPin}${explicitSalt}`
    : `AT-SALT::${String(caseIdOrSalt).trim().toUpperCase()}::${cleanPin}`;
  try {
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(salted);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256_${hex}`;
    }
  } catch {
    /* fallback below */
  }
  return fallbackSaltedHash(salted);
}

export async function verifyPinMatch(caseRecord, rawPin) {
  const cleanPin = String(rawPin || '').trim();
  if (!caseRecord || !cleanPin) return false;

  if (caseRecord.pinHash) {
    if (caseRecord.salt) {
      const saltedHash = await hashCasePin(caseRecord.id, cleanPin, caseRecord.salt);
      if (saltedHash === caseRecord.pinHash) return true;
    }
    if (String(caseRecord.pinHash).startsWith('sha256_')) {
      const hashed = await hashCasePin(caseRecord.id, cleanPin);
      if (hashed === caseRecord.pinHash) return true;
    }
    const liteHash = fallbackSaltedHash(
      caseRecord.salt
        ? `${cleanPin}${caseRecord.salt}`
        : `AT-SALT::${String(caseRecord.id).trim().toUpperCase()}::${cleanPin}`
    );
    if (liteHash === caseRecord.pinHash) return true;
  }

  // Tương thích ngược với các hồ sơ mẫu hoặc bản cũ lưu trường pin
  if (caseRecord.pin !== undefined && String(caseRecord.pin) === cleanPin) {
    return true;
  }
  return false;
}

export function checkPinRateLimit(scopeKey) {
  const entry = ATTEMPT_STATE.get(scopeKey);
  if (!entry) return { blocked: false, remainingSeconds: 0 };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    const remainingSeconds = Math.ceil((entry.lockedUntil - Date.now()) / 1000);
    return { blocked: true, remainingSeconds };
  }
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    ATTEMPT_STATE.delete(scopeKey);
  }
  return { blocked: false, remainingSeconds: 0 };
}

export function recordPinFailure(scopeKey) {
  const prev = ATTEMPT_STATE.get(scopeKey) || { count: 0, lockedUntil: 0 };
  const nextCount = prev.count + 1;
  if (nextCount >= MAX_ATTEMPTS) {
    const lockedUntil = Date.now() + LOCK_DURATION_MS;
    ATTEMPT_STATE.set(scopeKey, { count: nextCount, lockedUntil });
    return {
      locked: true,
      attemptsLeft: 0,
      remainingSeconds: Math.ceil(LOCK_DURATION_MS / 1000),
    };
  }
  ATTEMPT_STATE.set(scopeKey, { count: nextCount, lockedUntil: 0 });
  return {
    locked: false,
    attemptsLeft: MAX_ATTEMPTS - nextCount,
    remainingSeconds: 0,
  };
}

export function resetPinFailure(scopeKey) {
  ATTEMPT_STATE.delete(scopeKey);
}
