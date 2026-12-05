import React, { useState } from 'react';
import { Sparkles, RefreshCw, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../api/client';

export default function ContextGuidanceDrawer({
  mode = 'interview',
  contextNotes = '',
  roleTarget = '',
  topic = '',
  focusArea = '',
  company = '',
  difficulty = 'intermediate',
  language = 'en',
}) {
  const [loading, setLoading] = useState(false);
  const [guidance, setGuidance] = useState('');
  const [variation, setVariation] = useState(0);
  const [error, setError] = useState('');

  const canFetch = contextNotes.trim().length >= 8;

  const fetchGuidance = async (nextVar) => {
    if (!canFetch) {
      setError('Add at least 8 characters of context notes first.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.getContextGuidance({
        context_notes: contextNotes.trim(),
        mode,
        role_target: roleTarget,
        topic,
        focus_area: focusArea,
        company,
        difficulty,
        language,
        variation: nextVar,
        previous_guidance: guidance.slice(0, 700),
      });
      setGuidance(res?.guidance || '');
      setVariation(nextVar + 1);
    } catch (err) {
      setError(err.message || 'Could not load context guidance.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ps-surface-subtle p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#c6f19d]" />
          <span className="text-sm font-medium text-white">Pre-session context guidance</span>
        </div>
        <button
          type="button"
          onClick={() => fetchGuidance(variation)}
          disabled={loading || !canFetch}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-[#c6f19d]/35 text-[#c6f19d] hover:bg-[#c6f19d]/10 disabled:opacity-40 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          {guidance ? 'Refresh angle' : 'Generate guidance'}
        </button>
      </div>

      {!guidance && !error && (
        <p className="text-xs text-[#9aa39a]">
          Enter your context notes above (at least 8 characters) to preview what the evaluator will look for before starting.
        </p>
      )}
      {error && <p className="text-xs text-amber-300">{error}</p>}

      <AnimatePresence mode="wait">
        {guidance && (
          <motion.div
            key={variation}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="text-sm text-white/90 leading-relaxed whitespace-pre-line border-t border-white/10 pt-3"
          >
            {guidance}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
