import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Clock,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  Send,
  SkipForward,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import '../workspace.css';
import { api, newIdempotencyKey } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSpeech } from '../hooks/useSpeech';
import AppShell from '../components/AppShell';
import EvaluationReport from '../components/EvaluationReport';
import { AnimatedBar, AudioVisualizer, EASE_ENTER, LivePulseDot, PageTransition } from '../components/MotionPrimitives';

const INTERVIEWER_INFO = {
  lisa: {
    name: 'Explorer Lisa',
    initials: 'L',
    role: 'Lead Technical & Behavioral Interviewer',
  },
  bob: {
    name: 'Empathetic Bob',
    initials: 'B',
    role: 'Principal Hiring Partner',
  },
};

export default function InterviewRoomPage() {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const { user, languages, refreshMe } = useAuth();
  const { pushToast, celebrateGamification } = useToast();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answer, setAnswer] = useState('');
  const [answerSource, setAnswerSource] = useState('text');
  const [submitting, setSubmitting] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showPanel, setShowPanel] = useState(true); // Open by default per 50/50 Meet split
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [turnSeconds, setTurnSeconds] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const lastSpokenRef = useRef('');

  // Embedded local webcam state for the candidate Meet tile
  const [camEnabled, setCamEnabled] = useState(false);
  const [camError, setCamError] = useState('');
  const videoRef = useRef(null);
  const camStreamRef = useRef(null);
  const chatEndRef = useRef(null);

  const activeLang = session?.language || 'en';
  const voiceKey = session?.interviewer?.key || 'lisa';
  const speech = useSpeech({
    language: activeLang,
    voiceProfile: voiceKey,
    speechLang: languages[activeLang]?.speech || 'en-US',
  });

  const stopCamera = useCallback(() => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamEnabled(false);
  }, []);

  const toggleCamera = useCallback(async () => {
    setCamError('');
    if (camEnabled) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera preview unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      camStreamRef.current = stream;
      setCamEnabled(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCamError('Camera permission denied.');
    }
  }, [camEnabled, stopCamera]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const loadSession = useCallback(async (id) => {
    setLoading(true);
    try {
      const s = await api.getPractice(id);
      setSession(s);
      setTabSwitches(s.tab_switch_count || 0);
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not load interview room', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    if (publicId) {
      loadSession(publicId);
    }
  }, [publicId, loadSession]);

  // Keep transcript scrolled cleanly
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [session?.interview_messages?.length, reduced]);

  // Track timers & tab switches
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return undefined;
    const t = setInterval(() => {
      setElapsedSeconds((v) => v + 1);
      setTurnSeconds((v) => v + 1);
    }, 1000);
    const onVis = () => {
      if (document.hidden) setTabSwitches((c) => c + 1);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [session?.public_id, session?.status]);

  // Speak new interviewer prompt automatically when enabled
  useEffect(() => {
    if (!autoSpeak || !session || session.status !== 'in_progress') return;
    const currentQ = session.questions?.[session.current_index]?.prompt || '';
    const lastInterviewerMsg = [...(session.interview_messages || [])]
      .reverse()
      .find((m) => m.speaker === 'interviewer')?.content;
    const textToSpeak = session.current_index === 0 && lastInterviewerMsg
      ? `${lastInterviewerMsg} ${currentQ}`
      : currentQ;
    if (textToSpeak && lastSpokenRef.current !== textToSpeak) {
      lastSpokenRef.current = textToSpeak;
      speech.speak(textToSpeak, session.interviewer?.key || 'lisa');
    }
  }, [autoSpeak, session, speech]);

  // Stop media cleanly if session transitions to completed/abandoned
  useEffect(() => {
    if (session && (session.status === 'completed' || session.status === 'abandoned')) {
      stopCamera();
      speech.stopPlayback();
    }
  }, [session?.status, stopCamera, speech]);

  const handleToggleRecord = async () => {
    if (speech.isRecording) {
      const res = await speech.stopRecording();
      if (res?.transcript) {
        setAnswer((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
        setAnswerSource('voice');
      }
    } else {
      speech.stopPlayback();
      await speech.startRecording();
    }
  };

  const handleSubmitTurn = async (e) => {
    e?.preventDefault();
    if (!session || submitting) return;
    const clean = answer.trim();
    const isInterview = session.mode === 'interview';
    if (isInterview && clean.length < 12) {
      pushToast({ tone: 'error', title: 'Answer too short', message: 'Speak or write at least 12 characters.' });
      return;
    }
    if (!isInterview && clean.length < 20) {
      pushToast({ tone: 'error', title: 'Answer too short', message: 'Write at least 20 characters.' });
      return;
    }

    setSubmitting(true);
    speech.stopPlayback();
    try {
      const res = isInterview
        ? await api.submitInterviewTurn(
            session.public_id,
            {
              answer: clean,
              response_seconds: turnSeconds,
              source: answerSource,
              tab_switch_count: tabSwitches,
            },
            newIdempotencyKey('turn')
          )
        : await api.submitPracticeAnswer(
            session.public_id,
            {
              answer: clean,
              response_seconds: turnSeconds,
              source: answerSource,
              skip: false,
              tab_switch_count: tabSwitches,
            },
            newIdempotencyKey('ans')
          );

      const updated = res.session || res;
      setSession(updated);
      setAnswer('');
      setAnswerSource('text');
      setTurnSeconds(0);

      if (res.interviewer_reply && autoSpeak && updated.status === 'in_progress') {
        const nextPrompt = updated.questions?.[updated.current_index]?.prompt || '';
        const spoken = `${res.interviewer_reply} ${nextPrompt}`.trim();
        lastSpokenRef.current = spoken;
        speech.speak(spoken, updated.interviewer?.key || 'lisa');
      }

      if (res.gamification) {
        celebrateGamification(res.gamification);
        refreshMe();
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not submit response', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    speech.stopPlayback();
    try {
      const res = await api.submitPracticeAnswer(
        session.public_id,
        { answer: '', skip: true, response_seconds: turnSeconds, tab_switch_count: tabSwitches },
        newIdempotencyKey('skip')
      );
      setSession(res);
      setAnswer('');
      setTurnSeconds(0);
      if (res.gamification) celebrateGamification(res.gamification);
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not skip prompt', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (targetStatus) => {
    if (!session) return;
    try {
      await api.patchPracticeStatus(session.public_id, {
        status: targetStatus,
        tab_switch_count: tabSwitches,
      });
      await loadSession(session.public_id);
      pushToast({ title: `Interview ${targetStatus.replace('_', ' ')}` });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Status change failed', message: err.message });
    }
  };

  if (loading) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="ps-app-root flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#c6f19d] mx-auto" />
            <p className="text-sm text-[#9aa39a] ps-mono">Joining 1-on-1 interview call…</p>
          </div>
        </div>
      </MotionConfig>
    );
  }

  if (!session) {
    return (
      <AppShell title="Session not found" subtitle="This interview session could not be loaded.">
        <Link to="/interview" className="ps-pill-btn ps-pill-btn--primary no-underline">
          Back to interview studio
        </Link>
      </AppShell>
    );
  }

  // Completed / Abandoned transitions cleanly to structured evaluation report inside AppShell
  if (session.status === 'completed' || session.status === 'abandoned') {
    return (
      <AppShell
        title="Interview report"
        subtitle={session.title}
        actions={
          <div className="flex items-center gap-2">
            <Link to="/history" className="ps-pill-btn ps-pill-btn--secondary no-underline">
              History
            </Link>
            <button
              type="button"
              onClick={() => navigate('/interview')}
              className="ps-pill-btn ps-pill-btn--primary"
            >
              New interview
            </button>
          </div>
        }
      >
        <PageTransition>
          <EvaluationReport session={session} onRestart={() => navigate('/interview')} />
        </PageTransition>
      </AppShell>
    );
  }

  const questions = session.questions || [];
  const currentQ = questions[session.current_index];
  const interviewer = session.interviewer || INTERVIEWER_INFO[voiceKey] || INTERVIEWER_INFO.lisa;
  const isPaused = session.status === 'paused';
  const progressPct = questions.length
    ? Math.round((session.current_index / questions.length) * 100)
    : 0;
  const limitSecs = session.time_limit_seconds || (session.interview_minutes || 5) * 60;
  const remainingSecs = Math.max(0, limitSecs - elapsedSeconds);
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const candidateName = user?.full_name || 'Candidate';
  const candidateInitials = candidateName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

  return (
    <MotionConfig reducedMotion="user">
      <div className="ps-app-root min-h-[100svh] flex flex-col bg-[#0b160c] text-white">
        {/* Compact Call Top Bar (zero navigation chrome for complete immersion) */}
        <header className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4 border-b border-white/10 bg-[#0f1f10]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/static/logo-mark.png"
              alt="PrepSage AI"
              width={158}
              height={158}
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-medium text-white truncate">{session.title}</h1>
                <LivePulseDot active={!isPaused} label={isPaused ? 'Paused' : 'In call'} />
              </div>
              <p className="text-[11px] text-[#9aa39a] ps-mono truncate">
                {interviewer.name} · {session.interview_type || 'mixed'} · {session.difficulty}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#162a17] border border-white/12 text-xs ps-mono">
              <span>Prompt {Math.min(session.current_index + 1, questions.length)}/{questions.length}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#162a17] border border-white/12 text-xs ps-mono text-white">
              <Clock className="w-3.5 h-3.5 text-[#c6f19d]" />
              <span>{fmtTime(remainingSecs)}</span>
            </div>
          </div>
        </header>

        {/* Main Stage: 50/50 Split Google Meet Video Grid + Open-by-Default Transcript Rail */}
        <main className="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
          {/* Meet Stage (Video Tiles + Closed Captions) */}
          <div className={`${showPanel ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-4 min-h-0`}>
            <AnimatedBar percent={progressPct} height={4} />

            {/* Equal 50/50 Meet Tiles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-[280px] sm:min-h-[340px]">
              {/* Left 50%: AI Interviewer Video Tile */}
              <motion.div
                layout={!reduced}
                className={`relative rounded-2xl overflow-hidden flex flex-col items-center justify-center p-6 border transition-colors ${
                  speech.isSpeaking
                    ? 'border-[#c6f19d] shadow-[0_0_0_2px_rgba(198,241,157,0.22)]'
                    : 'border-white/12'
                }`}
                style={{
                  background: 'radial-gradient(circle at 50% 42%, rgba(198, 241, 157, 0.14), #132514 68%)',
                }}
              >
                {/* Animated Aura & Avatar */}
                <div className="relative flex items-center justify-center">
                  {speech.isSpeaking && !reduced && (
                    <>
                      <motion.span
                        animate={{ scale: [1, 1.38, 1], opacity: [0.45, 0, 0.45] }}
                        transition={{ repeat: Infinity, duration: 1.8, ease: 'easeOut' }}
                        className="absolute w-24 h-24 rounded-full border border-[#c6f19d]/60"
                      />
                      <motion.span
                        animate={{ scale: [1, 1.62, 1], opacity: [0.25, 0, 0.25] }}
                        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeOut', delay: 0.2 }}
                        className="absolute w-24 h-24 rounded-full border border-[#c6f19d]/40"
                      />
                    </>
                  )}
                  <motion.div
                    animate={speech.isSpeaking && !reduced ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                    transition={{ repeat: speech.isSpeaking ? Infinity : 0, duration: 1.2 }}
                    className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center text-3xl font-semibold shadow-xl"
                    style={{ backgroundColor: '#c6f19d', color: '#0f1f10' }}
                  >
                    {interviewer.initials || 'L'}
                  </motion.div>
                </div>

                <div className="mt-4 text-center space-y-1">
                  <p className="text-base font-medium text-white">{interviewer.name}</p>
                  <p className="text-xs text-[#9aa39a]">{interviewer.role || 'AI Interviewer'}</p>
                </div>

                <div className="mt-4">
                  <AudioVisualizer levels={speech.levels} active={speech.isSpeaking} />
                </div>

                {/* Meet Overlay Badges */}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => currentQ?.prompt && speech.speak(currentQ.prompt, voiceKey)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 hover:bg-black/75 border border-white/15 text-[11px] text-white cursor-pointer"
                    title="Replay interviewer voice"
                  >
                    <Volume2 className="w-3 h-3 text-[#c6f19d]" /> Replay
                  </button>
                </div>

                <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-sm text-xs">
                  <span className={`w-2 h-2 rounded-full ${speech.isSpeaking ? 'bg-[#c6f19d]' : 'bg-white/45'}`} />
                  <span>{interviewer.name}</span>
                  <span className="text-[#9aa39a]">· {speech.isSpeaking ? 'Speaking' : 'Listening'}</span>
                </div>
              </motion.div>

              {/* Right 50%: Candidate Webcam / Self-View Tile */}
              <motion.div
                layout={!reduced}
                className={`relative rounded-2xl overflow-hidden flex flex-col items-center justify-center border transition-colors bg-[#09140a] ${
                  speech.isRecording
                    ? 'border-[#c6f19d] shadow-[0_0_0_2px_rgba(198,241,157,0.28)]'
                    : 'border-white/12'
                }`}
              >
                {camEnabled ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="p-6 text-center space-y-3">
                    <div
                      className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full mx-auto flex items-center justify-center text-2xl font-medium border transition-colors ${
                        speech.isRecording
                          ? 'bg-[#c6f19d]/20 border-[#c6f19d] text-[#c6f19d]'
                          : 'bg-[#162a17] border-white/15 text-white'
                      }`}
                    >
                      {candidateInitials}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{candidateName} (You)</p>
                      <p className="text-xs text-[#9aa39a] mt-0.5">
                        {camError || 'Camera paused — toggle video below anytime'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Live mic level overlay */}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  {speech.isRecording ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/85 text-white text-[11px] ps-mono">
                      <Mic className="w-3 h-3 animate-pulse" /> Recording
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 text-[#9aa39a] text-[11px] ps-mono">
                      <MicOff className="w-3 h-3" /> Muted
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-sm text-xs">
                  <span>{candidateName} (You)</span>
                </div>
              </motion.div>
            </div>

            {/* Live Closed-Caption Bar */}
            {currentQ && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentQ.index}
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: EASE_ENTER }}
                  className="ps-surface px-5 py-4 border-[#c6f19d]/25 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] ps-mono">
                    <span className="inline-flex items-center gap-1.5 text-[#c6f19d] uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" />
                      {currentQ.kind === 'follow_up' ? 'Adaptive follow-up caption' : 'Live prompt caption'}
                    </span>
                    <span className="text-[#9aa39a]">{currentQ.focus || 'Core competency'}</span>
                  </div>
                  <p className="text-base sm:text-lg text-white leading-snug font-normal">
                    {currentQ.prompt}
                  </p>
                  {currentQ.guidance && (
                    <p className="text-xs text-[#9aa39a]">Coach tip: {currentQ.guidance}</p>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {/* Right Open-by-Default Transcript & Response Rail */}
          {showPanel && (
            <aside className="lg:col-span-4 ps-surface flex flex-col max-h-[68vh] lg:max-h-[calc(100svh-164px)] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-medium text-white">Transcript & Reply</h2>
                  <p className="text-[11px] text-[#9aa39a] ps-mono">
                    {session.answered_count || 0} graded
                    {tabSwitches > 0 ? ` · ${tabSwitches} focus switches` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPanel(false)}
                  className="text-xs text-[#9aa39a] hover:text-white cursor-pointer"
                >
                  Hide
                </button>
              </div>

              {/* Messages + Per-turn Grades */}
              <div className="flex-1 overflow-y-auto ps-scroll p-4 space-y-3">
                {tabSwitches > 0 && (
                  <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Focus switches noted: {tabSwitches}
                  </div>
                )}

                {(session.interview_messages || []).map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl p-3 text-xs sm:text-sm leading-relaxed ${
                      msg.speaker === 'user'
                        ? 'bg-[#c6f19d]/12 border border-[#c6f19d]/25 text-white ml-4'
                        : 'bg-[#0f1f10]/85 border border-white/10 text-white/90 mr-4'
                    }`}
                  >
                    <span className="block text-[10px] ps-mono uppercase tracking-wider text-[#9aa39a] mb-1">
                      {msg.speaker === 'user' ? 'You' : interviewer.name}
                    </span>
                    {msg.content}
                  </div>
                ))}

                {(session.responses || []).length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <p className="text-[11px] ps-mono text-[#9aa39a] uppercase tracking-wider">Scoreboard</p>
                    {session.responses.map((r) => (
                      <div key={r.index} className="ps-surface-subtle p-2.5 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-white">Prompt {r.number}</span>
                          <span className="ps-mono text-[#c6f19d]">
                            {r.is_skipped ? 'Skipped' : `${r.score}/${r.max_score}`}
                          </span>
                        </div>
                        {r.feedback && <p className="text-[11px] text-[#9aa39a]">{r.feedback}</p>}
                      </div>
                    ))}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Reply Composer */}
              <form onSubmit={handleSubmitTurn} className="p-3.5 border-t border-white/10 bg-[#0f1f10]/70 space-y-2.5">
                {speech.speechError && (
                  <p className="text-[11px] text-amber-300">{speech.speechError}</p>
                )}
                <textarea
                  rows={3}
                  disabled={isPaused || submitting}
                  className="ps-input min-h-[76px] text-sm"
                  placeholder={isPaused ? 'Resume call to continue…' : 'Speak using the Mic button or type your answer here…'}
                  value={answer}
                  onChange={(e) => {
                    setAnswer(e.target.value);
                    setAnswerSource('text');
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] ps-mono text-[#9aa39a]">
                    {speech.isTranscribing ? 'Transcribing…' : `${answer.trim().length} chars · ${turnSeconds}s`}
                  </span>
                  <button
                    type="submit"
                    disabled={isPaused || submitting || speech.isTranscribing || !answer.trim()}
                    className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Send className="w-3.5 h-3.5" /> Submit</>}
                  </button>
                </div>
              </form>
            </aside>
          )}
        </main>

        {/* Bottom Floating Google Meet Control Dock */}
        <footer className="pb-4 pt-2 px-4 flex justify-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 py-2.5 rounded-full bg-[#162a17]/95 backdrop-blur-md border border-white/14 shadow-2xl">
            <button
              type="button"
              disabled={isPaused || speech.isTranscribing}
              onClick={handleToggleRecord}
              className={`h-11 px-4 rounded-full inline-flex items-center gap-2 text-xs font-medium transition-all cursor-pointer disabled:opacity-45 ${
                speech.isRecording
                  ? 'bg-red-500 text-white'
                  : 'bg-[#c6f19d] text-[#0f1f10] hover:bg-[#d4f6b3]'
              }`}
              title={speech.isRecording ? 'Stop recording' : 'Speak answer'}
            >
              {speech.isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{speech.isRecording ? 'Stop mic' : speech.isTranscribing ? 'Transcribing…' : 'Speak'}</span>
            </button>

            <button
              type="button"
              onClick={toggleCamera}
              className={`h-11 w-11 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                camEnabled
                  ? 'bg-white/12 border-white/25 text-white'
                  : 'bg-transparent border-white/15 text-[#9aa39a] hover:text-white'
              }`}
              title={camEnabled ? 'Turn off camera' : 'Turn on camera'}
              aria-label={camEnabled ? 'Turn off camera' : 'Turn on camera'}
            >
              {camEnabled ? <Video className="w-4 h-4 text-[#c6f19d]" /> : <VideoOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{camEnabled ? 'Cam on' : 'Cam off'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (autoSpeak) speech.stopPlayback();
                setAutoSpeak((v) => !v);
              }}
              className={`h-11 w-11 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                autoSpeak
                  ? 'bg-white/12 border-white/25 text-white'
                  : 'bg-transparent border-white/15 text-[#9aa39a] hover:text-white'
              }`}
              title="Toggle voice playback"
              aria-label="Toggle voice playback"
            >
              {autoSpeak ? <Volume2 className="w-4 h-4 text-[#c6f19d]" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden sm:inline">Voice</span>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange(isPaused ? 'in_progress' : 'paused')}
              className="h-11 w-11 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border border-white/15 text-[#9aa39a] hover:text-white cursor-pointer"
              title={isPaused ? 'Resume interview' : 'Pause interview'}
              aria-label={isPaused ? 'Resume interview' : 'Pause interview'}
            >
              {isPaused ? <Play className="w-4 h-4 text-[#c6f19d]" /> : <Pause className="w-4 h-4" />}
              <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              disabled={isPaused || submitting}
              onClick={handleSkip}
              className="h-11 w-11 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border border-white/15 text-[#9aa39a] hover:text-white cursor-pointer disabled:opacity-45"
              title="Skip prompt"
              aria-label="Skip prompt"
            >
              <SkipForward className="w-4 h-4" />
              <span className="hidden sm:inline">Skip</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPanel((v) => !v)}
              className={`h-11 w-11 sm:w-auto sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                showPanel
                  ? 'bg-[#c6f19d]/15 border-[#c6f19d]/40 text-[#c6f19d]'
                  : 'border-white/15 text-[#9aa39a] hover:text-white'
              }`}
              title="Toggle transcript & reply drawer"
              aria-label="Toggle transcript & reply drawer"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Transcript</span>
            </button>

            <button
              type="button"
              onClick={() => handleStatusChange('abandoned')}
              className="h-11 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium bg-red-600 hover:bg-red-500 text-white transition-colors cursor-pointer"
              title="Leave & score session"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End call</span>
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
