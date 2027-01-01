/**
 * Voice layer. Uses the server hooks in /api/voice (ElevenLabs TTS, UzbekVoice STT) when
 * configured, otherwise the browser's Web Speech API.
 */
export interface VoiceCaps { tts: boolean; stt: boolean }

export async function voiceCaps(): Promise<VoiceCaps> {
  try {
    const res = await fetch('/api/voice');
    if (!res.ok) return { tts: false, stt: false };
    const data = await res.json();
    return { tts: !!data.tts, stt: !!data.stt };
  } catch {
    return { tts: false, stt: false };
  }
}

export const speechRecognitionCtor = (): any =>
  (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null;

let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  current?.pause();
  current = null;
  window.speechSynthesis?.cancel();
}

const speakable = (t: string) =>
  t.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 bo\'lingan $2')
    .replace(/\\sqrt\{?([^{}$]*)\}?/g, 'ildiz ostida $1')
    .replace(/\^\{?2\}?/g, ' kvadrat')
    .replace(/\\pi/g, 'pi')
    .replace(/\\log_?\{?(\d*)\}?/g, 'logarifm $1 ')
    .replace(/\\(cdot|times)/g, " ko'paytirilgan ")
    .replace(/[$\\{}]/g, ' ')
    .replace(/=/g, ' teng ');

export async function speak(text: string, caps: VoiceCaps, onEnd: () => void): Promise<void> {
  stopSpeaking();
  const clean = speakable(text).slice(0, 300);

  if (caps.tts) {
    try {
      const res = await fetch('/api/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'tts', text: clean }),
      });
      if (res.ok) {
        const url = URL.createObjectURL(await res.blob());
        current = new Audio(url);
        current.onended = () => { URL.revokeObjectURL(url); onEnd(); };
        await current.play();
        return;
      }
    } catch (e) {
      console.warn('Server TTS failed', e);
    }
  }

  const synth = window.speechSynthesis;
  if (!synth) return onEnd();
  const u = new SpeechSynthesisUtterance(clean);
  const voices = synth.getVoices();
  // Uzbek voices are rare; Turkish is the closest widely installed Latin-script fallback
  const voice = voices.find((v) => v.lang.startsWith('uz')) ?? voices.find((v) => v.lang.startsWith('tr'));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'uz-UZ';
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
}

export async function transcribe(blob: Blob): Promise<string> {
  const audio = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.readAsDataURL(blob);
  });
  const res = await fetch('/api/voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'stt', audio, mime: blob.type }),
  });
  if (!res.ok) throw new Error('Nutqni matnga aylantirib bo\'lmadi');
  return (await res.json()).text ?? '';
}

const UNITS: Record<string, number> = { nol: 0, bir: 1, ikki: 2, uch: 3, "to'rt": 4, besh: 5, olti: 6, yetti: 7, sakkiz: 8, "to'qqiz": 9 };
const TENS: Record<string, number> = { "o'n": 10, yigirma: 20, "o'ttiz": 30, qirq: 40, ellik: 50, oltmish: 60, yetmish: 70, sakson: 80, "to'qson": 90 };

/** "javob minus yigirma besh" -> -25 */
export function spokenNumber(transcript: string): number | null {
  const t = transcript.toLowerCase().replace(/[ʻʼ‘’`]/g, "'");
  const sign = /\b(minus|manfiy)\b/.test(t) ? -1 : 1;
  const digits = /-?\d+([.,]\d+)?/.exec(t);
  if (digits) {
    const v = Number(digits[0].replace(',', '.'));
    return v < 0 ? v : sign * v;
  }
  let total = 0, found = false;
  for (const word of t.split(/[^a-z']+/)) {
    if (word in UNITS) { total += UNITS[word]; found = true; }
    else if (word in TENS) { total += TENS[word]; found = true; }
    else if (word === 'yuz') { total = (total || 1) * 100; found = true; }
  }
  return found ? sign * total : null;
}
