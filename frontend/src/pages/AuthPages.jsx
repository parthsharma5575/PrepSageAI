import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import '../workspace.css';
import { ArrowRight, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/AppShell';
import { EASE_ENTER } from '../components/MotionPrimitives';
import StepWizard from '../components/StepWizard';

function AuthLayout({ title, subtitle, children, footer, wide = false }) {
  const reduced = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
    <div className="ps-app-root flex flex-col justify-between px-4 py-8">
      <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between">
        <BrandLogo to="/" />
        <Link to="/" className="text-sm text-[#9aa39a] hover:text-white no-underline">
          Back to overview
        </Link>
      </div>

      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_ENTER }}
        className={`${wide ? 'max-w-2xl' : 'max-w-md'} w-full mx-auto my-10 ps-surface p-7 sm:p-9`}
      >
        <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-white">{title}</h1>
        {subtitle && <p className="text-sm text-[#9aa39a] mt-2 leading-relaxed">{subtitle}</p>}
        <div className="mt-7">{children}</div>
        {footer && <div className="mt-6 pt-5 border-t border-white/10 text-sm text-[#9aa39a]">{footer}</div>}
      </motion.div>

      <div className="max-w-[1200px] w-full mx-auto text-center text-xs text-[#9aa39a]">
        PrepSage AI · Virtual interview, debate, group discussion, and coaching workspace
      </div>
    </div>
    </MotionConfig>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      pushToast({ title: 'Signed in', message: 'Welcome back to PrepSage AI.' });
      navigate('/home');
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Enter your email and password to resume your practice sessions."
      footer={
        <span>
          New to PrepSage AI?{' '}
          <Link to="/register" className="text-[#c6f19d] hover:underline">
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="ps-label">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            className="ps-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="ps-label">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            className="ps-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 10 characters"
          />
        </div>
        {error && (
          <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="ps-pill-btn ps-pill-btn--primary w-full mt-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Sign in <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { register, login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFields({});
    setBusy(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
      });
      await login(email, password);
      pushToast({ title: 'Account created', message: 'Let us configure your preparation brief.' });
      navigate('/onboarding');
    } catch (err) {
      setError(err.message || 'Could not create account.');
      if (err.fields) setFields(err.fields);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Set up a learner workspace for interviews, debates, group discussions, and coaching."
      footer={
        <span>
          Already registered?{' '}
          <Link to="/login" className="text-[#c6f19d] hover:underline">
            Sign in instead
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="ps-label">Full name</label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            required
            className="ps-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Aarav Mehta"
          />
          {fields.full_name && <p className="text-xs text-red-300 mt-1">{fields.full_name}</p>}
        </div>
        <div>
          <label htmlFor="reg-email" className="ps-label">Email address</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            className="ps-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
          />
          {fields.email && <p className="text-xs text-red-300 mt-1">{fields.email}</p>}
        </div>
        <div>
          <label htmlFor="reg-pass" className="ps-label">Password (10+ characters)</label>
          <input
            id="reg-pass"
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            className="ps-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Use letters, numbers, or symbols"
          />
          {fields.password && <p className="text-xs text-red-300 mt-1">{fields.password}</p>}
        </div>
        <div>
          <label htmlFor="reg-confirm" className="ps-label">Confirm password</label>
          <input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            required
            className="ps-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
          />
          {fields.confirm_password && <p className="text-xs text-red-300 mt-1">{fields.confirm_password}</p>}
        </div>
        {error && (
          <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="ps-pill-btn ps-pill-btn--primary w-full mt-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Create account <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState({ status: 'loading', message: 'Verifying your email address…' });

  useEffect(() => {
    if (!token) {
      setState({ status: 'error', message: 'Verification token is missing from the URL.' });
      return;
    }
    api.verifyEmail(token)
      .then((res) => setState({ status: 'done', message: res?.message || 'Email verified.' }))
      .catch((err) => setState({ status: 'error', message: err.message || 'Verification failed.' }));
  }, [token]);

  return (
    <AuthLayout title="Email verification" subtitle="Confirming your account status.">
      <div className="space-y-5">
        <div className="flex items-start gap-3 p-4 rounded-xl border border-white/12 bg-black/20">
          {state.status === 'loading' && <Loader2 className="w-5 h-5 animate-spin text-[#c6f19d] shrink-0" />}
          {state.status === 'done' && <CheckCircle2 className="w-5 h-5 text-[#c6f19d] shrink-0" />}
          {state.status === 'error' && <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />}
          <p className="text-sm text-white/90">{state.message}</p>
        </div>
        <Link to="/login" className="ps-pill-btn ps-pill-btn--primary w-full no-underline">
          Continue to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}

export function OnboardingPage() {
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [presetId, setPresetId] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('intermediate');
  const [targetDate, setTargetDate] = useState('');
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [weeklyMinutes, setWeeklyMinutes] = useState(60);
  const [focusNote, setFocusNote] = useState('');
  const [preferredModes, setPreferredModes] = useState(['interview', 'debate']);
  const [busy, setBusy] = useState(false);

  const toggleMode = (mode) => {
    setPreferredModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const presets = [
    {
      id: 'eng',
      label: 'Software Engineer',
      meta: 'Interview + Coach · 4x/wk',
      values: { role: 'Software Engineer', level: 'intermediate', wt: 4, wm: 90, modes: ['interview', 'coaching'] },
    },
    {
      id: 'pm',
      label: 'Product Manager',
      meta: 'Interview + GD · 3x/wk',
      values: { role: 'Product Manager', level: 'intermediate', wt: 3, wm: 60, modes: ['interview', 'group_discussion'] },
    },
    {
      id: 'debater',
      label: 'Varsity Debater',
      meta: 'BP Debate + GD · 5x/wk',
      values: { role: 'Parliamentary Debater', level: 'advanced', wt: 5, wm: 120, modes: ['debate', 'group_discussion'] },
    },
  ];

  const applyPreset = (p) => {
    setPresetId(p.id);
    setTargetRole(p.values.role);
    setExperienceLevel(p.values.level);
    setWeeklyTarget(p.values.wt);
    setWeeklyMinutes(p.values.wm);
    setPreferredModes(p.values.modes);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      await api.saveOnboarding({
        target_role: targetRole,
        experience_level: experienceLevel,
        target_date: targetDate,
        weekly_target: Number(weeklyTarget),
        weekly_minutes: Number(weeklyMinutes),
        focus_note: focusNote,
        preferred_modes: preferredModes,
      });
      pushToast({ title: 'Preparation brief saved', message: 'Your workspace is calibrated.' });
      navigate('/home');
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not save brief', message: err.message });
    } finally {
      setBusy(false);
    }
  };

  const steps = [
    { id: 'role', short: 'Focus', title: 'What are you preparing for?', subtitle: 'Pick a quick preset or enter your target role.' },
    { id: 'cadence', short: 'Cadence', title: 'Experience & weekly pace', subtitle: 'Set how challenging and frequent sessions should be.' },
    { id: 'notes', short: 'Optional', title: 'Timeline & coach notes', subtitle: 'Optional details to sharpen your prompt recommendations.' },
  ];

  return (
    <AuthLayout
      wide
      title="Preparation brief"
      subtitle="Three fast steps — skip optional details anytime."
      footer={
        <div className="flex items-center justify-between">
          <span>Prefer to configure later?</span>
          <Link to="/home" className="text-[#c6f19d] hover:underline no-underline">
            Skip to workspace
          </Link>
        </div>
      }
    >
      <StepWizard
        steps={steps}
        activeStep={step}
        onStepChange={setStep}
        presets={presets}
        selectedPresetId={presetId}
        onSelectPreset={applyPreset}
        onSubmit={handleSubmit}
        submitLabel="Save & enter workspace"
        submitting={busy}
        optionalSkipLabel="Save now & skip extras"
      >
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label htmlFor="ob-role" className="ps-label">Target role or exam</label>
              <input
                id="ob-role"
                className="ps-input"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Backend Engineer or Oxford Union"
              />
            </div>
            <div>
              <span className="ps-label">Practice rooms you plan to use</span>
              <div className="flex flex-wrap gap-2">
                {[
                  ['interview', 'Interview'],
                  ['debate', 'Debate'],
                  ['group_discussion', 'Group discussion'],
                  ['coaching', 'AI Coach'],
                ].map(([id, label]) => {
                  const active = preferredModes.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleMode(id)}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                          : 'border-white/16 text-[#9aa39a] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <span className="ps-label">Current comfort level</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  ['beginner', 'Beginner'],
                  ['intermediate', 'Intermediate'],
                  ['advanced', 'Advanced'],
                  ['expert', 'Expert'],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setExperienceLevel(val)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      experienceLevel === val
                        ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                        : 'border-white/16 text-[#9aa39a] hover:text-white bg-[#0f1f10]/50'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="ps-label">Weekly pace</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { wt: 2, wm: 45, label: 'Light · 2x/wk' },
                  { wt: 4, wm: 90, label: 'Steady · 4x/wk' },
                  { wt: 6, wm: 150, label: 'Intensive · 6x/wk' },
                ].map((opt) => {
                  const selected = Number(weeklyTarget) === opt.wt && Number(weeklyMinutes) === opt.wm;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setWeeklyTarget(opt.wt);
                        setWeeklyMinutes(opt.wm);
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#c6f19d]/15 text-[#c6f19d] border-[#c6f19d]'
                          : 'border-white/16 text-[#9aa39a] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label htmlFor="ob-date" className="ps-label">Target interview / competition date (optional)</label>
              <input
                id="ob-date"
                type="date"
                className="ps-input"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ob-note" className="ps-label">Specific improvement note (optional)</label>
              <textarea
                id="ob-note"
                rows={2}
                className="ps-input"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="e.g. Concise 2-minute STAR answers or sharper rebuttals"
              />
            </div>
          </div>
        )}
      </StepWizard>
    </AuthLayout>
  );
}
