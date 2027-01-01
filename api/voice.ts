/**
 * Voice provider hooks. Keys stay on the server.
 *   GEMINI_API_KEY (comma-separated allowed)  -> speech to text and text to speech
 *   ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID   -> text to speech if Gemini is absent or fails
 *   UZBEKVOICE_API_KEY, UZBEKVOICE_STT_URL    -> speech to text, preferred over Gemini
 *   GEMINI_TTS_MODELS, GEMINI_STT_MODELS, GEMINI_VOICE -> optional overrides
 * UZBEKVOICE_API_KEY is sent verbatim as the Authorization header; confirm the expected
 * format and response shape in your UzbekVoice account before relying on it.
 */
export const config = { maxDuration: 60 };

const list = (value: string) => value.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);

const GEMINI_KEYS = list(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '');
const TTS_MODELS = list(process.env.GEMINI_TTS_MODELS || 'gemini-3.8-flash-lite-tts,gemini-3.8-flash-tts,gemini-2.5-flash-preview-tts');
const STT_MODELS = list(process.env.GEMINI_STT_MODELS || 'gemini-3.5-flash-lite,gemini-flash-latest,gemini-2.5-flash');
const GEMINI_VOICE = process.env.GEMINI_VOICE || 'Sulafat';
const ELEVEN_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVEN_VOICE = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
const UZ_KEY = process.env.UZBEKVOICE_API_KEY;
const UZ_URL = process.env.UZBEKVOICE_STT_URL || 'https://uzbekvoice.ai/api/v1/stt';

/** Tries every model with every key and returns the first inline result. */
async function gemini(models: string[], body: unknown): Promise<any> {
  let last = 'Gemini key is not configured';
  for (const model of [...models]) {
    for (const key of GEMINI_KEYS) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(20000),
        });
        const data: any = await res.json();
        const part = data?.candidates?.[0]?.content?.parts?.[0];
        if (res.ok && part) {
          // ask the model that worked first next time
          models.unshift(...models.splice(models.indexOf(model), 1));
          return part;
        }
        last = `${model} ${res.status}`;
      } catch (error) {
        last = `${model} ${String(error)}`;
      }
    }
  }
  throw new Error(last);
}

/** Gemini returns raw 16-bit mono PCM; browsers need a WAV header in front of it. */
function wav(pcm: Buffer, rate: number): Buffer {
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + pcm.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([head, pcm]);
}

async function speech(text: string): Promise<{ audio: Buffer; type: string }> {
  if (GEMINI_KEYS.length) {
    try {
      const part = await gemini(TTS_MODELS, {
        // only the text: a style instruction placed here gets read aloud
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_VOICE } } },
        },
      });
      const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType ?? '')?.[1]) || 24000;
      return { audio: wav(Buffer.from(part.inlineData.data, 'base64'), rate), type: 'audio/wav' };
    } catch (error) {
      if (!ELEVEN_KEY) throw error;
      console.warn('Gemini TTS failed:', error);
    }
  }
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICE}`, {
    method: 'POST',
    headers: { 'xi-api-key': ELEVEN_KEY!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}`);
  return { audio: Buffer.from(await res.arrayBuffer()), type: 'audio/mpeg' };
}

async function transcript(audio: string, mime: string): Promise<string> {
  if (UZ_KEY) {
    const form = new FormData();
    form.append('file', new Blob([Buffer.from(audio, 'base64')], { type: mime }), 'speech.wav');
    form.append('blocking', 'true');
    const res = await fetch(UZ_URL, { method: 'POST', headers: { Authorization: UZ_KEY }, body: form });
    if (res.ok) {
      const data: any = await res.json();
      return data?.result?.text ?? data?.text ?? '';
    }
    if (!GEMINI_KEYS.length) throw new Error(`UzbekVoice ${res.status}`);
    console.warn('UzbekVoice failed:', res.status);
  }
  const part = await gemini(STT_MODELS, {
    contents: [{
      parts: [
        { inlineData: { mimeType: mime, data: audio } },
        { text: "Yozuvdagi nutqni aynan qanday aytilgan bo'lsa shunday yozing (o'zbekcha lotin yozuvida; ruscha yoki inglizcha so'zlarni tarjima qilmang). Faqat matnni qaytaring. Aniq nutq bo'lmasa: EMPTY" },
      ],
    }],
    generationConfig: { temperature: 0 },
  });
  const text = String(part.text ?? '').trim();
  return text === 'EMPTY' ? '' : text;
}

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    const gem = GEMINI_KEYS.length > 0;
    return res.status(200).json({ tts: gem || !!ELEVEN_KEY, stt: gem || !!UZ_KEY });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { mode, text, audio, mime } = req.body ?? {};
  try {
    if (mode === 'tts' && (GEMINI_KEYS.length || ELEVEN_KEY) && typeof text === 'string' && text.trim() && text.length <= 600) {
      const out = await speech(text);
      res.setHeader('Content-Type', out.type);
      return res.status(200).send(out.audio);
    }
    if (mode === 'stt' && (GEMINI_KEYS.length || UZ_KEY) && typeof audio === 'string' && audio.length < 4_000_000) {
      return res.status(200).json({ text: await transcript(audio, String(mime || 'audio/wav')) });
    }
    return res.status(400).json({ error: 'Provider not configured or invalid request' });
  } catch (error) {
    console.error('voice handler failed:', error);
    return res.status(502).json({ error: 'Voice provider unavailable' });
  }
}
