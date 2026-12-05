import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, UserCheck } from 'lucide-react';
import { api, newIdempotencyKey } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import WebcamPreview from '../components/WebcamPreview';
import ContextGuidanceDrawer from '../components/ContextGuidanceDrawer';
import StepWizard from '../components/StepWizard';
import { PageTransition } from '../components/MotionPrimitives';

const INTERVIEWER_INFO = {
  lisa: {
    name: 'Explorer Lisa',
    initials: 'L',
    desc: 'Warm, curious and precise. Explores the story and metrics behind your answer.',
  },
  bob: {
    name: 'Empathetic Bob',
    initials: 'B',
    desc: 'Patient and encouraging. Listens for evidence, clarity, and reflection.',
  },
};

const INTERVIEW_PRESETS = [
  {
    id: 'backend-tech',
    label: 'Backend Technical',
    meta: 'Lisa · Intermediate · 5m',
    values: {
      interviewer_id: 'lisa',
      role_target: 'Senior Backend Engineer',
      interview_type: 'technical',
      difficulty: 'intermediate',
      interview_minutes: 5,
      question_count: 5,
    },
  },
  {
    id: 'pm-behavioral',
    label: 'PM Behavioral',
    meta: 'Lisa · Behavioral · 5m',
    values: {
      interviewer_id: 'lisa',
      role_target: 'Product Manager',
      interview_type: 'behavioral',
      difficulty: 'intermediate',
      interview_minutes: 5,
      question_count: 5,
    },
  },
  {
    id: 'case-strategy',
    label: 'Case & Strategy',
    meta: 'Bob · Case · 8m',
    values: {
      interviewer_id: 'bob',
      role_target: 'Product Strategy Lead',
      interview_type: 'case',
      difficulty: 'advanced',
      interview_minutes: 8,
      question_count: 4,
    },
  },
];

