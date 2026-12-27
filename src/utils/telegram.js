const getWebApp = () =>
  typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;

export const ADMIN_ID = String(import.meta.env.VITE_ADMIN_ID || '').trim();

const USER_CACHE_KEY = 'momoning_tg_user_v2';
const NAME_PREFIX = 'MOMONING_TG_USER:';

const GUEST_USER = {
  id: null,
  first_name: 'Test Foydalanuvchi',
  last_name: '',
  username: 'guest_preview',
  language_code: 'uz',
  photo_url: '',
  isGuest: true,
};

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseUserFromString(raw) {
  if (!raw || typeof raw !== 'string') return null;

  const sources = [raw];
  try {
    const normalized = raw.startsWith('#') || raw.startsWith('?') ? raw.slice(1) : raw;
    const params = new URLSearchParams(normalized);
    const userParam = params.get('user');
    const nestedData = params.get('tgWebAppData');

    if (userParam) sources.push(userParam);
    if (nestedData) {
      const nestedParams = new URLSearchParams(nestedData);
      const nestedUser = nestedParams.get('user');
      if (nestedUser) sources.push(nestedUser);
    }
  } catch {
    // ignore
  }

  for (const item of sources) {
    for (const candidate of [item, safeDecode(item)]) {
      if (!candidate) continue;
      try {
        const parsed = JSON.parse(candidate);
        if (parsed && parsed.id != null && String(parsed.id).trim() !== '') {
          return parsed;
        }
      } catch {
        // ignore
      }
    }
  }

  return null;
}

function isValidRealUser(user) {
  return Boolean(
    user &&
      user.isGuest === false &&
      user.id != null &&
      String(user.id).trim() !== '' &&
      Number(user.id) !== 0,
  );
}

function readCachedUser() {
  if (typeof window === 'undefined') return null;

  try {
    const fromSession = window.sessionStorage?.getItem(USER_CACHE_KEY);
    if (fromSession) {
      const parsed = JSON.parse(fromSession);
      if (isValidRealUser(parsed)) return parsed;
    }
  } catch {
    // ignore
  }

  try {
    const winName = String(window.name || '');
    if (winName.startsWith(NAME_PREFIX)) {
      const parsed = JSON.parse(winName.slice(NAME_PREFIX.length));
      if (isValidRealUser(parsed)) return parsed;
    }
  } catch {
    // ignore
  }

  return null;
}

function writeCachedUser(user) {
  if (typeof window === 'undefined' || !isValidRealUser(user)) return;

  const serialized = JSON.stringify(user);
  try {
    window.sessionStorage?.setItem(USER_CACHE_KEY, serialized);
  } catch {
    // ignore
  }

  try {
    if (getWebApp()) {
      window.name = `${NAME_PREFIX}${serialized}`;
    }
  } catch {
    // ignore
  }
}

export function initTelegramApp() {
  const tg = getWebApp();
  if (!tg) return null;
  try {
    tg.ready?.();
    tg.expand?.();
  } catch {
    // ignore
  }
  return tg;
}

export function getTelegramUser({ allowGuestFallback = true } = {}) {
  const tg = getWebApp();
  const unsafeUser = tg?.initDataUnsafe?.user;
  const parsedUser =
    unsafeUser && unsafeUser.id != null
      ? unsafeUser
      : parseUserFromString(tg?.initData || '') ||
        (typeof window !== 'undefined'
          ? parseUserFromString(window.location.hash || '') ||
            parseUserFromString(window.location.search || '')
          : null);

  if (parsedUser && parsedUser.id != null) {
    const numId = Number(parsedUser.id);
    const user = {
      id: Number.isFinite(numId) ? numId : String(parsedUser.id),
      first_name: String(parsedUser.first_name || '').trim(),
      last_name: String(parsedUser.last_name || '').trim(),
      username: String(parsedUser.username || '').trim(),
      language_code: String(parsedUser.language_code || 'uz').trim() || 'uz',
      photo_url: String(parsedUser.photo_url || '').trim(),
      isGuest: false,
    };

    if (isValidRealUser(user)) {
      writeCachedUser(user);
      return user;
    }
  }

  // Telegram WebApp ichida reload bo'lganda initData vaqtincha bo'sh kelsa keshni ishlatamiz
  if (tg) {
    const cached = readCachedUser();
    if (cached) return cached;
  }

  return allowGuestFallback ? { ...GUEST_USER } : null;
}

export function getTelegramUserId(options) {
  return getTelegramUser(options)?.id ?? null;
}

export function isTelegramAdmin(adminId = ADMIN_ID, options) {
  const user = getTelegramUser(options);
  if (!user || user.isGuest || user.id == null || !adminId) return false;
  return String(user.id) === String(adminId).trim();
}

export function getTelegramInitData() {
  return String(getWebApp()?.initData || '');
}

export function closeTelegramApp() {
  try {
    getWebApp()?.close?.();
  } catch {
    // ignore
  }
}

export function showTelegramAlert(message) {
  const text = String(message ?? '');
  const tg = getWebApp();
  if (tg?.showAlert) {
    try {
      tg.showAlert(text);
      return;
    } catch {
      // ignore
    }
  }
  if (typeof window !== 'undefined') {
    window.alert(text);
  }
}

export async function sendTelegramMessage(chatId, message, extra = {}) {
  const endpoint = String(import.meta.env.VITE_TELEGRAM_API_URL || '').trim();
  if (!endpoint || !chatId) {
    return { ok: false, skipped: true };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatId: String(chatId),
        text: String(message ?? ''),
        ...extra,
        initData: getTelegramInitData(),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.ok === false) {
      throw new Error(data?.error || `HTTP ${response.status}`);
    }
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error?.message || 'Xato' };
  }
}
