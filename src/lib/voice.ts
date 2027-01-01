/**
 * Voice layer. Uses the server hooks in /api/voice (Gemini, ElevenLabs, UzbekVoice) when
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

let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let source: AudioBufferSourceNode | null = null;
let turn = 0; // anything started by an older turn is ignored

/** Call from a click: browsers only allow sound after a user gesture. */
export function unlockAudio(): AudioContext {
  context ??= new AudioContext();
  void context.resume();
  return context;
}

export function stopSpeaking() {
  turn++;
  source?.stop();
  source = null;
  analyser = null;
  window.speechSynthesis?.cancel();
}

/** Loudness of the voice being played, 0..1, or null when it cannot be measured (browser voice). */
export function speechLevel(): number | null {
  return analyser ? loudness(analyser) : null;
}

export function loudness(node: AnalyserNode): number {
  const data = new Uint8Array(node.fftSize);
  node.getByteTimeDomainData(data);
  let sum = 0;
  for (const v of data) sum += ((v - 128) / 128) ** 2;
  return Math.min(1, Math.sqrt(sum / data.length) * 4);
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

/** Sentences, with very short ones joined to their neighbour. */
export const sentences = (text: string): string[] =>
  text.split(/(?<=[.!?])\s+/).reduce<string[]>((out, s) => {
    if (out.length && out[out.length - 1].length < 25) out[out.length - 1] += ` ${s}`;
    else out.push(s);
    return out;
  }, []);

const synthesize = (text: string): Promise<ArrayBuffer | null> =>
  fetch('/api/voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'tts', text }),
    signal: AbortSignal.timeout(25000),
  })
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch((e) => { console.warn('Server TTS failed', e); return null; });

/** Plays one clip through the level meter; resolves when it ends or is stopped. */
async function play(data: ArrayBuffer, mine: number): Promise<void> {
  const ctx = unlockAudio();
  const buffer = await ctx.decodeAudioData(data);
  if (mine !== turn) return;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.connect(ctx.destination);
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(analyser);
  await new Promise<void>((resolve) => {
    source!.onended = () => resolve();
    source!.start();
  });
}

export async function speak(text: string, caps: VoiceCaps, onEnd: () => void): Promise<void> {
  stopSpeaking();
  const mine = turn;
  const done = () => { if (mine === turn) { analyser = null; onEnd(); } };
  let parts = sentences(speakable(text).slice(0, 600));

  if (caps.tts) {
    // all sentences are voiced at once, so the first one starts without waiting for the rest
    const clips = parts.map(synthesize);
    let spoken = 0;
    for (const clip of clips) {
      const data = await clip;
      if (mine !== turn) return;
      if (!data) break;
      try {
        await play(data, mine);
      } catch (e) {
        console.warn('Audio playback failed', e);
        break;
      }
      if (mine !== turn) return;
      spoken++;
    }
    parts = parts.slice(spoken);
    if (!parts.length) return done();
  }
  if (mine !== turn) return;

  const synth = window.speechSynthesis;
  if (!synth) return done();
  const u = new SpeechSynthesisUtterance(parts.join(' '));
  const voices = synth.getVoices();
  // Uzbek voices are rare; Turkish is the closest widely installed Latin-script fallback
  const voice = voices.find((v) => v.lang.startsWith('uz')) ?? voices.find((v) => v.lang.startsWith('tr'));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'uz-UZ';
  u.onend = done;
  u.onerror = done;
  synth.speak(u);
}

/** Speech models accept WAV everywhere, unlike the browser's webm/mp4, so convert to 16 kHz mono. */
async function toWav(blob: Blob): Promise<Blob> {
  const decoded = await unlockAudio().decodeAudioData(await blob.arrayBuffer());
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const input = offline.createBufferSource();
  input.buffer = decoded;
  input.connect(offline.destination);
  input.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  tag(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Blob([view], { type: 'audio/wav' });
}

export async function transcribe(recording: Blob): Promise<string> {
  const blob = await toWav(recording);
  const audio = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.readAsDataURL(blob);
  });
  const res = await fetch('/api/voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'stt', audio, mime: blob.type }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error("Nutqni matnga aylantirib bo'lmadi");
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