export default function InterviewPage() {
  const navigate = useNavigate();
  const { user, languages } = useAuth();
  const { pushToast } = useToast();

  const [step, setStep] = useState(0);
  const [presetId, setPresetId] = useState('');
  const [docs, setDocs] = useState([]);
  const [resumable, setResumable] = useState([]);
  const [starting, setStarting] = useState(false);

  const [form, setForm] = useState({
    role_target: user?.target_role || '',
    company: '',
    interview_type: 'mixed',
    interview_minutes: 5,
    difficulty: 'intermediate',
    language: 'en',
    question_count: 5,
    interviewer_id: 'lisa',
    document_id: 0,
    context_notes: '',
    project_info: '',
  });

  useEffect(() => {
    Promise.all([
      api.getDocuments().catch(() => ({ documents: [] })),
      api.listPractice({ mode: 'interview', limit: 6 }).catch(() => ({ sessions: [] })),
    ]).then(([docRes, pracRes]) => {
      const list = docRes?.documents || [];
      setDocs(list);
      if (list.length > 0) {
        setForm((prev) => (prev.document_id ? prev : { ...prev, document_id: list[0].id }));
      }
      setResumable((pracRes?.sessions || []).filter((s) => s.is_resumable));
    });
  }, []);

  const applyPreset = (p) => {
    setPresetId(p.id);
    setForm((prev) => ({ ...prev, ...p.values }));
  };

  const handleStart = async (e) => {
    e?.preventDefault();
    if (form.role_target.trim().length < 2) {
      setStep(0);
      pushToast({ tone: 'error', title: 'Role required', message: 'Name the role you are preparing for.' });
      return;
    }
    setStarting(true);
    try {
      const res = await api.startPractice(
        {
          ...form,
          mode: 'interview',
          interview_minutes: Number(form.interview_minutes),
          question_count: Number(form.question_count),
          document_id: Number(form.document_id) || 0,
        },
        newIdempotencyKey('int')
      );
      pushToast({ title: 'Joining interview call', message: res.provider_notice || 'Camera & mic controls await inside.' });
      navigate(`/interview/room/${res.public_id}`);
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not start interview', message: err.message });
    } finally {
      setStarting(false);
    }
  };

  const wizardSteps = [
    {
      id: 'role',
      short: 'Role & Host',
      title: 'Who is interviewing you today?',
      subtitle: 'Pick a quick preset or choose your interviewer and target role.',
    },
    {
      id: 'format',
      short: 'Format',
      title: 'Round style & pace',
      subtitle: 'Select interview style, difficulty, and call duration.',
    },
    {
      id: 'context',
      short: 'Context (Optional)',
      title: 'Ground questions in your resume or JD',
      subtitle: 'Everything on this step is optional — your latest resume is auto-selected if uploaded.',
    },
  ];

  return (
    <AppShell
      title="Virtual interview studio"
      subtitle="Configure your session in three calm steps, then step into the 1-on-1 Meet room."
    >
      <PageTransition className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <StepWizard
            steps={wizardSteps}
            activeStep={step}
            onStepChange={setStep}
            presets={INTERVIEW_PRESETS}
            selectedPresetId={presetId}
            onSelectPreset={applyPreset}
            onSubmit={handleStart}
            submitLabel="Join 1-on-1 Meet room"
            submitting={starting}
            canContinue={step > 0 || form.role_target.trim().length >= 2}
            optionalSkipLabel={step === 1 ? 'Skip optional details & join call' : ''}
          >
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <span className="ps-label">Select AI interviewer</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Object.entries(INTERVIEWER_INFO).map(([key, info]) => {
                      const selected = form.interviewer_id === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setForm({ ...form, interviewer_id: key })}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#c6f19d]/12 border-[#c6f19d]'
                              : 'bg-[#0f1f10]/60 border-white/12 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold"
                                style={{
                                  backgroundColor: selected ? '#c6f19d' : 'rgba(255,255,255,0.1)',
                                  color: selected ? '#0f1f10' : '#ffffff',
                                }}
                              >
                                {info.initials}
                              </span>
                              <span className="font-medium text-white">{info.name}</span>
                            </div>
                            {selected && <UserCheck className="w-4 h-4 text-[#c6f19d]" />}
                          </div>
                          <p className="text-xs text-[#9aa39a] mt-2 leading-relaxed">{info.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="int-role" className="ps-label">Target role *</label>
                  <input
                    id="int-role"
                    required
                    className="ps-input"
                    placeholder="e.g. Senior Backend Engineer"
                    value={form.role_target}
                    onChange={(e) => setForm({ ...form, role_target: e.target.value })}
                  />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <span className="ps-label">Interview focus</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      ['mixed', 'Mixed'],
                      ['behavioral', 'Behavioral'],
                      ['technical', 'Technical'],
                      ['case', 'Case'],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setForm({ ...form, interview_type: val })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          form.interview_type === val
                            ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                            : 'border-white/14 text-[#9aa39a] hover:text-white bg-[#0f1f10]/50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="ps-label">Difficulty level</span>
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
                        onClick={() => setForm({ ...form, difficulty: val })}
                        className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          form.difficulty === val
                            ? 'bg-[#c6f19d] text-[#0f1f10] border-[#c6f19d]'
                            : 'border-white/14 text-[#9aa39a] hover:text-white bg-[#0f1f10]/50'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <span className="ps-label">Call duration</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[3, 5, 8, 10].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setForm({ ...form, interview_minutes: m })}
                          className={`px-3 py-2 rounded-xl text-xs ps-mono border cursor-pointer ${
                            Number(form.interview_minutes) === m
                              ? 'bg-[#c6f19d]/15 border-[#c6f19d] text-[#c6f19d]'
                              : 'border-white/14 text-[#9aa39a] hover:text-white'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="ps-label">Questions</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[3, 4, 5].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setForm({ ...form, question_count: q })}
                          className={`px-3 py-2 rounded-xl text-xs ps-mono border cursor-pointer ${
                            Number(form.question_count) === q
                              ? 'bg-[#c6f19d]/15 border-[#c6f19d] text-[#c6f19d]'
                              : 'border-white/14 text-[#9aa39a] hover:text-white'
                          }`}
                        >
                          {q} prompts
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="ps-label">Language</label>
                    <select
                      className="ps-input min-h-[38px]"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="int-comp" className="ps-label">Company (optional)</label>
                    <input
                      id="int-comp"
                      className="ps-input"
                      placeholder="e.g. Stripe, Atlassian"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="ps-label">Attach resume / document</label>
                    <select
                      className="ps-input"
                      value={form.document_id}
                      onChange={(e) => setForm({ ...form, document_id: Number(e.target.value) })}
                    >
                      <option value={0}>No document attached</option>
                      {docs.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.size_kb} KB)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="ps-label">Job description or context notes (optional)</label>
                  <textarea
                    rows={2}
                    className="ps-input"
                    placeholder="Key competencies or scope you want evaluated…"
                    value={form.context_notes}
                    onChange={(e) => setForm({ ...form, context_notes: e.target.value })}
                  />
                </div>

                <div>
                  <label className="ps-label">Specific project to probe (optional)</label>
                  <textarea
                    rows={2}
                    className="ps-input"
                    placeholder="Architecture or achievement you want Lisa/Bob to dig into…"
                    value={form.project_info}
                    onChange={(e) => setForm({ ...form, project_info: e.target.value })}
                  />
                </div>

                <ContextGuidanceDrawer
                  mode="interview"
                  contextNotes={form.context_notes}
                  roleTarget={form.role_target}
                  company={form.company}
                  difficulty={form.difficulty}
                  language={form.language}
                />
              </div>
            )}
          </StepWizard>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <WebcamPreview label="Pre-call camera check" />

          {resumable.length > 0 && (
            <div className="ps-surface p-5 space-y-3">
              <h2 className="text-base font-medium text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#c6f19d]" />
                Resume open interview
              </h2>
              <div className="space-y-2.5">
                {resumable.map((s) => (
                  <button
                    key={s.public_id}
                    type="button"
                    onClick={() => navigate(`/interview/room/${s.public_id}`)}
                    className="w-full text-left ps-surface-subtle p-3.5 hover:border-[#c6f19d]/40 transition-colors cursor-pointer"
                  >
                    <p className="text-sm font-medium text-white truncate">{s.title}</p>
                    <p className="text-xs text-[#9aa39a] mt-0.5 ps-mono">
                      {s.status_label} · {s.current_index}/{s.question_count} answered
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </PageTransition>
    </AppShell>
  );
}
