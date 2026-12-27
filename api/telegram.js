export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.VITE_TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return res.status(500).json({
      ok: false,
      error: 'Serverda TELEGRAM_BOT_TOKEN sozlanmagan.',
    });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: 'Noto‘g‘ri JSON so‘rov.' });
    }
  }

  const { chatId, text, reply_markup: replyMarkup } = body;
  if (!chatId || !text) {
    return res.status(400).json({
      ok: false,
      error: 'chatId va text majburiy.',
    });
  }

  try {
    const payload = {
      chat_id: String(chatId),
      text: String(text),
      parse_mode: 'HTML',
    };
    if (replyMarkup && typeof replyMarkup === 'object') {
      payload.reply_markup = replyMarkup;
    }

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.ok === false) {
      return res.status(response.status || 502).json({
        ok: false,
        error: data?.description || `Telegram API xatosi: HTTP ${response.status}`,
      });
    }

    return res.status(200).json({ ok: true, result: data.result });
  } catch (error) {
    return res.status(502).json({
      ok: false,
      error: error?.message || 'Telegram API bilan bog‘lanib bo‘lmadi.',
    });
  }
}
