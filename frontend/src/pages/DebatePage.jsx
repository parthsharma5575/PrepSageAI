import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scale, Users, Hand, Send, Flag, Loader2, Award, Clock } from 'lucide-react';
import { api, newIdempotencyKey } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSpeech } from '../hooks/useSpeech';
import AppShell from '../components/AppShell';
import VoiceControls from '../components/VoiceControls';
import ContextGuidanceDrawer from '../components/ContextGuidanceDrawer';
import EvaluationReport from '../components/EvaluationReport';
import MultiplayerPanel from '../components/MultiplayerPanel';
import StepWizard from '../components/StepWizard';
import { LivePulseDot, PageTransition } from '../components/MotionPrimitives';

const DEBATE_PRESETS = [
  {
    id: 'ai-weights',
    label: 'Open-weight AI models',
    meta: 'BP · Proposition · Interm.',
    values: {
      motion: 'This House would mandate open weights for public-sector frontier AI models.',
      side: 'proposition',
      format: 'british_parliamentary',
      difficulty: 'intermediate',
    },
  },
  {
    id: 'carbon-tax',
    label: 'Global carbon floor',
    meta: 'Oxford · Opposition · Adv.',
    values: {
      motion: 'This House believes direct green subsidies outperform global carbon border tariffs.',
      side: 'opposition',
      format: 'oxford_style',
      difficulty: 'advanced',
    },
  },
  {
    id: 'right-disconnect',
    label: 'Right to disconnect',
    meta: 'Public Forum · Prop · Beg.',
    values: {
      motion: 'Resolved: Statutory right-to-disconnect laws improve knowledge worker productivity.',
      side: 'proposition',
      format: 'public_forum',
      difficulty: 'beginner',
    },
  },
];

