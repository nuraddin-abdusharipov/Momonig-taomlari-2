const getWebApp = () => (typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined);

export const ADMIN_ID = String(import.meta.env.VITE_ADMIN_ID || '').trim();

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

export function getTelegramUser({ allowDevFallback = true } = {}) {
  const tgUser = getWebApp()?.initDataUnsafe?.user;
  if (tgUser && tgUser.id != null) {
    return {
      id: Number(tgUser.id),
      first_name: tgUser.first_name || '',
      last_name: tgUser.last_name || '',
      username: tgUser.username || '',
      language_code: tgUser.language_code || 'uz',
      photo_url: tgUser.photo_url || '',
      isFallback: false,
    };
  }

  if (allowDevFallback && import.meta.env.DEV) {
    return { id: 0, first_name: 'Test', last_name: 'User', username: 'dev_user', language_code: 'uz', photo_url: '', isFallback: true };
  }
  return null;
}

export function getTelegramUserId(options) {
  return getTelegramUser(options)?.id ?? null;
}

export function isTelegramAdmin(adminId = ADMIN_ID, options) {
  const userId = getTelegramUserId(options);
  return userId != null && String(adminId || '').trim() !== '' && String(userId) === String(adminId).trim();
}

export function getTelegramInitData() {
  return getWebApp()?.initData || '';
}

export function closeTelegramApp() {
  try { getWebApp()?.close?.(); } catch (error) { console.warn(error); }
}

export function showTelegramAlert(message) {
  const tg = getWebApp();
  if (tg?.showAlert) tg.showAlert(String(message));
  else if (typeof window !== 'undefined') window.alert(String(message));
}

// Bot token hech qachon VITE_ orqali frontendga joylanmasligi kerak.
// Backend endpoint VITE_TELEGRAM_API_URL orqali beriladi va initData serverda tekshirilishi shart.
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
      body: JSON.stringify({ chatId: String(chatId), text: String(message), ...extra, initData: getTelegramInitData() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
    return { ok: true, data };
  } catch (error) {
    console.error('Telegram backend xatosi:', error);
    return { ok: false, error: error.message };
  }
}
