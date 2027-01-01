import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Sign-in through a Telegram bot, with no database.
 *   1. The site links to t.me/<bot>?start=login.
 *   2. The bot answers /start with a link to /login?tg=<signed data>, valid for 10 minutes.
 *   3. The site posts that data back here and gets the verified Telegram profile.
 * Env: TELEGRAM_BOT_TOKEN (from @BotFather). SITE_URL overrides the production address.
 */
const TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = (process.env.SITE_URL || (host ? `https://${host}` : '')).replace(/\/$/, '');
const API = `https://api.telegram.org/bot${TOKEN}`;

const key = (purpose: string) => createHash('sha256').update(`${purpose}:${TOKEN}`).digest();
const sign = (data: string) => createHmac('sha256', key('login')).update(data).digest('base64url');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const webhookSecret = () => key('webhook').toString('hex');

async function telegram(method: string, body?: unknown): Promise<any> {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(10000),
  });
  const data: any = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

let username = '';

/** Returns the bot's username; on the live site it also points the bot's webhook here. */
async function connect(): Promise<string> {
  if (!username) {
    const me = await telegram('getMe');
    // preview deployments must not take the webhook away from the live site
    if (SITE && (process.env.VERCEL_ENV ?? 'production') === 'production') {
      await telegram('setWebhook', { url: `${SITE}/api/telegram`, secret_token: webhookSecret(), allowed_updates: ['message'] });
    }
    username = me.username;
  }
  return username;
}

export default async function handler(req: any, res: any) {
  if (!TOKEN) return res.status(200).json({ bot: null });

  try {
    if (req.method === 'GET') return res.status(200).json({ bot: await connect() });
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

    // the site verifying a sign-in link
    if (typeof req.body?.tg === 'string') {
      const [data, mac] = req.body.tg.split('.');
      if (!data || !mac || !same(mac, sign(data))) return res.status(401).json({ error: "Havola noto'g'ri" });
      const user = JSON.parse(Buffer.from(data, 'base64url').toString());
      if (Date.now() > user.exp) return res.status(401).json({ error: 'Havola muddati tugagan' });
      return res.status(200).json({ id: user.id, firstName: user.f, lastName: user.l });
    }

    // an update from Telegram
    if (!same(String(req.headers['x-telegram-bot-api-secret-token'] ?? ''), webhookSecret())) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const message = req.body?.message;
    if (message?.chat?.type === 'private' && String(message.text ?? '').startsWith('/start') && SITE) {
      const { id, first_name: f = '', last_name: l = '' } = message.from;
      const data = Buffer.from(JSON.stringify({ id, f, l, exp: Date.now() + 10 * 60_000 })).toString('base64url');
      await telegram('sendMessage', {
        chat_id: message.chat.id,
        text: "MyMath'ga kirish uchun tugmani bosing. Havola 10 daqiqa amal qiladi, uni boshqalarga yubormang.",
        reply_markup: { inline_keyboard: [[{ text: 'Saytga kirish', url: `${SITE}/login?tg=${data}.${sign(data)}` }]] },
      });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('telegram handler failed:', error instanceof Error ? error.message : error);
    return res.status(502).json({ error: 'Telegram unavailable', bot: null });
  }
}
