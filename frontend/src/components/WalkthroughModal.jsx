import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  History,
  LayoutDashboard,
  MessageSquare,
  Mic,
  Scale,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { EASE_ENTER } from './MotionPrimitives';

export const TOUR_STEPS = [
  {
    id: 'workspace',
    title: 'Your preparation workspace',
    subtitle: 'Track readiness, streaks, and jump into any practice room from one home view.',
    badge: 'Workspace Overview',
    icon: LayoutDashboard,
    target: '[data-tour="overview"]',
    highlights: [
      'Live readiness ring combines interview, debate, and GD scores',
      'Practice streak and XP tier update automatically after each session',
      'Filter recent sittings or resume where you left off in one click',
    ],
    chips: ['Readiness Score', 'Weekly Target', 'Streak Tracker'],
    route: '/home',
  },
  {
    id: 'interview',
    title: 'Virtual Interviews & 1-on-1 Meet Room',
    subtitle: 'Rehearse with Explorer Lisa or Empathetic Bob inside an immersive 50/50 video call stage.',
    badge: 'Virtual Interview',
    icon: Mic,
    target: '[data-tour="room-interview"]',
    navFallback: '[data-tour="nav-interview"]',
    highlights: [
      'Choose 1–10 min sessions across Behavioral, Technical, Case, or Mixed tracks',
      'Speak aloud with Whisper STT + Orpheus TTS playback or type in the transcript rail',
      'Dynamic follow-up probes adapt to your answers and uploaded resume',
    ],
    chips: ['50/50 Meet Stage', 'Voice & Camera', 'Adaptive Probes'],
    route: '/interview',
  },
  {
    id: 'debate',
    title: 'Debate Arena & Points of Information',
    subtitle: 'Argue Proposition or Opposition with WUDC 50–95 calibration across 5 formats.',
    badge: 'Debate Arena',
    icon: Scale,
    target: '[data-tour="room-debate"]',
    navFallback: '[data-tour="nav-debate"]',
    highlights: [
      'Supports British Parliamentary, Public Forum, Oxford, Asian Parliamentary & Worlds Schools',
      'Respond to live Points of Information (POIs) mid-speech',
      'Structured speech breakdown scores matter, manner, and method',
    ],
    chips: ['5 Debate Formats', 'Live POIs', 'WUDC 50–95 Scale'],
    route: '/debate',
  },
  {
    id: 'gd',
    title: 'Group Discussions & Live Multiplayer',
    subtitle: 'Join an AI panel or open a multiplayer room for up to 24 speakers with invite codes.',
    badge: 'Discussion & Multiplayer',
    icon: Users,
    target: '[data-tour="room-gd"]',
    navFallback: '[data-tour="nav-gd"]',
    highlights: [
      'Switch smoothly between solo AI panels and real-time collaborative rooms',
      'Share room invite codes and manage balanced turn participation',
      'Evaluates initiative, synthesis, active listening, and collaboration',
    ],
    chips: ['AI Panelists', 'Invite Codes', 'Up to 24 Speakers'],
    route: '/gd',
  },
  {
    id: 'coach',
    title: '1-on-1 AI Coach & Context Guidance',
    subtitle: 'Workshop answers, tighten openings, and ask targeted strategy questions anytime.',
    badge: 'AI Coach',
    icon: Sparkles,
    target: '[data-tour="room-coach"]',
    navFallback: '[data-tour="nav-coach"]',
    highlights: [
      'Instant guidance on framing impact metrics, trade-offs, and rebuttals',
      'Test sharper phrasing before entering scored interview or debate rooms',
      'Keep full coaching exchanges saved alongside your prep history',
    ],
    chips: ['Phrasing Feedback', 'Draft Refinement', 'Context Help'],
    route: '/coach',
  },
  {
    id: 'resumes-goals',
    title: 'Resumes, Weekly Goals & Practice Tasks',
    subtitle: 'Attach PDF, DOCX, or TXT context and set session targets to personalize every prompt.',
    badge: 'Resumes & Goals',
    icon: FileText,
    target: '[data-tour="docs-goals"]',
    highlights: [
      'Upload resumes or case briefs up to 2 MB so prompts reference real projects',
      'Track custom goals across interview, debate, GD, or coaching modes',
      'Maintain a focused weekly checklist of drills with time estimates',
    ],
    chips: ['PDF / DOCX / TXT', 'Goal Progress', 'Drill Checklist'],
    route: '/home',
  },
  {
    id: 'history-account',
    title: 'Session Reports, Account & Tour Replay',
    subtitle: 'Review rubric transcripts in History and manage security or replay this tour anytime.',
    badge: 'History & Settings',
    icon: History,
    target: '[data-tour="nav-history"]',
    navFallback: '[data-tour="nav-account"]',
    highlights: [
      'Every completed interview, debate, and GD stores criterion scores and full transcripts',
      'Update your preparation brief, password, and active login sessions in Account',
      'Need a refresher later? Click "Tour" in the top bar anytime',
    ],
    chips: ['Rubric Breakdowns', 'Full Transcripts', 'Replay Anytime'],
    route: '/interview',
    finalCtaLabel: 'Start first interview',
  },
];

