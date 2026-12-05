import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Lock, Globe, Copy, Check, Send, LogOut, Flag, Plus, Loader2, Sparkles } from 'lucide-react';
import { api, newIdempotencyKey } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LivePulseDot } from './MotionPrimitives';
import EvaluationReport from './EvaluationReport';
import StepWizard from './StepWizard';

const MP_PRESETS = [
  {
    id: 'pub-bp',
    label: 'Public BP Debate',
    meta: '8 speakers · AI enabled',
    values: {
      mode: 'debate',
      visibility: 'public',
      topic: 'This House would regulate general-purpose compute clusters like utilities.',
      side: 'proposition',
      debate_format: 'british_parliamentary',
      ai_enabled: true,
      max_participants: 8,
    },
  },
  {
    id: 'priv-gd',
    label: 'Private Team GD',
    meta: 'Invite code · 6 speakers',
    values: {
      mode: 'group_discussion',
      visibility: 'private',
      topic: 'Engineering metrics: shipping velocity vs system reliability.',
      ai_enabled: true,
      max_participants: 6,
    },
  },
];

export default function MultiplayerPanel({ defaultMode = 'debate', formats = [], languages = {} }) {
  const { pushToast } = useToast();
  const [step, setStep] = useState(0);
  const [presetId, setPresetId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [activeRoom, setActiveRoom] = useState(null);
  const [inviteCodeShown, setInviteCodeShown] = useState('');
  const [copied, setCopied] = useState(false);

  // Create form
  const [createForm, setCreateForm] = useState({
    mode: defaultMode,
    visibility: 'public',
    title: '',
    topic: '',
    side: 'proposition',
    debate_format: 'british_parliamentary',
    difficulty: 'intermediate',
    language: 'en',
    ai_enabled: true,
    max_participants: 8,
  });
  const [creating, setCreating] = useState(false);

  // Join by invite code
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joining, setJoining] = useState(false);

  // Turn composer
  const [message, setMessage] = useState('');
  const [speechType, setSpeechType] = useState('constructive');
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const loadRooms = useCallback(async () => {
    try {
      const res = await api.listMultiplayerRooms();
      setRooms(res?.rooms || []);
    } catch {
      // ignore transient error
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (!activeRoom) loadRooms();
  }, [activeRoom, loadRooms]);

  // Poll active room & send heartbeat
  useEffect(() => {
    if (!activeRoom?.public_id || activeRoom.status === 'completed') return undefined;
    const roomId = activeRoom.public_id;
    const pollId = setInterval(() => {
      api.getMultiplayerRoom(roomId)
        .then((res) => {
          if (res?.room) setActiveRoom(res.room);
        })
        .catch(() => {});
    }, 4500);
    const hbId = setInterval(() => {
      api.heartbeatMultiplayerRoom(roomId).catch(() => {});
    }, 12000);
    return () => {
      clearInterval(pollId);
      clearInterval(hbId);
    };
  }, [activeRoom?.public_id, activeRoom?.status]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (createForm.topic.trim().length < 4) {
      pushToast({ tone: 'error', title: 'Topic too short', message: 'Enter at least 4 characters.' });
      return;
    }
    setCreating(true);
    try {
      const res = await api.createMultiplayerRoom({
        ...createForm,
        max_participants: Number(createForm.max_participants),
        ai_side: createForm.mode === 'debate' && createForm.ai_enabled
          ? (createForm.side === 'proposition' ? 'opposition' : 'proposition')
          : null,
      });
      setActiveRoom(res.room);
      setInviteCodeShown(res.invite_code || '');
      pushToast({ title: 'Multiplayer room opened', message: res.invite_code ? `Invite code: ${res.invite_code}` : 'Listed in public directory.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not open room', message: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (opts) => {
    setJoining(true);
    try {
      const res = await api.joinMultiplayerRoom({
        public_id: opts.public_id || '',
        invite_code: opts.invite_code || '',
        display_name: joinName.trim(),
      });
      setActiveRoom(res.room);
      setInviteCodeShown('');
      pushToast({ title: res.rejoined ? 'Rejoined room' : 'Joined room' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not join room', message: err.message });
    } finally {
      setJoining(false);
    }
  };

  const handleSendTurn = async (e) => {
    e.preventDefault();
    if (message.trim().length < 4 || !activeRoom) return;
    setSending(true);
    try {
      const res = await api.sendMultiplayerTurn(activeRoom.public_id, {
        request_id: newIdempotencyKey('turn'),
        message: message.trim(),
        speech_type: speechType,
      });
      if (res?.room) setActiveRoom(res.room);
      setMessage('');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Turn rejected', message: err.message });
    } finally {
      setSending(false);
    }
  };

  const handleLeave = async () => {
    if (!activeRoom) return;
    try {
      await api.leaveMultiplayerRoom(activeRoom.public_id);
      setActiveRoom(null);
      setInviteCodeShown('');
      pushToast({ title: 'Left room' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Cannot leave yet', message: err.message });
    }
  };

  const handleFinish = async () => {
    if (!activeRoom) return;
    setFinishing(true);
    try {
      const res = await api.finishMultiplayerRoom(activeRoom.public_id);
      if (res?.room) setActiveRoom(res.room);
      pushToast({ title: 'Room scored', message: 'Final evaluation is ready.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not finish room', message: err.message });
    } finally {
      setFinishing(false);
    }
  };

  const copyCode = () => {
    if (!inviteCodeShown) return;
    navigator.clipboard?.writeText(inviteCodeShown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (activeRoom) {
    const isCompleted = activeRoom.status === 'completed';
    return (
      <div className="space-y-6">
        <div className="ps-surface p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <LivePulseDot active={!isCompleted} label={isCompleted ? 'Completed' : 'Multiplayer live'} />
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-white ps-mono capitalize">
                {activeRoom.mode.replace('_', ' ')}
              </span>
              {inviteCodeShown && (
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-0.5 rounded-full bg-[#c6f19d]/15 text-[#c6f19d] border border-[#c6f19d]/30 ps-mono cursor-pointer"
                >
                  Code: {inviteCodeShown}
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>
            <h2 className="text-xl font-medium text-white">{activeRoom.topic}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRoom.is_host && !isCompleted && (
              <button
                type="button"
                onClick={handleFinish}
                disabled={finishing}
                className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-sm"
              >
                {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Flag className="w-4 h-4" /> Finish & score</>}
              </button>
            )}
            {(!activeRoom.is_host || isCompleted) && (
              <button
                type="button"
                onClick={isCompleted ? () => setActiveRoom(null) : handleLeave}
                className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-sm"
              >
                <LogOut className="w-4 h-4" />
                {isCompleted ? 'Back to lobby' : 'Leave room'}
              </button>
            )}
          </div>
        </div>

        {isCompleted && activeRoom.evaluation && (
          <EvaluationReport
            evaluation={activeRoom.evaluation}
            session={{
              title: activeRoom.title,
              mode_label: activeRoom.mode === 'debate' ? 'Multiplayer Debate' : 'Multiplayer Discussion',
              percentage_score: activeRoom.evaluation.overall_score,
              readiness_score: activeRoom.evaluation.overall_score,
              summary_feedback: activeRoom.evaluation.detailed_feedback || activeRoom.evaluation.summary,
              strengths: activeRoom.evaluation.strengths,
              improvements: activeRoom.evaluation.areas_for_improvement || activeRoom.evaluation.improvements,
            }}
            onRestart={() => setActiveRoom(null)}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 ps-surface p-5 flex flex-col gap-4">
            <div className="space-y-3 max-h-[460px] overflow-y-auto ps-scroll pr-1">
              <AnimatePresence initial={false}>
                {(activeRoom.events || []).map((ev, idx) => (
                  <motion.div
                    key={ev.id || idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`p-3.5 rounded-2xl border ${
                      ev.role === 'system'
                        ? 'bg-white/5 border-white/8 text-xs text-[#9aa39a]'
                        : ev.role === 'ai'
                          ? 'bg-[#c6f19d]/8 border-[#c6f19d]/25 text-white'
                          : 'bg-[#0f1f10]/80 border-white/14 text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium text-[#c6f19d]">
                        {ev.speaker}
                        {ev.side ? ` · ${ev.side}` : ''}
                        {ev.speech_type ? ` (${ev.speech_type})` : ''}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{ev.content}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {!isCompleted && (
              <form onSubmit={handleSendTurn} className="space-y-3 pt-3 border-t border-white/10">
                {activeRoom.mode === 'debate' && (
                  <div className="flex items-center gap-2">
                    {['constructive', 'rebuttal', 'summary'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSpeechType(t)}
                        className={`px-3 py-1 rounded-full text-xs capitalize border cursor-pointer ${
                          speechType === t
                            ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d] font-medium'
                            : 'border-white/15 text-[#9aa39a] hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2.5">
                  <textarea
                    rows={2}
                    className="ps-input flex-1"
                    placeholder="Deliver your turn to the room…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={sending || message.trim().length < 4}
                    className="ps-pill-btn ps-pill-btn--primary self-end"
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-4 ps-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#c6f19d]" />
                Participants ({activeRoom.participant_count}/{activeRoom.max_participants})
              </h3>
            </div>
            {activeRoom.mode === 'debate' && (
              <div className="grid grid-cols-2 gap-2 text-xs ps-mono">
                <div className="p-2.5 rounded-xl bg-black/25 border border-white/10">
                  Prop: {activeRoom.side_counts?.proposition || 0}
                </div>
                <div className="p-2.5 rounded-xl bg-black/25 border border-white/10">
                  Opp: {activeRoom.side_counts?.opposition || 0}
                </div>
              </div>
            )}
            <div className="space-y-2">
              {(activeRoom.participants || []).map((p, i) => (
                <div key={i} className="ps-surface-subtle p-3 flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full ${p.online ? 'bg-[#c6f19d]' : 'bg-[#9aa39a]/40'}`} />
                    <span className="text-white truncate">
                      {p.display_name} {p.is_self ? '(You)' : ''}
                    </span>
                  </div>
                  <span className="text-[11px] ps-mono text-[#9aa39a]">
                    {p.is_host ? 'Host' : p.side || 'Speaker'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6">
        <StepWizard
          steps={[
            { id: 'room', short: 'Room & Topic', title: 'Open a multiplayer room', subtitle: 'Pick a preset or enter your motion / topic and visibility.' },
            { id: 'rules', short: 'Settings', title: 'Speakers & format', subtitle: 'Adjust room size, AI participation, and language.' },
          ]}
          activeStep={step}
          onStepChange={setStep}
          presets={MP_PRESETS}
          selectedPresetId={presetId}
          onSelectPreset={(p) => {
            setPresetId(p.id);
            setCreateForm((prev) => ({ ...prev, ...p.values }));
          }}
          onSubmit={handleCreate}
          submitLabel="Open room"
          submitting={creating}
          canContinue={step > 0 || createForm.topic.trim().length >= 4}
          optionalSkipLabel={step === 0 ? 'Quick open room' : ''}
        >
          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="ps-label">Room mode</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      ['debate', 'Debate'],
                      ['group_discussion', 'Group'],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setCreateForm({ ...createForm, mode: val })}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border cursor-pointer ${
                          createForm.mode === val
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
                  <span className="ps-label">Visibility</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      ['public', 'Public'],
                      ['private', 'Invite code'],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setCreateForm({ ...createForm, visibility: val })}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border cursor-pointer ${
                          createForm.visibility === val
                            ? 'bg-[#c6f19d]/18 text-[#c6f19d] border-[#c6f19d]'
                            : 'border-white/14 text-[#9aa39a] hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="ps-label">Motion or discussion topic *</label>
                <input
                  className="ps-input"
                  required
                  placeholder="e.g. This House would tax automated displacement"
                  value={createForm.topic}
                  onChange={(e) => setCreateForm({ ...createForm, topic: e.target.value })}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              {createForm.mode === 'debate' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="ps-label">Your bench</label>
                    <select
                      className="ps-input"
                      value={createForm.side}
                      onChange={(e) => setCreateForm({ ...createForm, side: e.target.value })}
                    >
                      <option value="proposition">Proposition</option>
                      <option value="opposition">Opposition</option>
                    </select>
                  </div>
                  <div>
                    <label className="ps-label">Format</label>
                    <select
                      className="ps-input"
                      value={createForm.debate_format}
                      onChange={(e) => setCreateForm({ ...createForm, debate_format: e.target.value })}
                    >
                      {(formats.length ? formats : [{ id: 'british_parliamentary', name: 'British Parliamentary' }]).map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="ps-label">Language</label>
                  <select
                    className="ps-input"
                    value={createForm.language}
                    onChange={(e) => setCreateForm({ ...createForm, language: e.target.value })}
                  >
                    {Object.entries(languages).map(([code, meta]) => (
                      <option key={code} value={code}>{meta.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="ps-label">Max speakers</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[4, 8, 12, 24].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCreateForm({ ...createForm, max_participants: n })}
                        className={`px-3 py-2 rounded-xl text-xs ps-mono border cursor-pointer ${
                          Number(createForm.max_participants) === n
                            ? 'bg-[#c6f19d]/15 border-[#c6f19d] text-[#c6f19d]'
                            : 'border-white/14 text-[#9aa39a] hover:text-white'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-white/90 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createForm.ai_enabled}
                  onChange={(e) => setCreateForm({ ...createForm, ai_enabled: e.target.checked })}
                  className="accent-[#c6f19d] w-4 h-4"
                />
                <Sparkles className="w-4 h-4 text-[#c6f19d]" />
                Include AI opponent / panelist
              </label>
            </div>
          )}
        </StepWizard>
      </div>

      <div className="lg:col-span-6 space-y-6">
        <div className="ps-surface p-6 space-y-3">
          <h3 className="text-base font-medium text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#c6f19d]" />
            Join with invite code
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              className="ps-input sm:col-span-5"
              placeholder="Invite code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
            />
            <input
              className="ps-input sm:col-span-4"
              placeholder="Display name (optional)"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
            />
            <button
              type="button"
              disabled={joining || !joinCode.trim()}
              onClick={() => handleJoin({ invite_code: joinCode.trim() })}
              className="ps-pill-btn ps-pill-btn--secondary sm:col-span-3"
            >
              {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join'}
            </button>
          </div>
        </div>

        <div className="ps-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#c6f19d]" />
              Public active rooms
            </h3>
            <button
              type="button"
              onClick={loadRooms}
              className="text-xs text-[#c6f19d] hover:underline cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {loadingRooms ? (
            <div className="h-24 animate-pulse bg-white/5 rounded-xl" />
          ) : rooms.length === 0 ? (
            <p className="text-sm text-[#9aa39a]">No public rooms open right now. Launch one on the left.</p>
          ) : (
            <div className="space-y-3">
              {rooms.map((r) => (
                <div key={r.public_id} className="ps-surface-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs ps-mono text-[#c6f19d]">
                      <span className="capitalize">{r.mode.replace('_', ' ')}</span>
                      <span>·</span>
                      <span>{r.participant_count}/{r.max_participants} speakers</span>
                      {r.ai_enabled && <span>· AI active</span>}
                    </div>
                    <p className="text-sm font-medium text-white mt-1">{r.topic}</p>
                    <p className="text-xs text-[#9aa39a]">Host: {r.host_name}</p>
                  </div>
                  <button
                    type="button"
                    disabled={joining}
                    onClick={() => handleJoin({ public_id: r.public_id })}
                    className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs shrink-0"
                  >
                    Join room
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
