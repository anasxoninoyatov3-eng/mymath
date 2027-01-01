/**
 * Voice provider hooks. Keys stay on the server.
 *   ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID  -> text to speech
 *   UZBEKVOICE_API_KEY, UZBEKVOICE_STT_URL   -> speech to text
 * UZBEKVOICE_API_KEY is sent verbatim as the Authorization header; confirm the expected
 * format and response shape in your UzbekVoice account before relying on it.
 */
const ELEVEN_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVEN_VOICE = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
const UZ_KEY = process.env.UZBEKVOICE_API_KEY;
const UZ_URL = process.env.UZBEKVOICE_STT_URL || 'https://uzbekvoice.ai/api/v1/stt';

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') return res.status(200).json({ tts: !!ELEVEN_KEY, stt: !!UZ_KEY });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { mode, text, audio, mime } = req.body ?? {};
  try {
    if (mode === 'tts' && ELEVEN_KEY && typeof text === 'string' && text.length <= 300) {
      const upstream = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICE}`, {
        method: 'POST',
        headers: { 'xi-api-key': ELEVEN_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
      });
      if (!upstream.ok) return res.status(502).json({ error: `TTS ${upstream.status}` });
      res.setHeader('Content-Type', 'audio/mpeg');
      return res.status(200).send(Buffer.from(await upstream.arrayBuffer()));
    }
    if (mode === 'stt' && UZ_KEY && typeof audio === 'string' && audio.length < 4_000_000) {
      const form = new FormData();
      form.append('file', new Blob([Buffer.from(audio, 'base64')], { type: String(mime || 'audio/webm') }), 'speech.webm');
      form.append('blocking', 'true');
      const upstream = await fetch(UZ_URL, { method: 'POST', headers: { Authorization: UZ_KEY }, body: form });
      if (!upstream.ok) return res.status(502).json({ error: `STT ${upstream.status}` });
      const data: any = await upstream.json();
      return res.status(200).json({ text: data?.result?.text ?? data?.text ?? '' });
    }
    return res.status(400).json({ error: 'Provider not configured or invalid request' });
  } catch (error) {
    console.error('voice handler failed:', error);
    return res.status(502).json({ error: 'Voice provider unavailable' });
  }
}
