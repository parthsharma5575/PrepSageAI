import React, { useCallback, useEffect, useState } from 'react';
import { Shield, Users, FileCode2, Activity, Download, Plus, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import { PageTransition } from '../components/MotionPrimitives';

export default function AdminPage() {
  const { pushToast } = useToast();
  const [tab, setTab] = useState('overview'); // overview | learners | content | sessions | audit
  const [overview, setOverview] = useState(null);
  const [providers, setProviders] = useState(null);
  const [learners, setLearners] = useState([]);
  const [content, setContent] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newContent, setNewContent] = useState({
    mode: 'interview',
    title: '',
    prompt: '',
    guidance: '',
    category: 'general',
    topic: '',
    difficulty: 'intermediate',
    duration_seconds: 120,
  });
  const [savingContent, setSavingContent] = useState(false);

  const loadTab = useCallback(async (activeTab) => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const [ov, pm] = await Promise.all([api.getAdminOverview(), api.getAdminProviderMetrics()]);
        setOverview(ov);
        setProviders(pm);
      } else if (activeTab === 'learners') {
        const res = await api.getAdminLearners(50, 0);
        setLearners(res?.learners || []);
      } else if (activeTab === 'content') {
        const res = await api.getAdminContent(50, 0);
        setContent(res?.content || []);
      } else if (activeTab === 'sessions') {
        const res = await api.getAdminSessions(50, 0);
        setSessions(res?.sessions || []);
      } else if (activeTab === 'audit') {
        const res = await api.getAdminAudit(100, 0);
        setAudit(res?.records || []);
      }
    } catch (err) {
      pushToast({ tone: 'error', title: 'Admin query failed', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadTab(tab);
  }, [tab, loadTab]);

  const toggleLearner = async (learner) => {
    try {
      await api.updateAdminLearner(learner.id, { is_active: !learner.is_active });
      pushToast({ title: `Updated ${learner.email}` });
      loadTab('learners');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Update failed', message: err.message });
    }
  };

  const toggleRole = async (learner) => {
    const nextRole = learner.role === 'admin' ? 'student' : 'admin';
    try {
      await api.updateAdminLearner(learner.id, { role: nextRole });
      pushToast({ title: `Role set to ${nextRole}` });
      loadTab('learners');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleCreateContent = async (e) => {
    e.preventDefault();
    setSavingContent(true);
    try {
      await api.createAdminContent({
        ...newContent,
        duration_seconds: Number(newContent.duration_seconds),
      });
      setNewContent({
        mode: 'interview',
        title: '',
        prompt: '',
        guidance: '',
        category: 'general',
        topic: '',
        difficulty: 'intermediate',
        duration_seconds: 120,
      });
      pushToast({ title: 'Prompt saved' });
      loadTab('content');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not save prompt', message: err.message });
    } finally {
      setSavingContent(false);
    }
  };

  const toggleContent = async (item) => {
    try {
      await api.toggleAdminContent(item.id, !item.is_active);
      loadTab('content');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Toggle failed', message: err.message });
    }
  };

  return (
    <AppShell
      title="Operations console"
      subtitle="Platform health, provider observability, learner access, prompt library, and CSV audit exports."
      actions={
        <div className="flex flex-wrap gap-2">
          {['learners', 'sessions', 'audit'].map((kind) => (
            <a
              key={kind}
              href={api.getAdminExportUrl(kind)}
              className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-3.5 text-xs no-underline"
            >
              <Download className="w-3.5 h-3.5 text-[#c6f19d]" /> Export {kind}
            </a>
          ))}
        </div>
      }
    >
      <PageTransition className="space-y-6">
        <div className="inline-flex flex-wrap p-1 rounded-full bg-[#162a17] border border-white/12 gap-1">
          {[
            ['overview', 'Overview & providers', Activity],
            ['learners', 'Learners', Users],
            ['content', 'Prompt library', FileCode2],
            ['sessions', 'Sessions', Shield],
            ['audit', 'Audit log', Shield],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                tab === id ? 'bg-[#c6f19d] text-[#0f1f10]' : 'text-[#9aa39a] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="ps-surface p-8 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-[#c6f19d]" />
          </div>
        ) : (
          <>
            {tab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    ['Total users', overview.users],
                    ['All sessions', overview.sessions],
                    ['Completed', overview.completed_sessions],
                    ['Failed', overview.failed_sessions],
                    ['Prompts', overview.content],
                  ].map(([k, v]) => (
                    <div key={k} className="ps-surface p-4">
                      <p className="text-xs text-[#9aa39a]">{k}</p>
                      <p className="text-2xl font-normal text-white ps-mono mt-1">{v}</p>
                    </div>
                  ))}
                </div>

                {providers && (
                  <div className="ps-surface p-6 space-y-4">
                    <h2 className="text-base font-medium text-white">AI & speech provider status</h2>
                    <pre className="text-xs text-[#9aa39a] bg-black/25 p-4 rounded-xl overflow-x-auto ps-mono">
                      {JSON.stringify(providers, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {tab === 'learners' && (
              <div className="ps-surface overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs text-[#9aa39a] ps-mono">
                    <tr>
                      <th className="p-4">Learner</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Sessions</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {learners.map((l) => (
                      <tr key={l.id}>
                        <td className="p-4">
                          <p className="font-medium text-white">{l.full_name || '—'}</p>
                          <p className="text-xs text-[#9aa39a]">{l.email}</p>
                        </td>
                        <td className="p-4 ps-mono text-xs capitalize text-white">{l.role}</td>
                        <td className="p-4">
                          {l.is_active ? (
                            <span className="inline-flex items-center gap-1 text-xs text-[#c6f19d]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-red-300">
                              <XCircle className="w-3.5 h-3.5" /> Disabled
                            </span>
                          )}
                        </td>
                        <td className="p-4 ps-mono text-xs text-white">{l.session_count}</td>
                        <td className="p-4 flex gap-2">
                          <button
                            type="button"
                            onClick={() => toggleLearner(l)}
                            className="text-xs px-3 py-1 rounded-full border border-white/15 text-white hover:border-[#c6f19d]/50 cursor-pointer"
                          >
                            {l.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRole(l)}
                            className="text-xs px-3 py-1 rounded-full border border-white/15 text-[#9aa39a] hover:text-white cursor-pointer"
                          >
                            Make {l.role === 'admin' ? 'student' : 'admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'content' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form onSubmit={handleCreateContent} className="lg:col-span-5 ps-surface p-6 space-y-3.5">
                  <h2 className="text-base font-medium text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#c6f19d]" />
                    Add curated prompt
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      className="ps-input"
                      value={newContent.mode}
                      onChange={(e) => setNewContent({ ...newContent, mode: e.target.value })}
                    >
                      <option value="interview">Interview</option>
                      <option value="debate">Debate</option>
                      <option value="group_discussion">Group discussion</option>
                      <option value="coaching">Coaching</option>
                    </select>
                    <select
                      className="ps-input"
                      value={newContent.difficulty}
                      onChange={(e) => setNewContent({ ...newContent, difficulty: e.target.value })}
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="expert">Expert</option>
                    </select>
                  </div>
                  <input
                    required
                    minLength={3}
                    className="ps-input"
                    placeholder="Title"
                    value={newContent.title}
                    onChange={(e) => setNewContent({ ...newContent, title: e.target.value })}
                  />
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    className="ps-input"
                    placeholder="Prompt text…"
                    value={newContent.prompt}
                    onChange={(e) => setNewContent({ ...newContent, prompt: e.target.value })}
                  />
                  <input
                    className="ps-input"
                    placeholder="Guidance (optional)"
                    value={newContent.guidance}
                    onChange={(e) => setNewContent({ ...newContent, guidance: e.target.value })}
                  />
                  <button type="submit" disabled={savingContent} className="ps-pill-btn ps-pill-btn--primary w-full">
                    {savingContent ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save prompt'}
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {content.map((c) => (
                    <div key={c.id} className="ps-surface p-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs ps-mono text-[#c6f19d]">
                          <span>{c.mode}</span>
                          <span>·</span>
                          <span>{c.difficulty}</span>
                        </div>
                        <p className="text-sm font-medium text-white mt-1">{c.title}</p>
                        <p className="text-xs text-[#9aa39a] mt-1">{c.prompt}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleContent(c)}
                        className={`text-xs px-3 py-1 rounded-full border shrink-0 cursor-pointer ${
                          c.is_active
                            ? 'border-[#c6f19d]/40 text-[#c6f19d]'
                            : 'border-white/15 text-[#9aa39a]'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Archived'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'sessions' && (
              <div className="ps-surface overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs text-[#9aa39a] ps-mono">
                    <tr>
                      <th className="p-4">Learner</th>
                      <th className="p-4">Session</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Score</th>
                      <th className="p-4">Provider</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {sessions.map((s) => (
                      <tr key={s.public_id}>
                        <td className="p-4 text-xs text-[#9aa39a]">{s.learner_email}</td>
                        <td className="p-4">
                          <p className="text-white font-medium">{s.title}</p>
                          <p className="text-xs text-[#9aa39a]">{s.mode_label}</p>
                        </td>
                        <td className="p-4 text-xs ps-mono text-white">{s.status_label}</td>
                        <td className="p-4 text-xs ps-mono text-[#c6f19d]">{Math.round(s.percentage_score)}%</td>
                        <td className="p-4 text-xs ps-mono text-[#9aa39a]">{s.provider}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'audit' && (
              <div className="ps-surface overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#9aa39a] ps-mono">
                    <tr>
                      <th className="p-3.5">Timestamp</th>
                      <th className="p-3.5">Actor</th>
                      <th className="p-3.5">Action</th>
                      <th className="p-3.5">Outcome</th>
                      <th className="p-3.5">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {audit.map((r, i) => (
                      <tr key={i}>
                        <td className="p-3.5 ps-mono text-[#9aa39a] whitespace-nowrap">{r.created_at}</td>
                        <td className="p-3.5 text-white">{r.actor_email || 'system'}</td>
                        <td className="p-3.5 ps-mono text-[#c6f19d]">{r.action}</td>
                        <td className="p-3.5 ps-mono text-white">{r.outcome}</td>
                        <td className="p-3.5 text-[#9aa39a]">{r.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </PageTransition>
    </AppShell>
  );
}
