/**
 * Lightweight GPU-only continuous scroll choreography for the landing page.
 * Scrubs CSS custom properties and inner visual elements cleanly with
 * requestAnimationFrame, keeping outer panel/card edges 100% full-bleed.
 */
export function initLandingScrollStory(rootDoc = document) {
  if (typeof window === 'undefined') return () => {};
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const meter = rootDoc.querySelector('.ps-scroll-progress');
  const navLinks = [...rootDoc.querySelectorAll('header.nav a.nav__link[href^="#"]')];

  if (reduced) {
    if (meter) meter.style.transform = 'scaleX(1)';
    return () => {};
  }

  const scrubEls = [...rootDoc.querySelectorAll('[data-scrub]')];
  const innerWidgets = [...rootDoc.querySelectorAll('.panel .ui-voice__orb, .panel .ui-stat__svg, .panel .ui-term__track')];
  const heroPieces = [...rootDoc.querySelectorAll('.hero--triptych .ly-piece')];
  const trackedSections = ['top', 'workspace', 'modes', 'arena', 'rubrics', 'focus', 'faq']
    .map((id) => rootDoc.getElementById(id))
    .filter(Boolean);

  let rafId = 0;
  let dirty = true;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  const update = () => {
    rafId = 0;
    dirty = false;
    const vh = window.innerHeight || 900;
    const scrollY = window.scrollY || 0;
    const maxScroll = Math.max(1, rootDoc.documentElement.scrollHeight - vh);
    const pageP = clamp01(scrollY / maxScroll);

    if (meter) {
      meter.style.transform = `scaleX(${pageP.toFixed(4)})`;
    }

    // Hero parallax depth once visitor begins scrolling past fold
    const heroP = clamp01(scrollY / Math.max(400, vh * 0.85));
    heroPieces.forEach((piece, idx) => {
      const depth = idx % 2 === 0 ? -18 : -30;
      const ty = (heroP * depth).toFixed(2);
      piece.style.transform = heroP > 0.002 ? `translate3d(0, ${ty}px, 0)` : '';
    });

    // Continuous scrub targets
    for (const el of scrubEls) {
      const rect = el.getBoundingClientRect();
      const total = vh + rect.height;
      const p = clamp01((vh - rect.top) / Math.max(1, total));
      el.style.setProperty('--scrub-p', p.toFixed(4));

      if (el.dataset.scrub === 'window') {
        const enterP = clamp01((vh - rect.top) / Math.max(1, vh * 0.55));
        const eased = 1 - Math.pow(1 - enterP, 3);
        const ty = ((1 - eased) * 18).toFixed(2);
        const panes = el.querySelectorAll('.app__pane > .ui-panel');
        panes.forEach((pane, idx) => {
          const offset = idx === 0 ? Number(ty) : -Number(ty) * 0.65;
          pane.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        });
      } else if (el.dataset.scrub === 'sweep') {
        const sweepP = clamp01((vh * 0.88 - rect.top) / Math.max(1, vh * 0.45));
        el.style.setProperty('--sweep', `${Math.round(sweepP * 100)}%`);
      }
    }

    // Subtle internal parallax inside full-bleed panels (never exposing panel edges)
    innerWidgets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const y = (Math.max(-1, Math.min(1, centerOffset)) * 6).toFixed(2);
      el.style.transform = `translate3d(0, ${y}px, 0)`;
    });

    // Sync active nav link marker based on nearest section in viewport
    const midY = vh * 0.35;
    let activeId = '';
    for (const sec of trackedSections) {
      const r = sec.getBoundingClientRect();
      if (r.top <= midY && r.bottom >= 80) {
        activeId = sec.id;
      }
    }
    if (activeId) {
      for (const link of navLinks) {
        const target = (link.getAttribute('href') || '').slice(1);
        const on = target === activeId;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    }
  };

  const schedule = () => {
    if (!dirty) dirty = true;
    if (!rafId) rafId = requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });

  return () => {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    if (rafId) cancelAnimationFrame(rafId);
  };
}
