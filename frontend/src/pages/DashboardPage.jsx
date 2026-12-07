import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mic,
  Scale,
  MessageSquare,
  Sparkles,
  Plus,
  Check,
  Upload,
  FileText,
  Trophy,
  Flame,
  ArrowUpRight,
  Loader2,
  Target,
  ListTodo,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import {
  AnimatedBar,
  EASE_ENTER,
  InteractiveCard,
  PageTransition,
  ScoreRing,
} from '../components/MotionPrimitives';

function ScoreTrendChart({ trend = [] }) {
  if (!trend.length) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-[#9aa39a] border border-dashed border-white/10 rounded-xl">
        Complete two or more sessions to plot your score trend.
      </div>
    );
  }
  const width = 520;
  const height = 160;
  const padX = 24;
  const padY = 20;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const points = trend.map((item, idx) => {
    const x = trend.length === 1 ? width / 2 : padX + (idx / (trend.length - 1)) * usableW;
    const y = padY + (1 - Math.max(0, Math.min(100, item.score || 0)) / 100) * usableH;
    return { x, y, ...item };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${points[0].x.toFixed(1)},${height - padY} ${polyline} ${points[points.length - 1].x.toFixed(1)},${height - padY}`;

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id="psTrendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#c6f19d" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#c6f19d" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 50, 75, 100].map((v) => {
          const y = padY + (1 - v / 100) * usableH;
          return (
            <g key={v}>
              <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
              <text x={4} y={y + 4} fill="#9aa39a" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {v}
              </text>
            </g>
          );
        })}
        {points.length > 1 && <polygon points={area} fill="url(#psTrendFill)" />}
        {points.length > 1 && (
          <motion.polyline
            fill="none"
            stroke="#c6f19d"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, ease: EASE_ENTER }}
          />
        )}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#0f1f10" stroke="#c6f19d" strokeWidth="2" />
            <title>{`${p.date} · ${p.mode_label}: ${p.score}%`}</title>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between text-[11px] text-[#9aa39a] ps-mono px-4">
        <span>{points[0]?.date}</span>
        <span>Latest: {points[points.length - 1]?.score}%</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, openWalkthrough } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const autoTourRef = useRef(false);

  // Goal & Task form states
  const [goalForm, setGoalForm] = useState({ title: '', mode: 'interview', target_sessions: 5, target_score: 80 });
  const [taskForm, setTaskForm] = useState({ title: '', mode: 'interview', estimated_minutes: 25 });
  const [savingGoal, setSavingGoal] = useState(false);
  const [savingTask, setSavingTask] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [homeRes, docsRes] = await Promise.all([api.getHome(), api.getDocuments()]);
      setData(homeRes);
      setDocs(docsRes?.documents || []);
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not load workspace', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (loading || !user || user.tour_completed !== false || autoTourRef.current) return undefined;
    autoTourRef.current = true;
    const timer = setTimeout(() => openWalkthrough(), 280);
    return () => clearTimeout(timer);
  }, [loading, user, openWalkthrough]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadDocument(file);
      pushToast({ title: 'Document attached', message: res?.message || `${file.name} extracted.` });
      await loadAll();
    } catch (err) {
      pushToast({ tone: 'error', title: 'Upload rejected', message: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalForm.title.trim()) return;
    setSavingGoal(true);
    try {
      await api.createGoal({
        ...goalForm,
        target_sessions: Number(goalForm.target_sessions),
        target_score: Number(goalForm.target_score),
      });
      setGoalForm({ title: '', mode: 'interview', target_sessions: 5, target_score: 80 });
      pushToast({ title: 'Goal created', message: 'Progress tracks automatically as you finish sessions.' });
      await loadAll();
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not save goal', message: err.message });
    } finally {
      setSavingGoal(false);
    }
  };

  const handleGoalStatus = async (goalId, status) => {
    try {
      await api.patchGoalStatus(goalId, status);
      await loadAll();
    } catch (err) {
      pushToast({ tone: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setSavingTask(true);
    try {
      await api.createTask({
        ...taskForm,
        estimated_minutes: Number(taskForm.estimated_minutes),
      });
      setTaskForm({ title: '', mode: 'interview', estimated_minutes: 25 });
      pushToast({ title: 'Task added' });
      await loadAll();
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not add task', message: err.message });
    } finally {
      setSavingTask(false);
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await api.patchTaskStatus(taskId, status);
      await loadAll();
    } catch (err) {
      pushToast({ tone: 'error', title: 'Update failed', message: err.message });
    }
  };

  if (loading) {
    return (
      <AppShell title="Workspace" subtitle="Loading your preparation summary…">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ps-surface h-32 animate-pulse opacity-60" />
          ))}
        </div>
      </AppShell>
    );
  }

  const summary = data?.summary || {};
  const analytics = data?.analytics || {};
  const onboarding = data?.onboarding || {};
  const goals = data?.goals || [];
  const tasks = data?.tasks || [];
  const activity = data?.activity || [];

  const quickRooms = [
    {
      to: '/interview',
      tourId: 'room-interview',
      title: 'Virtual interview',
      desc: 'Timed rounds with Lisa or Bob, follow-up probes, and rubric grading.',
      icon: Mic,
      tag: 'Voice & text',
    },
    {
      to: '/debate',
      tourId: 'room-debate',
      title: 'Debate arena',
      desc: '5 formats, Points of Information, AI opponent or multiplayer lobby.',
      icon: Scale,
      tag: 'WUDC scale',
    },
    {
      to: '/gd',
      tourId: 'room-gd',
      title: 'Group discussion',
      desc: 'Multi-speaker AI panels or shared invite-code rooms.',
      icon: MessageSquare,
      tag: 'Up to 24 speakers',
    },
    {
      to: '/coach',
      tourId: 'room-coach',
      title: 'AI coach',
      desc: 'Refine intros, structure stories, and unblock weak criteria.',
      icon: Sparkles,
      tag: '1-on-1',
    },
  ];

  return (
    <AppShell
      title={onboarding.target_role ? `Preparing for ${onboarding.target_role}` : 'Preparation workspace'}
      subtitle={
        onboarding.completed
          ? `${onboarding.experience_level || 'Active'} track · Weekly target ${summary.week_sessions || 0}/${summary.weekly_target || 3} sessions`
          : 'Complete your preparation brief or jump straight into a live rehearsal room.'
      }
      actions={
        !onboarding.completed && (
          <Link to="/onboarding" className="ps-pill-btn ps-pill-btn--primary no-underline">
            Finish preparation brief
          </Link>
        )
      }
    >
      <PageTransition className="space-y-8">
        {/* Quick launch arenas */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickRooms.map((room, idx) => {
            const Icon = room.icon;
            return (
              <InteractiveCard
                key={room.to}
                data-tour={room.tourId}
                delay={idx * 0.04}
                onClick={() => navigate(room.to)}
                className="p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#c6f19d]/15 text-[#c6f19d] border border-[#c6f19d]/25">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 text-[#9aa39a] ps-mono">
                    {room.tag}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-medium text-white flex items-center justify-between">
                    {room.title}
                    <ArrowUpRight className="w-4 h-4 text-[#c6f19d]" />
                  </h2>
                  <p className="text-xs text-[#9aa39a] mt-1.5 leading-relaxed">{room.desc}</p>
                </div>
              </InteractiveCard>
            );
          })}
        </section>

        {/* Summary KPIs + Score Trend */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <InteractiveCard data-tour="overview" className="lg:col-span-5 p-6 flex flex-col justify-between gap-6">
            <div className="flex items-center gap-6">
              <ScoreRing value={summary.readiness || 0} size={108} label="Readiness" />
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#c6f19d] ps-mono">
                  <Flame className="w-3.5 h-3.5" />
                  {summary.practice_streak || 0}-day streak · {summary.total_points || 0} pts
                </span>
                <h2 className="text-xl font-medium text-white capitalize">
                  {summary.level || 'beginner'} tier
                </h2>
                <p className="text-xs text-[#9aa39a]">
                  {summary.completed_sessions || 0} completed · {summary.practice_minutes || 0} min practiced
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9aa39a]">Weekly cadence</span>
                <span className="text-white ps-mono">
                  {summary.week_sessions || 0} / {summary.weekly_target || 3} sessions ({summary.weekly_percent || 0}%)
                </span>
              </div>
              <AnimatedBar percent={summary.weekly_percent || 0} />
            </div>

            {analytics.recommendations?.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <p className="text-xs font-medium text-[#9aa39a]">Coach focus</p>
                {analytics.recommendations.slice(0, 2).map((rec, i) => (
                  <p key={i} className="text-xs text-white/85 leading-relaxed">• {rec}</p>
                ))}
              </div>
            )}
          </InteractiveCard>

          <InteractiveCard className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-medium text-white">Score trend</h2>
                <p className="text-xs text-[#9aa39a]">Average score: {summary.average_score || 0}% across completed sittings</p>
              </div>
              <Link to="/history" className="text-xs text-[#c6f19d] hover:underline no-underline">
                View all sessions
              </Link>
            </div>
            <ScoreTrendChart trend={analytics.score_trend || []} />
            {analytics.strengths?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                {analytics.strengths.map((s) => (
                  <span key={s.criterion} className="text-xs px-3 py-1 rounded-full bg-[#c6f19d]/10 text-[#c6f19d] ps-mono">
                    {s.criterion}: {s.score}/10
                  </span>
                ))}
              </div>
            )}
          </InteractiveCard>
        </section>

        {/* Goals & Tasks */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <InteractiveCard className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-[#c6f19d]" />
                Preparation goals
              </h2>
              <span className="text-xs text-[#9aa39a] ps-mono">{goals.length} active</span>
            </div>

            <form onSubmit={handleCreateGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                className="ps-input sm:col-span-6"
                placeholder="New goal (e.g. 5 mock backend interviews)"
                value={goalForm.title}
                onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              />
              <select
                className="ps-input sm:col-span-3"
                value={goalForm.mode}
                onChange={(e) => setGoalForm({ ...goalForm, mode: e.target.value })}
              >
                <option value="interview">Interview</option>
                <option value="debate">Debate</option>
                <option value="group_discussion">GD</option>
                <option value="coaching">Coach</option>
              </select>
              <button
                type="submit"
                disabled={savingGoal}
                className="ps-pill-btn ps-pill-btn--primary sm:col-span-3 px-4"
              >
                {savingGoal ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add</>}
              </button>
            </form>

            <div className="space-y-3 max-h-72 overflow-y-auto ps-scroll pr-1">
              {goals.length === 0 && (
                <p className="text-sm text-[#9aa39a]">No goals yet. Add one above to track completion automatically.</p>
              )}
              {goals.map((g) => (
                <div key={g.id} className="ps-surface-subtle p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">{g.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs ps-mono text-[#c6f19d]">
                        {g.completed_sessions}/{g.target_sessions}
                      </span>
                      {g.status !== 'achieved' && (
                        <button
                          type="button"
                          onClick={() => handleGoalStatus(g.id, 'achieved')}
                          title="Mark achieved"
                          className="p-1 rounded-full hover:bg-[#c6f19d]/20 text-[#9aa39a] hover:text-[#c6f19d] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <AnimatedBar percent={g.progress_percent || 0} height={5} />
                </div>
              ))}
            </div>
          </InteractiveCard>

          <InteractiveCard className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-white flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-[#c6f19d]" />
                Practice tasks
              </h2>
              <span className="text-xs text-[#9aa39a] ps-mono">{tasks.length} open</span>
            </div>

            <form onSubmit={handleCreateTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                className="ps-input sm:col-span-6"
                placeholder="Add drill (e.g. Practice 2-min POI rebuttal)"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              />
              <input
                type="number"
                min={5}
                max={480}
                className="ps-input sm:col-span-3"
                value={taskForm.estimated_minutes}
                onChange={(e) => setTaskForm({ ...taskForm, estimated_minutes: e.target.value })}
                title="Estimated minutes"
              />
              <button
                type="submit"
                disabled={savingTask}
                className="ps-pill-btn ps-pill-btn--primary sm:col-span-3 px-4"
              >
                {savingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add</>}
              </button>
            </form>

            <div className="space-y-2.5 max-h-72 overflow-y-auto ps-scroll pr-1">
              {tasks.length === 0 && (
                <p className="text-sm text-[#9aa39a]">No open tasks. Add drills to structure your week.</p>
              )}
              {tasks.map((t) => (
                <div key={t.id} className="ps-surface-subtle p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">{t.title}</p>
                    <p className="text-xs text-[#9aa39a] ps-mono mt-0.5">
                      {t.estimated_minutes} min {t.mode ? `· ${t.mode}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTaskStatus(t.id, 'done')}
                      className="text-xs px-3 py-1.5 rounded-full border border-[#c6f19d]/35 text-[#c6f19d] hover:bg-[#c6f19d]/15 cursor-pointer"
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTaskStatus(t.id, 'skipped')}
                      className="text-xs px-2.5 py-1.5 rounded-full border border-white/12 text-[#9aa39a] hover:text-white cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </InteractiveCard>
        </section>

        {/* Resume / Context Documents + Achievements + Recent Activity */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <InteractiveCard data-tour="docs-goals" className="lg:col-span-5 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-medium text-white">Resume & context files</h2>
                <p className="text-xs text-[#9aa39a]">PDF, DOCX, or TXT up to 2 MB</p>
              </div>
              <label className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-xs cursor-pointer">
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[#c6f19d]" />}
                {uploading ? 'Extracting…' : 'Upload file'}
                <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto ps-scroll">
              {docs.length === 0 && (
                <p className="text-sm text-[#9aa39a]">Upload your resume or case brief so interviews ask tailored follow-ups.</p>
              )}
              {docs.map((d) => (
                <div key={d.id} className="ps-surface-subtle p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-[#c6f19d] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{d.name}</p>
                      <p className="text-[11px] text-[#9aa39a] ps-mono">
                        {d.size_kb} KB · {d.characters} chars · {d.scan_status}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </InteractiveCard>

          <InteractiveCard className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#c6f19d]" />
                Milestones & recent sittings
              </h2>
              <span className="text-xs text-[#9aa39a] ps-mono">
                {(summary.achievements || []).length} / {(summary.achievement_definitions || []).length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(summary.achievement_definitions || []).slice(0, 8).map((def) => {
                const earned = (summary.achievements || []).some((a) => a.key === def.key);
                return (
                  <div
                    key={def.key}
                    className={`p-3 rounded-xl border text-xs transition-colors ${
                      earned
                        ? 'bg-[#c6f19d]/12 border-[#c6f19d]/35 text-white'
                        : 'bg-black/20 border-white/8 text-[#9aa39a] opacity-65'
                    }`}
                  >
                    <p className="font-medium truncate">{def.name}</p>
                    <p className="text-[11px] mt-0.5 line-clamp-2">{def.description}</p>
                  </div>
                );
              })}
            </div>

            {activity.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="text-xs font-medium text-[#9aa39a]">Recent activity</p>
                {activity.slice(0, 4).map((s) => (
                  <Link
                    key={s.public_id}
                    to={`/history/${s.public_id}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-white/5 no-underline transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">{s.title}</p>
                      <p className="text-xs text-[#9aa39a]">{s.mode_label} · {s.created_label}</p>
                    </div>
                    <span className="text-xs ps-mono text-[#c6f19d] shrink-0">
                      {s.status === 'completed' ? `${Math.round(s.percentage_score)}%` : s.status_label}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </InteractiveCard>
        </section>
      </PageTransition>
    </AppShell>
  );
}
