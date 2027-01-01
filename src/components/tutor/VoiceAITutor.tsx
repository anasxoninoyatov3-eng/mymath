import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Send, Loader2, Mic } from 'lucide-react';
import { Tex } from '@/components/Tex';
import { askTutor } from '@/lib/tutorApi';
import {
  speak, stopSpeaking, unlockAudio, loudness, speechRecognitionCtor, spokenNumber, transcribe, voiceCaps, VoiceCaps,
} from '@/lib/voice';
import { VoiceOrb, VoiceMode } from './VoiceOrb';
import type { TutorContext } from './TutorHub';

const STATUS: Record<VoiceMode, string> = { idle: 'Tayyor', listening: 'Tinglayapman', thinking: "O'ylayapman", speaking: 'Gapiryapman' };

const VOICE_RULE =
  "Sen matematika ustozisan va o'quvchi bilan ovozli suhbatlashyapsan. Faqat o'zbek tilida, jonli va samimiy, " +
  "ko'pi bilan ikkita qisqa gap bilan javob ber. Yakuniy javobni aytma, o'quvchini keyingi mayda qadamga yetakla. " +
  'Formulalarni $...$ ichida yoz. Emoji ishlatma.';

interface Line { who: 'me' | 'tutor'; text: string }

export function VoiceAITutor(context: TutorContext) {
  const [mode, setMode] = useState<VoiceMode>('idle');
  const [inCall, setInCall] = useState(false);
  const [log, setLog] = useState<Line[]>([]);
  const [error, setError] = useState('');
  const [caps, setCaps] = useState<VoiceCaps>({ tts: false, stt: false });
  const latest = useRef(context);
  latest.current = context;
  const capsRef = useRef(caps);
  capsRef.current = caps;
  const lines = useRef<Line[]>([]);
  const call = useRef(false);
  const alive = useRef(true);
  const mic = useRef<AnalyserNode | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const cancelListening = useRef<() => void>(() => {});
  const silentRounds = useRef(0);
  const logEnd = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  const releaseTalk = useRef<() => void>(() => {});
  const [held, setHeld] = useState(false);

  const add = (who: Line['who'], text: string) => {
    lines.current = [...lines.current, { who, text }].slice(-30);
    setLog(lines.current);
  };

  const hangUp = () => {
    call.current = false;
    cancelListening.current();
    stopSpeaking();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    mic.current = null;
    setInCall(false);
    setMode('idle');
  };

  useEffect(() => {
    alive.current = true;
    voiceCaps().then((c) => alive.current && setCaps(c));
    return () => {
      alive.current = false;
      call.current = false;
      cancelListening.current();
      stopSpeaking();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'nearest' }); }, [log]);

  /** Speaks a reply; during a call the microphone opens again as soon as it ends. */
  const say = (text: string) => {
    if (!alive.current) return;
    cancelListening.current();
    add('tutor', text);
    setMode('speaking');
    void speak(text, capsRef.current, () => {
      if (!alive.current) return;
      if (call.current) listen(); else setMode('idle');
    });
  };

  const respond = async (text: string) => {
    if (!alive.current) return;
    cancelListening.current();
    stopSpeaking();
    add('me', text);
    setMode('thinking');
    const { step, stepIndex, problem, hintCount, showHint, submit } = latest.current;
    if (!step) return say("Bu masala yechildi. Keyingisiga o'ting.");

    if (/maslahat|yordam|bilmay|tushunma/i.test(text)) {
      showHint();
      return say(step.hints[Math.min(hintCount, step.hints.length - 1)]);
    }
    const n = spokenNumber(text);
    if (n !== null && (/javob|teng/i.test(text) || text.trim().split(/\s+/).length <= 3)) {
      if (!submit(String(n))) return say(`${n} emas. ${step.hints[0]}`);
      const next = problem.steps[stepIndex + 1];
      return say(`To'g'ri. ${step.done} ${next ? next.ask : 'Masala yechildi, barakalla.'}`);
    }
    const history = lines.current.slice(-7, -1).map((l) => `${l.who === 'me' ? "O'quvchi" : 'Ustoz'}: ${l.text}`).join('\n');
    const ai = await askTutor(VOICE_RULE, `Masala: ${problem.statement}\nHozirgi qadam: ${step.ask}\n${history}\nO'quvchi: ${text}\nUstoz:`);
    if (alive.current) say(ai ?? `Keling, shu qadamga qaytamiz. ${step.hints[0]}`);
  };

  const fail = (message: string) => {
    hangUp();
    setError(message);
  };

  /** One turn of the student: ends by itself after a pause, no button needed. */
  const listen = () => {
    if (!call.current || !alive.current || !stream.current || !mic.current) return;
    cancelListening.current();
    setMode('listening');
    const analyser = mic.current;

    if (!capsRef.current.stt) {
      const Recognition = speechRecognitionCtor();
      const rec = new Recognition();
      rec.lang = 'uz-UZ';
      let got = false, cancelled = false;
      rec.onresult = (e: any) => { got = true; silentRounds.current = 0; void respond(e.results[0][0].transcript); };
      rec.onerror = (e: any) => {
        if (cancelled || e.error === 'no-speech' || e.error === 'aborted') return;
        fail(e.error === 'language-not-supported'
          ? "Brauzer o'zbekcha tanishni qo'llamaydi. Chrome ishlating yoki pastga yozing."
          : `Ovoz tanilmadi (${e.error}).`);
      };
      rec.onend = () => {
        if (cancelled || got || !call.current) return;
        if (++silentRounds.current >= 5) return hangUp();
        listen();
      };
      cancelListening.current = () => { cancelled = true; rec.abort(); };
      rec.start();
      return;
    }

    const recorder = new MediaRecorder(stream.current);
    const chunks: Blob[] = [];
    let cancelled = false, spoke = false, floor = 0.05;
    const began = Date.now();
    let lastSound = began;
    const watch = window.setInterval(() => {
      const level = loudness(analyser);
      const now = Date.now();
      floor = Math.min(floor * 1.02 + 0.001, level); // follows the room's background noise
      if (level > Math.max(0.08, floor * 3)) { spoke = true; lastSound = now; }
      const pause = spoke && now - lastSound > 1200;
      if ((pause || (!spoke && now - began > 8000) || now - began > 20000) && recorder.state === 'recording') recorder.stop();
    }, 60);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      clearInterval(watch);
      if (cancelled || !call.current) return;
      if (!spoke) {
        if (++silentRounds.current >= 5) return hangUp();
        return listen();
      }
      silentRounds.current = 0;
      setMode('thinking');
      try {
        const text = await transcribe(new Blob(chunks, { type: recorder.mimeType }));
        if (cancelled || !call.current) return;
        if (text.trim()) await respond(text); else listen();
      } catch (e) {
        fail(e instanceof Error ? e.message : 'Xatolik');
      }
    };
    cancelListening.current = () => {
      cancelled = true;
      clearInterval(watch);
      if (recorder.state === 'recording') recorder.stop();
    };
    recorder.start();
  };

  /** Asks for the microphone once and wires it to the level meter. */
  const openMic = async (): Promise<boolean> => {
    setError('');
    if (!caps.stt && !speechRecognitionCtor()) {
      setError("Bu brauzerda ovozni tanish yo'q. Chrome yoki Edge ishlating, yoki pastga yozing.");
      return false;
    }
    const audio = unlockAudio();
    if (stream.current) return true;
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setError('Mikrofonga ruxsat berilmadi.');
      return false;
    }
    if (!alive.current) { media.getTracks().forEach((t) => t.stop()); return false; }
    stream.current = media;
    mic.current = audio.createAnalyser();
    mic.current.fftSize = 512;
    audio.createMediaStreamSource(media).connect(mic.current);
    return true;
  };

  /** Push to talk: records for exactly as long as the button is held. */
  const pressTalk = async () => {
    if (holding.current || mode === 'thinking') return;
    holding.current = true;
    setHeld(true);
    cancelListening.current();
    stopSpeaking();
    if (!(await openMic()) || !holding.current) { setMode('idle'); return; }
    setMode('listening');
    const failed = () => { setError("Ovoz tanilmadi. Yana urinib ko'ring."); setMode('idle'); };

    if (!capsRef.current.stt) {
      const Recognition = speechRecognitionCtor();
      const rec = new Recognition();
      rec.lang = 'uz-UZ';
      let got = false;
      rec.onresult = (e: any) => { got = true; void respond(e.results[0][0].transcript); };
      rec.onerror = failed;
      rec.onend = () => { if (!got && alive.current) setMode('idle'); };
      releaseTalk.current = () => rec.stop();
      cancelListening.current = () => { rec.onresult = rec.onend = rec.onerror = null; rec.abort(); };
      rec.start();
      return;
    }

    const recorder = new MediaRecorder(stream.current!);
    const chunks: Blob[] = [];
    let cancelled = false;
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      if (cancelled || !alive.current) return;
      setMode('thinking');
      try {
        const text = await transcribe(new Blob(chunks, { type: recorder.mimeType }));
        if (cancelled) return;
        if (text.trim()) await respond(text); else if (call.current) listen(); else setMode('idle');
      } catch {
        failed();
      }
    };
    const stop = () => { if (recorder.state === 'recording') recorder.stop(); };
    releaseTalk.current = stop;
    cancelListening.current = () => { cancelled = true; stop(); };
    recorder.start();
  };

  const letGo = () => {
    if (!holding.current) return;
    holding.current = false;
    setHeld(false);
    releaseTalk.current();
  };

  const startCall = async () => {
    if (!(await openMic())) return;
    call.current = true;
    silentRounds.current = 0;
    setInCall(true);
    const { step } = latest.current;
    say(step ? `Assalomu alaykum! Birga yechamiz. ${step.ask}` : "Bu masala yechilgan. Keyingisiga o'ting.");
  };

  /** Tapping the face cuts the tutor off and hands the turn to the student. */
  const interrupt = () => {
    if (mode !== 'speaking') return;
    stopSpeaking();
    if (call.current) listen(); else setMode('idle');
  };

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-gradient-to-b from-brand-soft to-surface p-3 text-center">
        <button type="button" onClick={interrupt} className="block w-full" aria-label={mode === 'speaking' ? "Ustozni to'xtatib, gapirish" : 'Ustoz'}>
          <VoiceOrb mode={mode} mic={mic} />
        </button>
        <p className="label flex items-center justify-center gap-2" aria-live="polite">
          {mode === 'thinking' && <Loader2 size={12} className="animate-spin" />}{STATUS[mode]}
        </p>
        {mode === 'speaking' && inCall && <p className="mt-1 text-xs text-muted">Gapni bo'lish uchun sharchaga bosing</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {inCall ? (
          <button className="btn !border-bad/40 !text-bad" onClick={hangUp}><PhoneOff size={16} /> Tugatish</button>
        ) : (
          <button className="btn btn-primary" onClick={startCall}><Phone size={16} /> Erkin suhbat</button>
        )}
        <button
          className={`btn touch-none select-none ${held ? '!border-mint !bg-mint-soft' : ''}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); void pressTalk(); }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); void pressTalk(); } }}
          onKeyUp={letGo}
          onContextMenu={(e) => e.preventDefault()}
        >
          <Mic size={16} /> {held ? 'Gapiring' : 'Bosib turing'}
        </button>
      </div>
      {error && <p className="border-l-2 border-bad pl-3 text-sm" role="alert">{error}</p>}

      {log.length > 0 && (
        <div className="max-h-52 space-y-2 overflow-y-auto">
          {log.map((l, i) => (
            <div key={i} className={l.who === 'me' ? 'ml-8 rounded-2xl rounded-br-md bg-brand px-4 py-2 text-right text-sm text-white' : 'mr-6 rounded-2xl rounded-bl-md bg-tint px-4 py-2 text-sm'}>
              <Tex>{l.text}</Tex>
            </div>
          ))}
          <div ref={logEnd} />
        </div>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem('say') as HTMLInputElement;
          const text = input.value.trim();
          if (!text || mode === 'thinking') return;
          input.value = '';
          unlockAudio();
          void respond(text);
        }}
      >
        <input name="say" className="field" placeholder="Yoki yozing: maslahat ber / javob besh" aria-label="Ustozga yozish" />
        <button className="btn" aria-label="Yuborish"><Send size={15} /></button>
      </form>
      {!caps.tts && <p className="text-xs text-muted">Hozir brauzer ovozi ishlayapti: server ovozi ulanmagan.</p>}
    </div>
  );
}
