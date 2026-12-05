import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { EASE_ENTER } from './MotionPrimitives';

/**
 * Reusable calm step-by-step wizard + optional quick-start presets
 * so dense multi-field setup flows stay focused one decision at a time.
 */
export default function StepWizard({
  steps,
  activeStep,
  onStepChange,
  presets = [],
  onSelectPreset,
  selectedPresetId = '',
  presetHeading = 'Quick-start presets',
  onSubmit,
  submitLabel = 'Launch session',
  submitting = false,
  canContinue = true,
  optionalSkipLabel = '',
  children,
}) {
  const reduced = useReducedMotion();
  const isLast = activeStep >= steps.length - 1;
  const current = steps[activeStep] || { title: '', subtitle: '' };

  const handleNext = (e) => {
    e?.preventDefault();
    if (!canContinue) return;
    if (!isLast) {
      onStepChange(activeStep + 1);
    } else if (onSubmit) {
      onSubmit(e);
    }
  };

  return (
    <div className="ps-surface p-5 sm:p-7 space-y-6">
      {presets.length > 0 && activeStep === 0 && (
        <div className="space-y-2.5 pb-5 border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs ps-mono text-[#c6f19d] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              {presetHeading}
            </span>
            <span className="text-xs text-[#9aa39a]">1-click fill or instant start</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {presets.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset?.(preset)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#c6f19d]/14 border-[#c6f19d]'
                      : 'bg-[#0f1f10]/65 border-white/10 hover:border-white/25'
                  }`}
                >
                  <p className="text-sm font-medium text-white">{preset.label}</p>
                  {preset.meta && (
                    <p className="text-[11px] text-[#9aa39a] mt-0.5 ps-mono">{preset.meta}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Calm Stepper Progress */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs ps-mono text-[#c6f19d]">
            Step {activeStep + 1} of {steps.length}
          </span>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Setup steps">
            {steps.map((s, idx) => {
              const completed = idx < activeStep;
              const isCurrent = idx === activeStep;
              const canJump = idx <= activeStep;
              return (
                <button
                  key={s.id || idx}
                  type="button"
                  disabled={!canJump}
                  onClick={() => canJump && onStepChange(idx)}
                  aria-label={`Step ${idx + 1}: ${s.title}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] ps-mono transition-colors ${
                    isCurrent
                      ? 'bg-[#c6f19d] text-[#0f1f10] font-medium'
                      : completed
                        ? 'bg-[#162a17] text-[#c6f19d] border border-[#c6f19d]/35 cursor-pointer'
                        : 'bg-white/5 text-[#9aa39a] opacity-60 cursor-default'
                  }`}
                >
                  {completed && <Check className="w-3 h-3" />}
                  <span>{idx + 1}. {s.short || s.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[#c6f19d]"
            initial={false}
            animate={{ width: `${Math.round(((activeStep + 1) / steps.length) * 100)}%` }}
            transition={{ duration: reduced ? 0 : 0.28, ease: EASE_ENTER }}
          />
        </div>

        <div>
          <h2 className="text-lg sm:text-xl font-normal text-white">{current.title}</h2>
          {current.subtitle && (
            <p className="text-xs sm:text-sm text-[#9aa39a] mt-0.5">{current.subtitle}</p>
          )}
        </div>
      </div>

      {/* Step Content */}
      <form onSubmit={handleNext} className="space-y-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeStep}
            initial={reduced ? { opacity: 1 } : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: -14 }}
            transition={{ duration: 0.22, ease: EASE_ENTER }}
          >
            {children}
          </motion.div>
        </AnimatePresence>

        {/* Actions */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <button
                type="button"
                onClick={() => onStepChange(activeStep - 1)}
                className="ps-pill-btn ps-pill-btn--secondary min-h-[40px] px-4 text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            )}
            {optionalSkipLabel && !isLast && (
              <button
                type="button"
                disabled={submitting || !canContinue}
                onClick={() => onSubmit?.()}
                className="text-xs text-[#9aa39a] hover:text-[#c6f19d] px-2 py-1.5 transition-colors cursor-pointer disabled:opacity-45"
              >
                {optionalSkipLabel}
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !canContinue}
            className="ps-pill-btn ps-pill-btn--primary min-h-[42px] px-6 text-sm ml-auto"
          >
            {submitting
              ? 'Preparing session...'
              : isLast
                ? submitLabel
                : <>Continue <ArrowRight className="w-4 h-4" /></>}
          </button>
        </div>
      </form>
    </div>
  );
}
