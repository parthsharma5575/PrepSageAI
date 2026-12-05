import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Flag, Loader2, Users } from 'lucide-react';
import { api, newIdempotencyKey } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSpeech } from '../hooks/useSpeech';
import AppShell from '../components/AppShell';
import VoiceControls from '../components/VoiceControls';
import WebcamPreview from '../components/WebcamPreview';
import ContextGuidanceDrawer from '../components/ContextGuidanceDrawer';
import EvaluationReport from '../components/EvaluationReport';
import MultiplayerPanel from '../components/MultiplayerPanel';
import StepWizard from '../components/StepWizard';
import { LivePulseDot, PageTransition } from '../components/MotionPrimitives';

const GD_PRESETS = [
  {
    id: 'four-day',
    label: 'Four-day engineering week',
    meta: '4 AI panelists · Interm.',
    values: {
      topic: 'Should four-day workweeks become standard across product engineering teams?',
      participants: 'Maya, Arjun, Zoya, Kabir',
      difficulty: 'intermediate',
    },
  },
  {
    id: 'ai-hiring',
    label: 'AI resume screening',
    meta: '3 AI panelists · Adv.',
    values: {
      topic: 'Should automated AI screening be banned from first-round hiring decisions?',
      participants: 'Maya, Arjun, Zoya',
      difficulty: 'advanced',
    },
  },
  {
    id: 'hybrid-policy',
    label: 'Hybrid collaboration',
    meta: '4 AI panelists · Beg.',
    values: {
      topic: 'How do hybrid teams balance deep solo work with spontaneous mentorship?',
      participants: 'Maya, Arjun, Zoya, Kabir',
      difficulty: 'beginner',
    },
  },
];

