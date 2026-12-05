import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, Loader2, BookmarkPlus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSpeech } from '../hooks/useSpeech';
import AppShell from '../components/AppShell';
import VoiceControls from '../components/VoiceControls';
import { PageTransition } from '../components/MotionPrimitives';

const STARTER_PROMPTS = [
  'Help me tighten a 90-second self-introduction for a backend engineering role.',
  'Give me a 3-point rebuttal structure against economic protectionism.',
  'How do I enter a fast-moving group discussion without interrupting rudely?',
  'Review my STAR story structure and tell me what measurable outcome is missing.',
];

export default function CoachPage() {
  const { user, languages } = useAuth();
  const { pushToast } = useToast();

  const [mode, setMode] = useState('coach');
  const [language, setLanguage] = useState('en');
  const [userGoal, setUserGoal] = useState(user?.target_role || '');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);

  const speech = useSpeech({
    language,
    voiceProfile: 'lisa',
    speechLang: languages[language]?.speech || 'en-US',
  });

  const handleToggleRecord = async () => {
    if (speech.isRecording) {
      const res = await speech.stopRecording();
      if (res?.transcript) setInput((p) => (p ? `${p} ${res.transcript}` : res.transcript));
    } else {
      speech.stopPlayback();
      await speech.startRecording();
    }
  };

  const sendMessage = async (textOverride = null) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || busy) return;
    const nextHistory = messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));
    const optimistic = [...messages, { role: 'user', content: clean }];
    setMessages(optimistic);
    if (!textOverride) setInput('');
    setBusy(true);
    try {
      const res = await api.sendCoachMessage({
        message: clean,
        history: nextHistory,
        mode,
        language,
        user_goal: userGoal,
      });
      const reply = res?.reply || '';
      setMessages([...optimistic, { role: 'assistant', content: reply, provider: res?.provider }]);
      if (autoSpeak && reply) {
        speech.speak(reply, 'lisa');
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Coach unavailable', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const saveAsTask = async (text) => {
    try {
      await api.createTask({
        title: text.slice(0, 120),
        mode: mode === 'coach' ? 'coaching' : mode,
        estimated_minutes: 20,
      });
      pushToast({ title: 'Added to practice tasks' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not save task', message: err.message });
    }
  };

  return (
    <AppShell
      title="AI speaking coach"
      subtitle="Draft answers, stress-test arguments, and turn advice into tracked practice drills."
      actions={
        messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear thread
          </button>
        )
      }
    >
      <PageTransition className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          <div className="ps-surface p-5 space-y-4">
            <h2 className="text-base font-medium text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#c6f19d]" />
              Coaching context
            </h2>
            <div>
              <label className="ps-label">Focus mode</label>
              <select className="ps-input" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="coach">General speaking coach</option>
                <option value="interview">Interview preparation</option>
                <option value="debate">Structured debate</option>
                <option value="group_discussion">Group discussion</option>
              </select>
            </div>
            <div>
              <label className="ps-label">Language</label>
              <select className="ps-input" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {Object.entries(languages).map(([code, meta]) => (
                  <option key={code} value={code}>{meta.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="ps-label">Your goal</label>
              <input
                className="ps-input"
                placeholder="e.g. L5 Software Engineer interviews"
                value={userGoal}
                onChange={(e) => setUserGoal(e.target.value)}
              />
            </div>
          </div>

          <div className="ps-surface p-5 space-y-3">
            <p className="text-xs font-medium text-[#9aa39a]">Quick coaching prompts</p>
            <div className="space-y-2">
              {STARTER_PROMPTS.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="w-full text-left p-3 rounded-xl border border-white/10 bg-[#0f1f10]/60 text-xs text-white/90 hover:border-[#c6f19d]/40 transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 ps-surface p-5 flex flex-col justify-between min-h-[540px] gap-4">
          <div className="space-y-3.5 flex-1 max-h-[460px] overflow-y-auto ps-scroll pr-1">
            {messages.length === 0 && (
              <div className="h-64 flex flex-col items-center justify-center text-center px-6">
                <Sparkles className="w-8 h-8 text-[#c6f19d] mb-3" />
                <p className="text-base text-white">Ask your coach anything before stepping into a room.</p>
                <p className="text-xs text-[#9aa39a] mt-1 max-w-md">
                  Share an answer draft, ask for rebuttal angles, or click one of the starter prompts on the left.
                </p>
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-2xl border ${
                    m.role === 'user'
                      ? 'bg-[#c6f19d]/12 border-[#c6f19d]/30 ml-8'
                      : 'bg-[#0f1f10]/85 border-white/12 mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs ps-mono text-[#c6f19d]">
                      {m.role === 'user' ? 'You' : 'PrepSage Coach'}
                    </span>
                    {m.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => saveAsTask(m.content)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#9aa39a] hover:text-[#c6f19d] cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" /> Save drill
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-white/95 leading-relaxed whitespace-pre-wrap">{m.content}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="space-y-3 pt-3 border-t border-white/10"
          >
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
              disabled={busy}
            />
            <div className="flex gap-2.5">
              <textarea
                rows={2}
                className="ps-input flex-1"
                placeholder="Write or dictate your coaching question…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="ps-pill-btn ps-pill-btn--primary self-end"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </form>
        </div>
      </PageTransition>
    </AppShell>
  );
}
