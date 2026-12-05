import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';

/**
 * Unified speech hook:
 * - Microphone recording via MediaRecorder + Web Audio AnalyserNode (live frequency levels)
 * - Transcribes via /api/speech/transcribe with seamless browser SpeechRecognition fallback
 * - Synthesizes via /api/speech/synthesize and decodes base64 WAV via AudioContext (CSP-clean)
 *   with window.speechSynthesis fallback.
 */
export function useSpeech({ language = 'en', voiceProfile = 'lisa', speechLang = 'en-US' } = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [levels, setLevels] = useState(Array(16).fill(0.12));
  const [speechError, setSpeechError] = useState('');

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const browserTranscriptRef = useRef('');
  const audioCtxRef = useRef(null);
  const currentSourceRef = useRef(null);
  const rafRef = useRef(0);

  const stopMeter = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    setLevels(Array(16).fill(0.12));
  }, []);

  const stopPlayback = useCallback(() => {
    if (currentSourceRef.current) {
      try {
        currentSourceRef.current.stop();
      } catch {
        // already stopped
      }
      currentSourceRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    stopMeter();
  }, [stopMeter]);

  useEffect(() => {
    return () => {
      stopPlayback();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [stopPlayback]);

  const startRecording = useCallback(async () => {
    setSpeechError('');
    browserTranscriptRef.current = '';
    if (!navigator.mediaDevices?.getUserMedia) {
      setSpeechError('Microphone access is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live level analyser
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') await ctx.resume();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          const next = [];
          for (let i = 0; i < 16; i += 1) {
            const val = (dataArray[i] || 0) / 255;
            next.push(Math.max(0.12, Math.min(1, val * 1.35)));
          }
          setLevels(next);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      // Parallel browser SpeechRecognition as live/fallback capture
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.lang = speechLang || 'en-US';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let text = '';
            for (let i = 0; i < event.results.length; i += 1) {
              text += event.results[i][0].transcript + ' ';
            }
            browserTranscriptRef.current = text.trim();
          };
          rec.onerror = () => {};
          rec.start();
          recognitionRef.current = rec;
        } catch {
          recognitionRef.current = null;
        }
      }

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(250);
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setSpeechError('Microphone permission was denied or unavailable.');
    }
  }, [speechLang]);

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        setIsRecording(false);
        stopMeter();
        resolve({ transcript: browserTranscriptRef.current.trim(), service: 'browser' });
        return;
      }

      recorder.onstop = async () => {
        setIsRecording(false);
        stopMeter();
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // ignore
          }
          recognitionRef.current = null;
        }

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];

        if (blob.size < 400) {
          resolve({ transcript: browserTranscriptRef.current.trim(), service: 'browser' });
          return;
        }

        setIsTranscribing(true);
        try {
          const res = await api.transcribeAudio(blob, language);
          if (res?.success && res?.transcript) {
            resolve({ transcript: res.transcript.trim(), service: res.service || 'groq-whisper' });
          } else if (browserTranscriptRef.current.trim()) {
            resolve({ transcript: browserTranscriptRef.current.trim(), service: 'browser' });
          } else {
            if (res?.error) setSpeechError(res.error);
            resolve({ transcript: '', service: res?.service || 'browser' });
          }
        } catch (err) {
          if (browserTranscriptRef.current.trim()) {
            resolve({ transcript: browserTranscriptRef.current.trim(), service: 'browser' });
          } else {
            setSpeechError(err.message || 'Could not transcribe recording.');
            resolve({ transcript: '', service: 'error' });
          }
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.stop();
    });
  }, [language, stopMeter]);

  const speak = useCallback(async (text, overrideProfile = null) => {
    const clean = (text || '').trim();
    if (!clean) return;
    stopPlayback();
    setIsSpeaking(true);

    const browserSpeak = (langTag) => {
      if (!window.speechSynthesis) {
        setIsSpeaking(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = langTag || speechLang || 'en-US';
      utter.rate = 1.0;
      utter.onend = () => {
        setIsSpeaking(false);
        stopMeter();
      };
      utter.onerror = () => {
        setIsSpeaking(false);
        stopMeter();
      };
      // Gentle synthetic pulse while browser speaks
      const pulse = () => {
        setLevels(Array.from({ length: 16 }, (_, i) => 0.25 + 0.55 * Math.abs(Math.sin(Date.now() / 160 + i * 0.6))));
        rafRef.current = requestAnimationFrame(pulse);
      };
      pulse();
      window.speechSynthesis.speak(utter);
    };

    try {
      const res = await api.synthesizeSpeech(clean, language, overrideProfile || voiceProfile);
      if (res?.success && res?.audio_data) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') await ctx.resume();

          const bin = atob(res.audio_data);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);

          const audioBuffer = await ctx.decodeAudioData(bytes.buffer);
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyser.connect(ctx.destination);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(dataArray);
            setLevels(Array.from({ length: 16 }, (_, i) => Math.max(0.15, Math.min(1, ((dataArray[i] || 0) / 255) * 1.4))));
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();

          source.onended = () => {
            currentSourceRef.current = null;
            setIsSpeaking(false);
            stopMeter();
          };
          currentSourceRef.current = source;
          source.start(0);
          return;
        }
      }
      browserSpeak(res?.speech_language || speechLang);
    } catch {
      browserSpeak(speechLang);
    }
  }, [language, speechLang, stopMeter, stopPlayback, voiceProfile]);

  return {
    isRecording,
    isTranscribing,
    isSpeaking,
    levels,
    speechError,
    startRecording,
    stopRecording,
    speak,
    stopPlayback,
  };
}
