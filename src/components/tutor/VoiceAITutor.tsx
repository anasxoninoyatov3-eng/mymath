import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2, Loader2 } from 'lucide-react';
import { Tex } from '@/components/Tex';
import { askTutor, ONE_HINT_RULE } from '@/lib/tutorApi';
import { speak, stopSpeaking, speechRecognitionCtor, spokenNumber, transcribe, voiceCaps, VoiceCaps } from '@/lib/voice';
import type { TutorContext } from './TutorHub';

type Mode = 'idle' | 'listening' | 'thinking' | 'speaking';
const STATUS: Record<Mode, string> = { idle: 'Tayyor', listening: 'Tinglayapman', thinking: "O'ylayapman", speaking: 'Gapiryapman' };

function Waveform({ mode, analyser }: { mode: Mode; analyser: React.RefObject<AnalyserNode | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const data = new Uint8Array(128);
    let frame = 0;
    const draw = (t: number) => {
      const { width, height } = canvas.current!;
      ctx.clearRect(0, 0, width, height);
      const live = mode === 'listening' && analyser.current;
      if (live) analyser.current!.getByteFrequencyData(data);
      for (let i = 0; i < 48; i++) {
        const level = live ? data[i + 2] / 255
          : mode === 'speaking' ? 0.25 + 0.35 * Math.abs(Math.sin(t / 130 + i * 0.6) * Math.sin(t / 410 + i * 0.17))
          : mode === 'thinking' ? 0.08 + 0.12 * Math.max(0, Math.sin(t / 160 - i * 0.25))
          : 0.04;
        const h = Math.max(2, level * height);
        ctx.fillStyle = mode === 'listening' ? '#06b6d4' : '#f59e0b';
        ctx.fillRect(i * (width / 48), (height - h) / 2, width / 48 - 4, h);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mode, analyser]);
  return <canvas ref={canvas} width={576} height={96} className="h-12 w-full" aria-hidden />;
}

export function VoiceAITutor(context: TutorContext) {
  const [mode, setMode] = useState<Mode>('idle');
  const [heard, setHeard] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [caps, setCaps] = useState<VoiceCaps>({ tts: false, stt: false });
  const analyser = useRef<AnalyserNode | null>(null);
  const session = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const latest = useRef(context);
  latest.current = context;
  const capsRef = useRef(caps);
  capsRef.current = caps;
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    voiceCaps().then((c) => alive.current && setCaps(c));
    return () => { alive.current = false; session.current?.abort(); stopSpeaking(); };
  }, []);

  const say = (text: string) => {
    setReply(text);
    setMode('speaking');
    speak(text, capsRef.current, () => alive.current && setMode('idle'));
  };

  const respond = async (text: string) => {
    if (!alive.current) return;
    if (!text.trim()) { setMode('idle'); return; }
    setHeard(text);
    setMode('thinking');
    const { step, problem, hintCount, showHint, submit } = latest.current;
    if (!step) return say("Masala yechildi. Keyingisiga o'ting.");

    if (/maslahat|yordam|bilmay|tushunma/i.test(text)) {
      showHint();
      return say(step.hints[Math.min(hintCount, step.hints.length - 1)]);
    }
    const n = spokenNumber(text);
    if (n !== null && (/javob|teng/i.test(text) || text.trim().split(/\s+/).length <= 3)) {
      return say(submit(String(n)) ? `To'g'ri. ${step.done}` : `${n} emas. ${step.hints[0]}`);
    }
    const ai = await askTutor(ONE_HINT_RULE, `Masala: ${problem.statement}\nQadam: ${step.ask}\nO'quvchi ovoz bilan aytdi: "${text}"`);
    if (alive.current) say(ai?.split('\n')[0] ?? `Keling, shu qadamga qaytamiz. ${step.hints[0]}`);
  };

  const start = async () => {
    setError(''); setHeard(''); stopSpeaking();
    const Recognition = speechRecognitionCtor();
    if (!caps.stt && !Recognition) {
      setError("Bu brauzerda ovozni tanish yo'q. Chrome yoki Edge ishlating, yoki pastga yozing.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('Mikrofonga ruxsat berilmadi.');
      return;
    }
    if (!alive.current) { stream.getTracks().forEach((t) => t.stop()); return; }
    const audio = new AudioContext();
    analyser.current = audio.createAnalyser();
    analyser.current.fftSize = 256;
    audio.createMediaStreamSource(stream).connect(analyser.current);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      stream.getTracks().forEach((t) => t.stop());
      void audio.close();
      analyser.current = null;
    };
    setMode('listening');

    if (caps.stt) {
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      let aborted = false;
      const limit = window.setTimeout(() => recorder.state === 'recording' && recorder.stop(), 20000);
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        clearTimeout(limit);
        release();
        if (aborted) return;
        setMode('thinking');
        try { await respond(await transcribe(new Blob(chunks, { type: recorder.mimeType }))); }
        catch (e) { setError(e instanceof Error ? e.message : 'Xatolik'); setMode('idle'); }
      };
      recorder.start();
      session.current = {
        stop: () => recorder.state === 'recording' && recorder.stop(),
        abort: () => { aborted = true; if (recorder.state === 'recording') recorder.stop(); },
      };
    } else {
      const rec = new Recognition();
      rec.lang = 'uz-UZ';
      rec.interimResults = false;
      let got = false;
      rec.onresult = (e: any) => { got = true; void respond(e.results[0][0].transcript); };
      rec.onerror = (e: any) => setError(e.error === 'language-not-supported'
        ? "Brauzer o'zbekcha tanishni qo'llamaydi. Server STT (UzbekVoice) ni ulang yoki yozing."
        : `Ovoz tanilmadi (${e.error}).`);
      rec.onend = () => { release(); if (!got && alive.current) setMode('idle'); };
      rec.start();
      session.current = { stop: () => rec.stop(), abort: () => { rec.onresult = null; rec.abort(); release(); } };
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-rule bg-ink p-3">
        <Waveform mode={mode} analyser={analyser} />
        <p className="label mt-2 flex items-center gap-2" aria-live="polite">
          {mode === 'thinking' && <Loader2 size={12} className="animate-spin" />}{STATUS[mode]}
        </p>
      </div>
      {mode === 'listening' ? (
        <button className="btn w-full !border-cyan" onClick={() => session.current?.stop()}><Square size={15} /> To'xtatish</button>
      ) : (
        <button className="btn btn-amber w-full" onClick={start} disabled={mode === 'thinking'}><Mic size={15} /> Fikringizni ayting</button>
      )}
      <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget.elements.namedItem('say') as HTMLInputElement; void respond(f.value); f.value = ''; }}>
        <input name="say" className="field" placeholder="Yoki yozing: maslahat ber / javob besh" aria-label="Ustozga yozish" />
      </form>
      {error && <p className="border-l-2 border-bad pl-3 text-sm" role="alert">{error}</p>}
      {heard && <p className="text-sm text-muted">Siz: {heard}</p>}
      {reply && (
        <div className="flex gap-2 border-l-2 border-amber bg-raised px-3 py-2 text-sm">
          <Tex className="flex-1">{reply}</Tex>
          <button onClick={() => say(reply)} aria-label="Qayta eshitish" className="self-start text-amber"><Volume2 size={15} /></button>
        </div>
      )}
      <p className="text-xs text-muted">Ovoz manbai: {caps.stt ? 'UzbekVoice (server)' : 'brauzer nutq xizmati'} / {caps.tts ? 'ElevenLabs (server)' : 'brauzer ovozi'}.</p>
    </div>
  );
}