function findVisibleRect(selector) {
  if (!selector || typeof document === 'undefined') return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  return { el, rect: r };
}

export default function WalkthroughModal({ open, onClose }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spot, setSpot] = useState(null);
  const [modalDock, setModalDock] = useState('center'); // center | top | bottom | right
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();

  const step = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const measureSpot = useCallback(() => {
    if (!open || !step) {
      setSpot(null);
      return;
    }
    const found = findVisibleRect(step.target) || findVisibleRect(step.navFallback);
    if (!found) {
      setSpot(null);
      setModalDock('center');
      return;
    }
    const { rect } = found;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    const nextSpot = {
      top: Math.max(8, rect.top - pad),
      left: Math.max(8, rect.left - pad),
      width: Math.min(vw - 16, rect.width + pad * 2),
      height: Math.min(vh - 16, rect.height + pad * 2),
    };
    setSpot(nextSpot);

    if (vw < 640) {
      setModalDock('bottom');
    } else if (vw >= 1024 && rect.right < vw * 0.54 && rect.height > vh * 0.34) {
      setModalDock('right');
    } else if (rect.height > vh * 0.48) {
      setModalDock('center');
    } else if (rect.top + rect.height / 2 < vh * 0.44) {
      setModalDock('bottom');
    } else if (rect.top + rect.height / 2 > vh * 0.56) {
      setModalDock('top');
    } else {
      setModalDock('center');
    }
  }, [open, step]);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      return undefined;
    }
    const found = findVisibleRect(step?.target) || findVisibleRect(step?.navFallback);
    if (found?.el) {
      const r = found.el.getBoundingClientRect();
      if (r.top < 76 || r.bottom > window.innerHeight - 24) {
        found.el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center', inline: 'nearest' });
      }
    }
    const t1 = setTimeout(measureSpot, 80);
    const t2 = setTimeout(measureSpot, 380);
    window.addEventListener('resize', measureSpot);
    window.addEventListener('scroll', measureSpot, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measureSpot);
      window.removeEventListener('scroll', measureSpot, true);
    };
  }, [open, stepIndex, location.pathname, step, measureSpot, reduced]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isLast) onClose(true);
        else setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isLast, onClose]);

  const handleFinish = async (navigateTo = null) => {
    await onClose(true);
    if (navigateTo) navigate(navigateTo);
  };

  const StepIcon = step.icon || Compass;
  const dockClasses =
    modalDock === 'bottom'
      ? 'justify-center items-end pb-5 sm:pb-8'
      : modalDock === 'top'
        ? 'justify-center items-start pt-20 sm:pt-24'
        : modalDock === 'right'
          ? 'justify-end items-center pr-6 sm:pr-12 lg:pr-16'
          : 'justify-center items-center';

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex px-3 sm:px-6 ${dockClasses}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ps-tour-title"
        >
        {/* Spotlight cutout overlay or uniform scrim fallback */}
        {spot ? (
          <>
            <div
              className="fixed inset-0"
              onClick={() => onClose(true)}
              aria-hidden="true"
            />
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                top: spot.top,
                left: spot.left,
                width: spot.width,
                height: spot.height,
              }}
              transition={{ duration: reduced ? 0 : 0.28, ease: EASE_ENTER }}
              className="fixed pointer-events-none rounded-2xl border-2 border-[#c6f19d]"
              style={{
                boxShadow: '0 0 0 9999px rgba(7, 15, 8, 0.78), 0 0 28px rgba(198, 241, 157, 0.25)',
              }}
            />
          </>
        ) : (
          <div
            className="fixed inset-0 bg-[#070f08]/80 backdrop-blur-[2px]"
            onClick={() => onClose(true)}
            aria-hidden="true"
          />
        )}

        {/* Walkthrough Modal Card */}
        <motion.div
          key={step.id}
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.985 }}
          transition={{ duration: 0.22, ease: EASE_ENTER }}
          className="relative z-10 w-full max-w-[540px] rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[82svh] overflow-y-auto ps-scroll"
          style={{
            backgroundColor: '#142615',
            border: '1px solid rgba(198, 241, 157, 0.34)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
          }}
        >
          {/* Top bar: mascot + step pill + close */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/static/logo-mark.png"
                alt=""
                width={158}
                height={158}
                className="w-7 h-7 object-contain shrink-0"
                aria-hidden="true"
              />
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] ps-mono bg-[#c6f19d]/15 text-[#c6f19d] border border-[#c6f19d]/30">
                <StepIcon className="w-3.5 h-3.5" />
                {step.badge}
              </span>
              <span className="text-xs ps-mono text-[#9aa39a]">
                {stepIndex + 1} / {TOUR_STEPS.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onClose(true)}
              aria-label="Close walkthrough"
              className="p-1.5 rounded-full text-[#9aa39a] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive step indicators */}
          <div className="mt-4 grid grid-cols-7 gap-1.5" role="tablist" aria-label="Walkthrough steps">
            {TOUR_STEPS.map((item, idx) => {
              const active = idx === stepIndex;
              const visited = idx < stepIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Step ${idx + 1}: ${item.badge}`}
                  onClick={() => setStepIndex(idx)}
                  className="h-1.5 rounded-full transition-all cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? '#c6f19d'
                      : visited
                        ? 'rgba(198, 241, 157, 0.45)'
                        : 'rgba(255, 255, 255, 0.14)',
                  }}
                />
              );
            })}
          </div>

          {/* Content */}
          <div className="mt-5">
            <h2 id="ps-tour-title" className="text-xl sm:text-2xl font-medium tracking-tight text-white">
              {step.title}
            </h2>
            <p className="text-sm text-[#b8c4b8] mt-1.5 leading-relaxed">
              {step.subtitle}
            </p>

            <div className="flex flex-wrap gap-2 mt-3.5">
              {step.chips.map((chip) => (
                <span
                  key={chip}
                  className="text-[11px] ps-mono px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/12 text-white/90"
                >
                  {chip}
                </span>
              ))}
            </div>

            <ul className="mt-4 space-y-2.5 rounded-xl p-3.5 bg-black/25 border border-white/10">
              {step.highlights.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-xs sm:text-sm text-white/90 leading-snug">
                  <CheckCircle2 className="w-4 h-4 text-[#c6f19d] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Footer Controls */}
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onClose(true)}
                className="text-xs text-[#9aa39a] hover:text-white underline-offset-4 hover:underline cursor-pointer px-1 py-1"
              >
                Skip tour
              </button>
              {!isLast && step.route && step.route !== location.pathname && (
                <button
                  type="button"
                  onClick={() => handleFinish(step.route)}
                  className="text-xs text-[#c6f19d] hover:underline underline-offset-4 cursor-pointer px-1.5 py-1"
                >
                  Open page
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}

              {isLast ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleFinish()}
                    className="ps-pill-btn ps-pill-btn--secondary min-h-[38px] px-4 text-xs"
                  >
                    Stay on workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFinish(step.route)}
                    className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {step.finalCtaLabel || 'Finish tour'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1))}
                  className="ps-pill-btn ps-pill-btn--primary min-h-[38px] px-4 text-xs"
                >
                  Next step
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
