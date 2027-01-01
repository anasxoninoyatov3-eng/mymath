import { createPublicKey, verify } from 'node:crypto';

/**
 * "Log in with Telegram" (OpenID Connect). The browser library returns a signed id_token;
 * it is trusted only after its signature, issuer, audience and expiry check out here.
 * The client ID is public. Override with TELEGRAM_CLIENT_ID if the bot changes.
 */
const CLIENT_ID = process.env.TELEGRAM_CLIENT_ID || '9244002283';
const ISSUER = 'https://oauth.telegram.org';

let cached: any[] = [];

async function publicKey(kid: string): Promise<any> {
  if (!cached.some((k) => k.kid === kid)) {
    const get = async (url: string): Promise<any> => {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`Telegram keys ${res.status}`);
      return res.json();
    };
    const { jwks_uri } = await get(`${ISSUER}/.well-known/openid-configuration`);
    cached = (await get(jwks_uri)).keys;
  }
  return cached.find((k) => k.kid === kid);
}

const json = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString());

/** The claims of a genuine, current token made for this site; null otherwise. */
async function claimsOf(token: string): Promise<any> {
  const [head, body, signature] = token.split('.');
  if (!signature) return null;
  let header: any, claims: any;
  try {
    header = json(head);
    claims = json(body);
  } catch {
    return null;
  }
  const jwk = await publicKey(header.kid);
  if (!jwk) return null;
  // the algorithm follows from the key type, never from what the token claims alone
  const algorithm = { RS256: 'RSA', ES256: 'EC', EdDSA: 'OKP' }[header.alg as 'RS256'];
  if (algorithm !== jwk.kty) return null;
  const valid = verify(
    jwk.kty === 'OKP' ? null : 'sha256',
    Buffer.from(`${head}.${body}`),
    { key: createPublicKey({ key: jwk, format: 'jwk' }), ...(jwk.kty === 'EC' ? { dsaEncoding: 'ieee-p1363' as const } : {}) },
    Buffer.from(signature, 'base64url'),
  );
  const audience = ([] as unknown[]).concat(claims.aud).map(String);
  if (!valid || claims.iss !== ISSUER || !audience.includes(CLIENT_ID) || !(claims.exp * 1000 > Date.now())) return null;
  return claims;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const token = req.body?.idToken;
  if (typeof token !== 'string' || token.length > 8000) return res.status(400).json({ error: "So'rov noto'g'ri" });
  try {
    const claims = await claimsOf(token);
    const id = claims?.id ?? claims?.sub;
    if (!id) return res.status(401).json({ error: 'Telegram tasdig‘i noto‘g‘ri yoki muddati o‘tgan' });
    return res.status(200).json({ id: String(id), name: claims.name || claims.preferred_username || 'Telegram', picture: claims.picture });
  } catch (error) {
    console.error('telegram sign-in failed:', error instanceof Error ? error.message : error);
    return res.status(502).json({ error: 'Telegram bilan aloqa yo‘q' });
  }
}
