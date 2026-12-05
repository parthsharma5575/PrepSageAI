import React, { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const next = {
      id,
      tone: toast.tone || 'info',
      title: toast.title || '',
      message: toast.message || '',
      duration: toast.duration ?? 4500,
    };
    setToasts((prev) => [...prev.slice(-3), next]);
    if (next.duration > 0) {
      setTimeout(() => dismiss(id), next.duration);
    }
    return id;
  }, [dismiss]);

  const celebrateGamification = useCallback((gamification) => {
    if (!gamification) return;
    if (gamification.points_earned > 0) {
      pushToast({
        tone: 'award',
        title: `+${gamification.points_earned} practice points`,
        message: 'Session scored and added to your streak progress.',
      });
    }
    for (const badge of gamification.new_achievements || []) {
      pushToast({
        tone: 'award',
        title: `Milestone unlocked: ${badge.name}`,
        message: badge.description,
        duration: 6000,
      });
    }
  }, [pushToast]);

  return (
    <ToastContext.Provider value={{ pushToast, dismiss, celebrateGamification }}>
      {children}
      {toasts.length > 0 && (
        <div className="ps-toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="ps-toast-card"
              style={{
                borderColor: t.tone === 'error'
                  ? 'rgba(248, 113, 113, 0.45)'
                  : t.tone === 'award'
                    ? 'rgba(198, 241, 157, 0.48)'
                    : 'rgba(255, 255, 255, 0.16)',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={t.tone === 'error' ? '#f87171' : '#c6f19d'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
                {t.tone === 'error' ? (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </>
                ) : (
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3" />
                )}
              </svg>
              <div style={{ flex: 1, minWidth: 0 }}>
                {t.title && <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: '#ffffff' }}>{t.title}</p>}
                {t.message && <p style={{ margin: '3px 0 0', fontSize: 12, color: '#9aa39a', lineHeight: 1.45 }}>{t.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                style={{ background: 'transparent', border: 0, color: '#9aa39a', cursor: 'pointer', padding: 4 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
