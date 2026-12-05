import React from 'react';
import { Mic, Square, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { AudioVisualizer } from './MotionPrimitives';

export default function VoiceControls({
  isRecording,
  isTranscribing,
  isSpeaking,
  levels,
  speechError,
  autoSpeak,
  onToggleAutoSpeak,
  onToggleRecord,
  onStopSpeak,
  disabled = false,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border border-white/12 bg-[#0f1f10]/80">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleRecord}
          disabled={disabled || isTranscribing}
          className={`ps-pill-btn min-h-[40px] px-4 text-sm ${
            isRecording
              ? 'ps-pill-btn--danger'
              : 'ps-pill-btn--secondary'
          }`}
        >
          {isTranscribing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Transcribing…
            </>
          ) : isRecording ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop recording
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 text-[#c6f19d]" />
              Speak answer
            </>
          )}
        </button>

        <AudioVisualizer
          levels={levels}
          active={isRecording || isSpeaking}
          color={isRecording ? '#fca5a5' : '#c6f19d'}
        />
      </div>

      <div className="flex items-center gap-2">
        {isSpeaking && onStopSpeak && (
          <button
            type="button"
            onClick={onStopSpeak}
            className="text-xs px-3 py-1.5 rounded-full border border-[#c6f19d]/40 text-[#c6f19d] hover:bg-[#c6f19d]/10 cursor-pointer"
          >
            Stop audio
          </button>
        )}
        {onToggleAutoSpeak && (
          <button
            type="button"
            onClick={onToggleAutoSpeak}
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
              autoSpeak
                ? 'border-[#c6f19d]/40 bg-[#c6f19d]/10 text-[#c6f19d]'
                : 'border-white/15 text-[#9aa39a] hover:text-white'
            }`}
            title="Toggle automatic voice playback"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {autoSpeak ? 'Voice on' : 'Voice muted'}
          </button>
        )}
      </div>

      {speechError && (
        <p className="w-full text-xs text-amber-300 mt-1">{speechError}</p>
      )}
    </div>
  );
}
