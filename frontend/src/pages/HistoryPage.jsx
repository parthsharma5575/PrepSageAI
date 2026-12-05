import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Play, Eye, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import EvaluationReport from '../components/EvaluationReport';
import { InteractiveCard, PageTransition } from '../components/MotionPrimitives';

export default function HistoryPage() {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  // Detail state
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(Boolean(publicId));

  // List state
  const [filters, setFilters] = useState({
    search: '',
    mode: 'all',
    status: 'all',
    difficulty: 'all',
    min_score: '',
  });
  const [offset, setOffset] = useState(0);
  const limit = 20;
  const [listData, setListData] = useState(null);
  const [loadingList, setLoadingList] = useState(!publicId);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await api.listPractice({ ...filters, limit, offset });
      setListData(res);
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not load sessions', message: err.message });
    } finally {
      setLoadingList(false);
    }
  }, [filters, offset, pushToast]);

  useEffect(() => {
    if (publicId) {
      setLoadingDetail(true);
      api.getPractice(publicId)
        .then(setDetail)
        .catch((err) => pushToast({ tone: 'error', title: 'Session not found', message: err.message }))
        .finally(() => setLoadingDetail(false));
    } else {
      setDetail(null);
      loadList();
    }
  }, [publicId, loadList, pushToast]);

  if (publicId) {
    return (
      <AppShell
        title={detail?.title || 'Session detail'}
        subtitle={detail ? `${detail.mode_label} · ${detail.created_label}` : 'Loading report…'}
        actions={
          <div className="flex items-center gap-2">
            {detail?.is_resumable && (
              <Link to={`/practice/${detail.public_id}`} className="ps-pill-btn ps-pill-btn--primary no-underline">
                <Play className="w-4 h-4" /> Resume session
              </Link>
            )}
            <Link to="/history" className="ps-pill-btn ps-pill-btn--secondary no-underline">
              Back to history
            </Link>
          </div>
        }
      >
        {loadingDetail ? (
          <div className="ps-surface h-64 animate-pulse opacity-60" />
        ) : (
          <PageTransition>
            <EvaluationReport session={detail} onRestart={() => navigate('/interview')} />
          </PageTransition>
        )}
      </AppShell>
    );
  }

  const counts = listData?.counts || {};
  const sessions = listData?.sessions || [];
  const total = listData?.total || 0;

  return (
    <AppShell
      title="Session history"
      subtitle="Search past interviews, debates, group discussions, and open rehearsals."
    >
      <PageTransition className="space-y-6">
        {/* Aggregate counters */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Total', counts.total ?? 0],
            ['Completed', counts.completed ?? 0],
            ['Open', counts.open ?? 0],
            ['Avg score', `${counts.average ?? 0}%`],
            ['Minutes', counts.minutes ?? 0],
          ].map(([label, val]) => (
            <div key={label} className="ps-surface p-4">
              <p className="text-xs text-[#9aa39a]">{label}</p>
              <p className="text-2xl font-normal text-white ps-mono mt-1">{val}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="ps-surface p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-4">
            <Search className="w-4 h-4 text-[#9aa39a] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              className="ps-input pl-10"
              placeholder="Search title, topic, or role…"
              value={filters.search}
              onChange={(e) => {
                setOffset(0);
                setFilters({ ...filters, search: e.target.value });
              }}
            />
          </div>
          <select
            className="ps-input sm:col-span-2"
            value={filters.mode}
            onChange={(e) => {
              setOffset(0);
              setFilters({ ...filters, mode: e.target.value });
            }}
          >
            <option value="all">All modes</option>
            <option value="interview">Interview</option>
            <option value="debate">Debate</option>
            <option value="group_discussion">Group discussion</option>
            <option value="coaching">Coaching</option>
          </select>
          <select
            className="ps-input sm:col-span-2"
            value={filters.status}
            onChange={(e) => {
              setOffset(0);
              setFilters({ ...filters, status: e.target.value });
            }}
          >
            <option value="all">All states</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In progress</option>
            <option value="paused">Paused</option>
            <option value="abandoned">Abandoned</option>
          </select>
          <select
            className="ps-input sm:col-span-2"
            value={filters.difficulty}
            onChange={(e) => {
              setOffset(0);
              setFilters({ ...filters, difficulty: e.target.value });
            }}
          >
            <option value="all">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <input
            type="number"
            min={0}
            max={100}
            className="ps-input sm:col-span-2"
            placeholder="Min score %"
            value={filters.min_score}
            onChange={(e) => {
              setOffset(0);
              setFilters({ ...filters, min_score: e.target.value });
            }}
          />
        </div>

        {/* Sessions list */}
        <div className="space-y-3">
          {loadingList ? (
            <div className="ps-surface p-8 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#c6f19d]" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="ps-surface p-8 text-center text-sm text-[#9aa39a]">
              No matching sessions found.
            </div>
          ) : (
            sessions.map((s, idx) => (
              <InteractiveCard
                key={s.public_id}
                delay={idx * 0.02}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs ps-mono">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#c6f19d]/15 text-[#c6f19d]">
                      {s.mode_label}
                    </span>
                    <span className="text-[#9aa39a] capitalize">{s.difficulty}</span>
                    <span className="text-[#9aa39a]">·</span>
                    <span className="text-[#9aa39a]">{s.created_label}</span>
                  </div>
                  <h2 className="text-base font-medium text-white truncate">{s.title}</h2>
                  <p className="text-xs text-[#9aa39a]">
                    {s.status_label} · {s.duration_label}
                    {s.wudc ? ` · WUDC ${s.wudc.score || ''}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {s.status === 'completed' && (
                    <span className="text-lg font-medium text-[#c6f19d] ps-mono">
                      {Math.round(s.percentage_score)}%
                    </span>
                  )}
                  {s.is_resumable && (
                    <Link
                      to={`/practice/${s.public_id}`}
                      className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs no-underline"
                    >
                      <Play className="w-3.5 h-3.5" /> Resume
                    </Link>
                  )}
                  <Link
                    to={`/history/${s.public_id}`}
                    className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-xs no-underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> Report
                  </Link>
                </div>
              </InteractiveCard>
            ))
          )}
        </div>

        {total > limit && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#9aa39a] ps-mono">
              Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - limit))}
                className="ps-pill-btn ps-pill-btn--secondary min-h-[36px] px-3 text-xs"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={offset + limit >= total}
                onClick={() => setOffset((o) => o + limit)}
                className="ps-pill-btn ps-pill-btn--secondary min-h-[36px] px-3 text-xs"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </PageTransition>
    </AppShell>
  );
}
