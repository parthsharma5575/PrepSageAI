import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff } from 'lucide-react';

export default function WebcamPreview({ label = 'Your camera' }) {
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setEnabled(false);
  };

  const toggleCamera = async () => {
    setError('');
    if (enabled) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera preview is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setEnabled(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setError('Camera permission was declined.');
    }
  };

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="ps-surface-subtle overflow-hidden">
      <div className="relative aspect-video bg-[#09140a] flex items-center justify-center overflow-hidden">
        {enabled ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
        ) : (
          <div className="text-center px-4">
            <VideoOff className="w-7 h-7 text-[#9aa39a] mx-auto mb-2" />
            <p className="text-xs text-[#9aa39a]">
              Local camera preview stays on your device
            </p>
          </div>
        )}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/60 text-white ps-mono">
          {label}
        </span>
      </div>
      <div className="p-3 flex items-center justify-between gap-2 border-t border-white/10">
        <span className="text-xs text-[#9aa39a]">{error || (enabled ? 'Preview active' : 'Camera off')}</span>
        <button
          type="button"
          onClick={toggleCamera}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15 text-white hover:border-[#c6f19d]/50 transition-colors cursor-pointer"
        >
          {enabled ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5 text-[#c6f19d]" />}
          {enabled ? 'Turn off' : 'Enable preview'}
        </button>
      </div>
    </div>
  );
}