export default function DebatePage() {
  const { languages, refreshMe } = useAuth();
  const { pushToast, celebrateGamification } = useToast();

  const [tab, setTab] = useState('solo'); // solo | multiplayer | scale
  const [step, setStep] = useState(0);
  const [presetId, setPresetId] = useState('');
  const [formats, setFormats] = useState([]);
  const [scale, setScale] = useState(null);

  // Solo debate form
  const [form, setForm] = useState({
    motion: '',
    side: 'proposition',
    format: 'british_parliamentary',
    difficulty: 'intermediate',
    language: 'en',
    context_notes: '',
  });
  const [starting, setStarting] = useState(false);

  // Active debate session
  const [room, setRoom] = useState(null); // { public_id, state, session }
  const [speechText, setSpeechText] = useState('');
  const [speechType, setSpeechType] = useState('constructive');
  const [poiText, setPoiText] = useState('');
  const [sendingSpeech, setSendingSpeech] = useState(false);
  const [sendingPoi, setSendingPoi] = useState(false);
  const [ending, setEnding] = useState(false);
  const [finalResult, setFinalResult] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [roundSecs, setRoundSecs] = useState(0);

  const activeLang = room?.state?.language || form.language || 'en';
  const speech = useSpeech({
    language: activeLang,
    voiceProfile: 'bob',
    speechLang: languages[activeLang]?.speech || 'en-US',
  });

  useEffect(() => {
    api.getDebateFormats().then((f) => Array.isArray(f) && setFormats(f)).catch(() => {});
    api.getDebateScale().then((s) => s && setScale(s)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!room || finalResult) return undefined;
    const t = setInterval(() => setRoundSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [room?.public_id, finalResult]);

  const currentFormat = formats.find((f) => f.id === (room?.state?.format || form.format));

  const handleStart = async (e) => {
    e?.preventDefault();
    if (form.motion.trim().length < 4) {
      setStep(0);
      pushToast({ tone: 'error', title: 'Motion required', message: 'Enter a debate motion of at least 4 characters.' });
      return;
    }
    setStarting(true);
    setFinalResult(null);
    try {
      const res = await api.startLiveDebate(
        {
          motion: form.motion.trim(),
          topic: form.motion.trim(),
          side: form.side,
          format: form.format,
          difficulty: form.difficulty,
          language: form.language,
        },
        newIdempotencyKey('deb')
      );
      setRoom({ public_id: res.public_id, state: res.state, session: res.session });
      setRoundSecs(0);
      const firstOpponent = (res.state?.speeches || []).find((s) => s.speaker === 'opponent');
      if (firstOpponent && autoSpeak) {
        speech.speak(firstOpponent.content, 'bob');
      }
      pushToast({ title: 'Debate room opened', message: res.provider_notice || `Arguing ${form.side}.` });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not start debate', message: err.message });
    } finally {
      setStarting(false);
    }
  };

  const handleToggleRecord = async () => {
    if (speech.isRecording) {
      const res = await speech.stopRecording();
      if (res?.transcript) {
        setSpeechText((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
      }
    } else {
      speech.stopPlayback();
      await speech.startRecording();
    }
  };

  const handleSendSpeech = async (e) => {
    e.preventDefault();
    if (!room || speechText.trim().length < 20) {
      pushToast({ tone: 'error', title: 'Speech too short', message: 'Deliver at least 20 characters for evaluation.' });
      return;
    }
    setSendingSpeech(true);
    speech.stopPlayback();
    try {
      const res = await api.sendDebateSpeech({
        public_id: room.public_id,
        speech: speechText.trim(),
        speech_type: speechType,
        type: speechType,
      });
      setRoom((prev) => ({ ...prev, state: res.state, session: res.session }));
      setSpeechText('');
      if (res.ai_response && autoSpeak) {
        speech.speak(res.ai_response, 'bob');
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Speech failed', message: err.message });
    } finally {
      setSendingSpeech(false);
    }
  };

  const handleSendPoi = async (e) => {
    e.preventDefault();
    if (!room || poiText.trim().length < 4) return;
    setSendingPoi(true);
    try {
      const res = await api.sendDebatePoi({
        public_id: room.public_id,
        poi: poiText.trim(),
      });
      setRoom((prev) => ({ ...prev, state: res.state }));
      setPoiText('');
      pushToast({
        title: `POI ${res.accepted ? 'accepted' : 'declined'}`,
        message: res.ai_response?.slice(0, 120),
      });
      if (res.ai_response && autoSpeak) {
        speech.speak(res.ai_response, 'bob');
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'POI error', message: err.message });
    } finally {
      setSendingPoi(false);
    }
  };

  const handleEndDebate = async () => {
    if (!room) return;
    setEnding(true);
    speech.stopPlayback();
    try {
      const res = await api.endLiveDebate(room.public_id);
      setFinalResult(res);
      if (res.gamification) {
        celebrateGamification(res.gamification);
        refreshMe();
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not end debate', message: err.message });
    } finally {
      setEnding(false);
    }
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <AppShell
      title="Debate arena"
      subtitle="Solo AI parliamentary rounds, Points of Information, multiplayer rooms, and WUDC speaker scoring."
      actions={
        <div className="inline-flex p-1 rounded-full bg-[#162a17] border border-white/12">
          {[
            ['solo', 'Solo AI debate'],
            ['multiplayer', 'Multiplayer rooms'],
            ['scale', 'Formats & WUDC'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                tab === id ? 'bg-[#c6f19d] text-[#0f1f10]' : 'text-[#9aa39a] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      <PageTransition>
        {tab === 'multiplayer' && (
          <MultiplayerPanel defaultMode="debate" formats={formats} languages={languages} />
        )}

        {tab === 'scale' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 ps-surface p-6 space-y-4">
              <h2 className="text-lg font-medium text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#c6f19d]" />
                Supported debate formats
              </h2>
              <div className="space-y-3">
                {formats.map((f) => (
                  <div key={f.id} className="ps-surface-subtle p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">{f.name}</span>
                      <span className="text-xs ps-mono text-[#c6f19d]">
                        {f.teams} teams · {Math.round(f.speech_seconds / 60)}m · {f.poi_allowed ? 'POI allowed' : 'No POI'}
                      </span>
                    </div>
                    <p className="text-xs text-[#9aa39a] leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 ps-surface p-6 space-y-4">
              <h2 className="text-lg font-medium text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#c6f19d]" />
                WUDC speaker scale
              </h2>
              {scale ? (
                <div className="space-y-2.5">
                  {Object.entries(scale).map(([band, info]) => (
                    <div key={band} className="ps-surface-subtle p-3.5 flex items-start justify-between gap-4 text-xs">
                      <div>
                        <p className="font-medium text-white">{info.label || band}</p>
                        <p className="text-[#9aa39a] mt-0.5">{info.description || info.summary || ''}</p>
                      </div>
                      <span className="ps-mono text-[#c6f19d] shrink-0">
                        {info.range || band}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#9aa39a]">Loading WUDC scale…</p>
              )}
            </div>
          </div>
        )}

        {tab === 'solo' && (
          <>
            {finalResult ? (
              <EvaluationReport
                session={finalResult.session}
                evaluation={finalResult.evaluation}
                onRestart={() => {
                  setRoom(null);
                  setFinalResult(null);
                }}
              />
            ) : room ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-5">
                  <div className="ps-surface p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <LivePulseDot active label={`Round ${room.state?.round || 1}`} />
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white ps-mono capitalize">
                          You: {room.state?.user_side}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-[#9aa39a] ps-mono">
                          {currentFormat?.name || room.state?.format}
                        </span>
                      </div>
                      <h2 className="text-xl font-normal text-white">{room.state?.motion}</h2>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0f1f10] border border-white/15 text-xs ps-mono">
                        <Clock className="w-3.5 h-3.5 text-[#c6f19d]" />
                        {fmtTime(roundSecs)}
                      </span>
                      <button
                        type="button"
                        onClick={handleEndDebate}
                        disabled={ending}
                        className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs"
                      >
                        {ending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Flag className="w-3.5 h-3.5" /> End & adjudicate</>}
                      </button>
                    </div>
                  </div>

                  {/* Speeches feed */}
                  <div className="ps-surface p-5 space-y-4">
                    <div className="space-y-3 max-h-[380px] overflow-y-auto ps-scroll pr-1">
                      {(room.state?.speeches || []).length === 0 && (
                        <p className="text-sm text-[#9aa39a]">
                          As Proposition, open the debate with your constructive case below.
                        </p>
                      )}
                      <AnimatePresence initial={false}>
                        {(room.state?.speeches || []).map((sp, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`p-4 rounded-2xl border ${
                              sp.speaker === 'user'
                                ? 'bg-[#c6f19d]/10 border-[#c6f19d]/30 ml-4'
                                : 'bg-[#0f1f10]/80 border-white/12 mr-4'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1.5 text-xs ps-mono">
                              <span className="text-[#c6f19d] uppercase">
                                {sp.speaker === 'user' ? `You (${room.state?.user_side})` : `Opponent (${room.state?.ai_side})`} · {sp.type}
                              </span>
                              {sp.decision && (
                                <span className="px-2 py-0.5 rounded-full bg-white/10 text-white">
                                  {sp.decision}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-white/95 leading-relaxed whitespace-pre-wrap">{sp.content}</p>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    <form onSubmit={handleSendSpeech} className="space-y-3 pt-4 border-t border-white/10">
                      <VoiceControls
                        isRecording={speech.isRecording}
                        isTranscribing={speech.isTranscribing}
                        isSpeaking={speech.isSpeaking}
                        levels={speech.levels}
                        speechError={speech.speechError}
                        autoSpeak={autoSpeak}
                        onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
                        onToggleRecord={handleToggleRecord}
                        onStopSpeak={speech.stopPlayback}
                        disabled={sendingSpeech}
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        {['constructive', 'rebuttal', 'summary'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setSpeechType(t)}
                            className={`px-3.5 py-1.5 rounded-full text-xs capitalize border cursor-pointer ${
                              speechType === t
                                ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d] font-medium'
                                : 'border-white/15 text-[#9aa39a] hover:text-white'
                            }`}
                          >
                            {t} speech
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={4}
                        className="ps-input"
                        placeholder="Deliver your speech (minimum 20 characters)…"
                        value={speechText}
                        onChange={(e) => setSpeechText(e.target.value)}
                      />

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={sendingSpeech || speechText.trim().length < 20}
                          className="ps-pill-btn ps-pill-btn--primary"
                        >
                          {sendingSpeech ? <><Loader2 className="w-4 h-4 animate-spin" /> Scoring turn…</> : <>Deliver speech <Send className="w-4 h-4" /></>}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Right: Live Feedback & POI Panel */}
                <div className="lg:col-span-4 space-y-5">
                  {currentFormat?.poi_allowed && (
                    <form onSubmit={handleSendPoi} className="ps-surface p-5 space-y-3">
                      <h3 className="text-base font-medium text-white flex items-center gap-2">
                        <Hand className="w-4 h-4 text-[#c6f19d]" />
                        Raise Point of Information
                      </h3>
                      <p className="text-xs text-[#9aa39a]">Challenge the opponent directly in 1–2 crisp sentences.</p>
                      <input
                        className="ps-input"
                        placeholder="On that premise, how do you account for…"
                        value={poiText}
                        onChange={(e) => setPoiText(e.target.value)}
                      />
                      <button
                        type="submit"
                        disabled={sendingPoi || poiText.trim().length < 4}
                        className="ps-pill-btn ps-pill-btn--secondary w-full"
                      >
                        {sendingPoi ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Offer POI'}
                      </button>
                    </form>
                  )}

                  {room.state?.last_feedback && (
                    <div className="ps-surface p-5 space-y-3">
                      <h3 className="text-sm font-medium text-white">Live round note</h3>
                      <p className="text-2xl font-medium text-[#c6f19d] ps-mono">
                        {room.state.last_feedback.overall_score ?? '—'}/100
                      </p>
                      {room.state.last_feedback.detailed_feedback && (
                        <p className="text-xs text-white/85 leading-relaxed">
                          {room.state.last_feedback.detailed_feedback}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8">
                  <StepWizard
                    steps={[
                      { id: 'motion', short: 'Motion & Side', title: 'Motion & your bench', subtitle: 'Pick a preset motion or type your own, then choose Proposition or Opposition.' },
                      { id: 'format', short: 'Format & Level', title: 'Tournament rules & difficulty', subtitle: 'Choose parliamentary structure, tier, and language.' },
                      { id: 'notes', short: 'Optional Framing', title: 'Stakeholders & framing notes', subtitle: 'Optional strategy prep before speeches begin.' },
                    ]}
                    activeStep={step}
                    onStepChange={setStep}
                    presets={DEBATE_PRESETS}
                    selectedPresetId={presetId}
                    onSelectPreset={(p) => {
                      setPresetId(p.id);
                      setForm((prev) => ({ ...prev, ...p.values }));
                    }}
                    onSubmit={handleStart}
                    submitLabel="Enter debate room"
                    submitting={starting}
                    canContinue={step > 0 || form.motion.trim().length >= 4}
                    optionalSkipLabel={step === 1 ? 'Skip optional framing & start' : ''}
                  >
                    {step === 0 && (
                      <div className="space-y-5">
                        <div>
                          <label htmlFor="deb-motion" className="ps-label">Debate motion *</label>
                          <input
                            id="deb-motion"
                            required
                            className="ps-input"
                            placeholder="This House would require independent safety audits before deploying frontier models."
                            value={form.motion}
                            onChange={(e) => setForm({ ...form, motion: e.target.value })}
                          />
                        </div>
                        <div>
                          <span className="ps-label">Your bench</span>
                          <div className="grid grid-cols-2 gap-3">
                            {['proposition', 'opposition'].map((side) => (
                              <button
                                key={side}
                                type="button"
                                onClick={() => setForm({ ...form, side })}
                                className={`py-3 px-4 rounded-xl border text-sm font-medium capitalize cursor-pointer transition-colors ${
                                  form.side === side
                                    ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                                    : 'border-white/14 text-white/80 hover:border-white/30 bg-[#0f1f10]/50'
                                }`}
                              >
                                {side}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {step === 1 && (
                      <div className="space-y-5">
                        <div>
                          <label className="ps-label">Tournament format</label>
                          <select
                            className="ps-input"
                            value={form.format}
                            onChange={(e) => setForm({ ...form, format: e.target.value })}
                          >
                            {(formats.length ? formats : [{ id: 'british_parliamentary', name: 'British Parliamentary' }]).map((f) => (
                              <option key={f.id} value={f.id}>{f.name}</option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <span className="ps-label">Difficulty</span>
                            <div className="grid grid-cols-2 gap-2">
                              {[
                                ['beginner', 'Beginner'],
                                ['intermediate', 'Intermediate'],
                                ['advanced', 'Advanced'],
                                ['expert', 'Expert'],
                              ].map(([val, lbl]) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setForm({ ...form, difficulty: val })}
                                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer ${
                                    form.difficulty === val
                                      ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                                      : 'border-white/14 text-[#9aa39a] hover:text-white'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="ps-label">Language</label>
                            <select
                              className="ps-input"
                              value={form.language}
                              onChange={(e) => setForm({ ...form, language: e.target.value })}
                            >
                              {Object.entries(languages).map(([code, meta]) => (
                                <option key={code} value={code}>{meta.name}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {step === 2 && (
                      <div className="space-y-4">
                        <div>
                          <label className="ps-label">Framing notes (optional, for AI guidance preview)</label>
                          <textarea
                            rows={3}
                            className="ps-input"
                            placeholder="Key clash areas, stakeholder definitions, or burden of proof…"
                            value={form.context_notes}
                            onChange={(e) => setForm({ ...form, context_notes: e.target.value })}
                          />
                        </div>
                        <ContextGuidanceDrawer
                          mode="debate"
                          contextNotes={form.context_notes}
                          topic={form.motion}
                          difficulty={form.difficulty}
                          language={form.language}
                        />
                      </div>
                    )}
                  </StepWizard>
                </div>

                <div className="lg:col-span-4 ps-surface p-6 space-y-4">
                  <h2 className="text-base font-medium text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#c6f19d]" />
                    Format briefing
                  </h2>
                  {currentFormat && (
                    <div className="space-y-3 text-sm">
                      <p className="text-white font-medium">{currentFormat.name}</p>
                      <p className="text-xs text-[#9aa39a] leading-relaxed">{currentFormat.description}</p>
                      <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs ps-mono">
                        <div className="flex justify-between">
                          <span className="text-[#9aa39a]">Teams</span>
                          <span className="text-white">{currentFormat.teams}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9aa39a]">Speech cap</span>
                          <span className="text-white">{Math.round(currentFormat.speech_seconds / 60)} min</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9aa39a]">POIs</span>
                          <span className="text-[#c6f19d]">{currentFormat.poi_allowed ? 'Enabled' : 'Disabled'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </PageTransition>
    </AppShell>
  );
}