export default function GroupDiscussionPage() {
  const { languages, refreshMe } = useAuth();
  const { pushToast, celebrateGamification } = useToast();

  const [tab, setTab] = useState('solo'); // solo | multiplayer
  const [step, setStep] = useState(0);
  const [presetId, setPresetId] = useState('');
  const [form, setForm] = useState({
    topic: '',
    participants: 'Maya, Arjun, Zoya, Kabir',
    difficulty: 'intermediate',
    language: 'en',
    context_notes: '',
  });
  const [starting, setStarting] = useState(false);

  const [room, setRoom] = useState(null); // { public_id, state }
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [finalResult, setFinalResult] = useState(null);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const activeLang = room?.state?.language || form.language || 'en';
  const speech = useSpeech({
    language: activeLang,
    voiceProfile: 'lisa',
    speechLang: languages[activeLang]?.speech || 'en-US',
  });

  const handleStart = async (e) => {
    e?.preventDefault();
    if (form.topic.trim().length < 4) {
      setStep(0);
      pushToast({ tone: 'error', title: 'Topic required', message: 'Enter at least 4 characters for the discussion topic.' });
      return;
    }
    setStarting(true);
    setFinalResult(null);
    try {
      const res = await api.startLiveGd(
        {
          topic: form.topic.trim(),
          participants: form.participants.trim(),
          difficulty: form.difficulty,
          language: form.language,
        },
        newIdempotencyKey('gd')
      );
      setRoom({ public_id: res.public_id, state: res.state });
      const msgs = res.state?.messages || [];
      const firstAi = msgs.find((m) => m.speaker !== 'Moderator' && m.speaker !== 'You');
      if (firstAi && autoSpeak) {
        speech.speak(`${firstAi.speaker} says: ${firstAi.content}`, 'lisa');
      }
      pushToast({ title: 'Discussion panel active', message: res.provider_notice || 'Jump in whenever you are ready.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not start discussion', message: err.message });
    } finally {
      setStarting(false);
    }
  };

  const handleToggleRecord = async () => {
    if (speech.isRecording) {
      const res = await speech.stopRecording();
      if (res?.transcript) {
        setMessage((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
      }
    } else {
      speech.stopPlayback();
      await speech.startRecording();
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!room || message.trim().length < 10) {
      pushToast({ tone: 'error', title: 'Contribution too short', message: 'Share at least 10 characters so the panel can respond.' });
      return;
    }
    setSending(true);
    speech.stopPlayback();
    try {
      const res = await api.sendGdMessage(room.public_id, message.trim());
      setRoom((prev) => ({ ...prev, state: res.state }));
      setMessage('');
      const latest = res.responses?.[0];
      if (latest && autoSpeak) {
        speech.speak(`${latest.speaker} says: ${latest.content}`, 'lisa');
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not post contribution', message: err.message });
    } finally {
      setSending(false);
    }
  };

  const handleEnd = async () => {
    if (!room) return;
    setEnding(true);
    speech.stopPlayback();
    try {
      const res = await api.endLiveGd(room.public_id);
      setFinalResult(res);
      if (res.gamification) {
        celebrateGamification(res.gamification);
        refreshMe();
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not score discussion', message: err.message });
    } finally {
      setEnding(false);
    }
  };

  return (
    <AppShell
      title="Group discussion room"
      subtitle="Practice entering a multi-speaker room, building consensus, and summarising points."
      actions={
        <div className="inline-flex p-1 rounded-full bg-[#162a17] border border-white/12">
          {[
            ['solo', 'AI panel room'],
            ['multiplayer', 'Multiplayer rooms'],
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
        {tab === 'multiplayer' ? (
          <MultiplayerPanel defaultMode="group_discussion" languages={languages} />
        ) : finalResult ? (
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
                  <LivePulseDot active label="Panel in progress" />
                  <h2 className="text-xl font-normal text-white mt-1">{room.state?.topic}</h2>
                </div>
                <button
                  type="button"
                  onClick={handleEnd}
                  disabled={ending}
                  className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs"
                >
                  {ending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Flag className="w-3.5 h-3.5" /> End & score panel</>}
                </button>
              </div>

              <div className="ps-surface p-5 space-y-4">
                <div className="space-y-3 max-h-[400px] overflow-y-auto ps-scroll pr-1">
                  <AnimatePresence initial={false}>
                    {(room.state?.messages || []).map((m, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-4 rounded-2xl border ${
                          m.speaker === 'You'
                            ? 'bg-[#c6f19d]/12 border-[#c6f19d]/30 ml-6'
                            : m.speaker === 'Moderator'
                              ? 'bg-white/5 border-white/10 text-xs text-[#9aa39a]'
                              : 'bg-[#0f1f10]/80 border-white/12 mr-6'
                        }`}
                      >
                        <span className="block text-xs font-medium text-[#c6f19d] mb-1 ps-mono">
                          {m.speaker}
                        </span>
                        <p className="text-sm text-white/95 leading-relaxed">{m.content}</p>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <form onSubmit={handleSendMessage} className="space-y-3 pt-4 border-t border-white/10">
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
                    disabled={sending}
                  />
                  <div className="flex gap-2.5">
                    <textarea
                      rows={3}
                      className="ps-input flex-1"
                      placeholder="Add your viewpoint or build on a panelist's argument (min 10 chars)…"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={sending || message.trim().length < 10}
                      className="ps-pill-btn ps-pill-btn--primary self-end"
                    >
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-5">
              <WebcamPreview label="Your camera" />

              <div className="ps-surface p-5 space-y-3">
                <h3 className="text-sm font-medium text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#c6f19d]" />
                  Active panelists
                </h3>
                <div className="space-y-2">
                  <div className="ps-surface-subtle p-3 flex items-center justify-between text-sm">
                    <span className="text-white font-medium">You</span>
                    <span className="text-xs ps-mono text-[#c6f19d]">Candidate</span>
                  </div>
                  {(room.state?.participants || []).map((name) => (
                    <div key={name} className="ps-surface-subtle p-3 flex items-center justify-between text-sm">
                      <span className="text-white">{name}</span>
                      <span className="text-xs ps-mono text-[#9aa39a]">AI Panelist</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <StepWizard
                steps={[
                  { id: 'topic', short: 'Topic & Panel', title: 'Discussion prompt & speakers', subtitle: 'Choose a preset topic or enter your own, then pick panel size.' },
                  { id: 'notes', short: 'Options & Focus', title: 'Difficulty, language & context', subtitle: 'Optional context — launch immediately anytime.' },
                ]}
                activeStep={step}
                onStepChange={setStep}
                presets={GD_PRESETS}
                selectedPresetId={presetId}
                onSelectPreset={(p) => {
                  setPresetId(p.id);
                  setForm((prev) => ({ ...prev, ...p.values }));
                }}
                onSubmit={handleStart}
                submitLabel="Enter discussion room"
                submitting={starting}
                canContinue={step > 0 || form.topic.trim().length >= 4}
                optionalSkipLabel={step === 0 ? 'Quick start panel now' : ''}
              >
                {step === 0 && (
                  <div className="space-y-5">
                    <div>
                      <label htmlFor="gd-topic" className="ps-label">Discussion topic *</label>
                      <input
                        id="gd-topic"
                        required
                        className="ps-input"
                        placeholder="Should four-day workweeks become standard across engineering teams?"
                        value={form.topic}
                        onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      />
                    </div>
                    <div>
                      <span className="ps-label">Panel roster</span>
                      <div className="flex flex-wrap gap-2 mb-2.5">
                        {[
                          { label: '2 Speakers (Maya, Arjun)', val: 'Maya, Arjun' },
                          { label: '3 Speakers (+ Zoya)', val: 'Maya, Arjun, Zoya' },
                          { label: '4 Speakers (+ Kabir)', val: 'Maya, Arjun, Zoya, Kabir' },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setForm({ ...form, participants: opt.val })}
                            className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                              form.participants === opt.val
                                ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d] font-medium'
                                : 'border-white/14 text-[#9aa39a] hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <input
                        className="ps-input text-sm"
                        value={form.participants}
                        onChange={(e) => setForm({ ...form, participants: e.target.value })}
                        placeholder="Comma-separated names or 2–4"
                      />
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-4">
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

                    <div>
                      <label className="ps-label">Context notes (optional)</label>
                      <textarea
                        rows={2}
                        className="ps-input"
                        placeholder="Specific angle, industry framing, or criteria to emphasise…"
                        value={form.context_notes}
                        onChange={(e) => setForm({ ...form, context_notes: e.target.value })}
                      />
                    </div>

                    <ContextGuidanceDrawer
                      mode="group_discussion"
                      contextNotes={form.context_notes}
                      topic={form.topic}
                      difficulty={form.difficulty}
                      language={form.language}
                    />
                  </div>
                )}
              </StepWizard>
            </div>

            <div className="lg:col-span-4 space-y-5">
              <WebcamPreview label="Camera check" />
            </div>
          </div>
        )}
      </PageTransition>
    </AppShell>
  );
}
