import React, { useState } from 'react';
import { Award, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { AnimatedBar, ScoreRing } from './MotionPrimitives';

export default function EvaluationReport({ session, evaluation = null, onRestart }) {
  const [showTranscript, setShowTranscript] = useState(false);

  if (!session && !evaluation) return null;

  const pct = Math.round(
    session?.percentage_score ?? evaluation?.overall_score ?? 0
  );
  const readiness = Math.round(
    session?.readiness_score ?? evaluation?.overall_score ?? pct
  );
  const summary =
    session?.summary_feedback ||
    evaluation?.detailed_feedback ||
    evaluation?.summary ||
    'Your rehearsal report is complete.';
  const strengths = session?.strengths?.length
    ? session.strengths
    : evaluation?.strengths || [];
  const improvements = session?.improvements?.length
    ? session.improvements
    : evaluation?.areas_for_improvement || evaluation?.improvements || [];
  const rubric = session?.rubric || [];
  const wudc = session?.wudc;
  const responses = session?.responses || [];

  return (
    <div className="space-y-6">
      <div className="ps-surface p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <ScoreRing value={pct} max={100} size={110} label="Score %" />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#c6f19d]/15 text-[#c6f19d] border border-[#c6f19d]/30 ps-mono">
                  {session?.mode_label || 'Completed'}
                </span>
                {wudc && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white ps-mono">
                    <Award className="w-3.5 h-3.5 text-[#c6f19d]" />
                    WUDC {wudc.score || ''} · {wudc.label || wudc.tier || ''}
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-normal text-white">{session?.title || 'Session report'}</h2>
              <p className="text-sm text-[#9aa39a] mt-1">
                Readiness {readiness}/100 · {session?.duration_label || 'Completed'}
              </p>
            </div>
          </div>
          {onRestart && (
            <button type="button" onClick={onRestart} className="ps-pill-btn ps-pill-btn--primary">
              Start another session
            </button>
          )}
        </div>

        <p className="mt-6 text-base text-white/90 leading-relaxed border-t border-white/10 pt-5">
          {summary}
        </p>
      </div>

      {rubric.length > 0 && (
        <div className="ps-surface p-6">
          <h3 className="text-lg font-medium text-white mb-4">Rubric breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rubric.map((item, idx) => {
              const max = Number(item.max_score || 10);
              const val = Number(item.score || 0);
              return (
                <div key={`${item.criterion}-${idx}`} className="ps-surface-subtle p-4 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white">{item.criterion}</span>
                    <span className="text-[#c6f19d] ps-mono">{val} / {max}</span>
                  </div>
                  <AnimatedBar percent={(val / Math.max(max, 1)) * 100} />
                  {item.comment && <p className="text-xs text-[#9aa39a] leading-relaxed">{item.comment}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="ps-surface p-6 space-y-3">
          <h3 className="text-base font-medium text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#c6f19d]" />
            Strengths
          </h3>
          {strengths.length ? (
            <ul className="space-y-2 text-sm text-white/85">
              {strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c6f19d] mt-2 shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#9aa39a]">No strengths recorded.</p>
          )}
        </div>

        <div className="ps-surface p-6 space-y-3">
          <h3 className="text-base font-medium text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300" />
            Next improvements
          </h3>
          {improvements.length ? (
            <ul className="space-y-2 text-sm text-white/85">
              {improvements.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-300 mt-2 shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#9aa39a]">No improvements recorded.</p>
          )}
        </div>
      </div>

      {responses.length > 0 && (
        <div className="ps-surface p-6 space-y-4">
          <h3 className="text-lg font-medium text-white">Turn-by-turn feedback</h3>
          <div className="space-y-4">
            {responses.map((item) => (
              <div key={item.index} className="ps-surface-subtle p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-medium text-white">
                    <span className="text-[#c6f19d] ps-mono mr-2">Q{item.number}</span>
                    {item.question}
                  </p>
                  <span className="shrink-0 px-2.5 py-1 rounded-full text-xs ps-mono bg-white/10 text-[#c6f19d]">
                    {item.is_skipped ? 'Skipped' : `${item.score}/${item.max_score}`}
                  </span>
                </div>
                {item.answer && (
                  <p className="text-sm text-[#9aa39a] bg-black/20 p-3 rounded-xl">{item.answer}</p>
                )}
                {item.feedback && (
                  <p className="text-sm text-white/85 leading-relaxed">{item.feedback}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {session?.transcript && (
        <div className="ps-surface p-5">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-medium text-white cursor-pointer"
          >
            <span>Full session transcript</span>
            {showTranscript ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showTranscript && (
            <pre className="mt-4 text-xs text-[#9aa39a] whitespace-pre-wrap font-mono leading-relaxed border-t border-white/10 pt-4">
              {session.transcript}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
