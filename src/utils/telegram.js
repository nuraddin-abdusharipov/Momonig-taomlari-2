const getWebApp = () => (typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined);

export const ADMIN_ID = String(import.meta.env.VITE_ADMIN_ID || '').trim();

const USER_CACHE_KEY = 'momoning_tg_user_v1';

function safeParseUserJson(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') return null;

  const candidates = [rawValue];
  try {
    const decoded = decodeURIComponent(rawValue);
    if (decoded !== rawValue) candidates.push(decoded);
  } catch {
    // Decode qilib bo'lmasa asl qiymat bilan davom etamiz
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && parsed.id != null && String(parsed.id).trim() !== '') {
        return parsed;
      }
    } catch {
      // Keyingi variantni sinaymiz
    }
  }

  return null;
}

function parseUserFromEncodedInitData(encodedData) {
  if (!encodedData || typeof encodedData !== 'string') return null;

  try {
    const normalized = encodedData.startsWith('#') || encodedData.startsWith('?')
      ? encodedData.slice(1)
      : encodedData;
    const params = new URLSearchParams(normalized);

    const directUser = params.get('user');
    if (directUser) {
      const parsedDirect = safeParseUserJson(directUser);
      if (parsedDirect) return parsedDirect;
    }

    const nestedData = params.get('tgWebAppData');
    if (nestedData) {
      const nestedParams = new URLSearchParams(nestedData);
      const nestedUser = nestedParams.get('user');
      if (nestedUser) {
        const parsedNested = safeParseUserJson(nestedUser);
        if (parsedNested) return parsedNested;
      }
    }

    return null;
  } catch {
    return null;
  }
}

function readCachedTelegramUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage?.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id != null && parsed.isGuest === false) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedTelegramUser(user) {
  if (typeof window === 'undefined' || !user || user.isGuest || user.id == null) return;
  try {
    window.sessionStorage?.setItem(USER_CACHE_KEY, JSON.stringify(user));
  } catch {
    // Storage bloklangan bo'lsa e'tiborsiz qoldiramiz
  }
}

function extractRawTelegramUser() {
  const tg = getWebApp();
  const unsafeUser = tg?.initDataUnsafe?.user;
  if (unsafeUser && unsafeUser.id != null && String(unsafeUser.id).trim() !== '') {
    return unsafeUser;
  }

  const fromInitData = parseUserFromEncodedInitData(tg?.initData || '');
  if (fromInitData) return fromInitData;

  if (typeof window !== 'undefined') {
    const fromHash = parseUserFromEncodedInitData(window.location.hash || '');
    if (fromHash) return fromHash;

    const fromSearch = parseUserFromEncodedInitData(window.location.search || '');
    if (fromSearch) return fromSearch;
  }

  return null;
}

export function initTelegramApp() {
  const tg = getWebApp();
  if (!tg) return null;

  try {
    tg.ready?.();
    tg.expand?.();
  } catch (error) {
    console.warn('Telegram WebApp ishga tushmadi:', error);
  }

  return tg;
}

export function getTelegramUser({ allowGuestFallback = true } = {}) {
  const rawUser = extractRawTelegramUser();
  if (rawUser) {
    const numericId = Number(rawUser.id);
    const normalizedId = Number.isFinite(numericId) ? numericId : String(rawUser.id);

    const user = {
      id: normalizedId,
      first_name: String(rawUser.first_name || '').trim(),
      last_name: String(rawUser.last_name || '').trim(),
      username: String(rawUser.username || '').trim(),
      language_code: String(rawUser.language_code || 'uz').trim() || 'uz',
      photo_url: String(rawUser.photo_url || '').trim(),
      isGuest: false,
    };

    writeCachedTelegramUser(user);
    return user;
  }

  const cachedUser = readCachedTelegramUser();
  if (cachedUser) {
    return cachedUser;
  }

  if (allowGuestFallback) {
    return {
      id: null,
      first_name: 'Test Foydalanuvchi',
      last_name: '',
      username: 'guest_preview',
      language_code: 'uz',
      photo_url: '',
      isGuest: true,
    };
  }

  return null;
}

export function subscribeTelegramUser(callback, options = { allowGuestFallback: true }) {
  if (typeof callback !== 'function') return () => {};

  const tg = getWebApp();
  if (!tg || typeof tg.onEvent !== 'function') return () => {};

  const handleEvent = () => {
    callback(getTelegramUser(options));
  };

  const events = ['viewportChanged', 'themeChanged', 'activated'];
  for (const eventName of events) {
    try {
      tg.onEvent(eventName, handleEvent);
    } catch {
      // Qo'llab-quvvatlanmaydigan event o'tkazib yuboriladi
    }
  }

  return () => {
    for (const eventName of events) {
      try {
        tg.offEvent?.(eventName, handleEvent);
      } catch {
        // Cleanup xatosi e'tiborsiz qoldiriladi
      }
    }
  };
}

export function getTelegramUserId(options) {
  return getTelegramUser(options)?.id ?? null;
}

export function isTelegramAdmin(adminId = ADMIN_ID, options) {
  const user = getTelegramUser(options);
  if (!user || user.isGuest || user.id == null) return false;
  const expected = String(adminId || '').trim();
  if (!expected) return false;
  return String(user.id) === expected;
}

export function getTelegramInitData() {
  const tg = getWebApp();
  if (tg?.initData) return String(tg.initData);

  if (typeof window !== 'undefined') {
    const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
    const hashData = hashParams.get('tgWebAppData');
    if (hashData) return hashData;

    const searchParams = new URLSearchParams(window.location.search || '');
    const searchData = searchParams.get('tgWebAppData');
    if (searchData) return searchData;
  }

  return '';
}

export function closeTelegramApp() {
  try {
    getWebApp()?.close?.();
  } catch (error) {
    console.warn('Telegram WebApp yopilmadi:', error);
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
      // Fallback quyida
    }
  }

  if (typeof window !== 'undefined') {
    window.alert(text);
  }
}

export async function sendTelegramMessage(chatId, message, extra = {}) {
  const endpoint = String(import.meta.env.VITE_TELEGRAM_API_URL || '').trim();
  if (!endpoint || !chatId) {
    console.info('Telegram xabari yuborilmadi: backend endpoint yoki chatId mavjud emas.');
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
    console.error('Telegram backend xatosi:', error);
    return { ok: false, error: error?.message || 'Noma’lum xato' };
  }
}
