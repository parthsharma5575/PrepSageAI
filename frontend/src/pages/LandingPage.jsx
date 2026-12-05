import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { initLandingScrollStory } from '../utils/scrollStory';

export default function LandingPage() {
  const { user } = useAuth();
  const ctaPath = user ? '/home' : '/register';
  const ctaLabel = user ? 'Open workspace' : 'Start free session';

  useEffect(() => {
    let cancelled = false;
    const stopScrollStory = initLandingScrollStory();
    async function bootKit() {
      try {
        if (window.__psKitLoaded) {
          return;
        }
        window.__psKitLoaded = true;
        const sysUrl = '/static/assets/system.js';
        const motionUrl = '/static/assets/motion/motion.js';
        const layoutUrl = '/static/assets/layout/layout.js';
        await Promise.all([
          import(/* @vite-ignore */ sysUrl),
          import(/* @vite-ignore */ motionUrl).catch(() => null),
          import(/* @vite-ignore */ layoutUrl),
        ]);
        if (cancelled) return;
      } catch {
        document.documentElement.dataset.ready = '1';
      }
    }
    bootKit();
    return () => {
      cancelled = true;
      stopScrollStory();
    };
  }, []);

  return (
    <>
      <header className="nav nav--centre">
        <div className="ps-scroll-progress" aria-hidden="true" />
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Skip to content</a>
          <a className="nav__logo" href="#top">
            <img src="/static/logo.png" alt="PrepSage AI" width={338} height={88} />
          </a>

          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#modes">
                Modes
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">Live rooms</p>
                    <Link to="/interview">Virtual interview<span>Lisa or Bob with follow-ups</span></Link>
                    <Link to="/debate">Structured debate<span>Five parliamentary formats and POIs</span></Link>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Collaboration & coaching</p>
                    <Link to="/gd">Group discussion<span>Multi-speaker panels and multiplayer</span></Link>
                    <Link to="/coach">AI coach<span>Goal alignment and phrasing drills</span></Link>
                  </div>
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#workspace">Workspace</a></div>
            <div className="nav__item"><a className="nav__link" href="#arena">Arenas</a></div>
            <div className="nav__item"><a className="nav__link" href="#faq">Questions</a></div>
          </nav>

          <div className="nav__actions">
            {user ? (
              <Link className="nav__link" to="/account">Account</Link>
            ) : (
              <Link className="nav__link" to="/login">Sign in</Link>
            )}
            <Link className="btn btn--primary" to={ctaPath}>{ctaLabel}</Link>
          </div>

          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* 1. HERO: triptych */}
        <section className="hero hero--triptych" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="span-3">
                <h1 id="hero-h">Interview and debate practice</h1>
                <p className="hero__lead">
                  Rehearse virtual interviews, five debate formats, group discussions, and 1-on-1 coaching with spoken and rubric scoring.
                </p>
              </div>

              <div
                className="ly-collage span-6 start-4"
                role="img"
                aria-label="Live views of a virtual interview room, a British Parliamentary debate scorecard, and a group discussion panel"
              >
                <div className="ly-collage__set is-on">
                  <div className="ly-piece pc-card" style={{ left: '4%', top: '6%', width: '58%' }}>
                    <span className="pc-badge">Virtual interview · Lisa</span>
                    <h4 className="pc-title">Tell me about a system bottleneck you resolved.</h4>
                    <div className="pc-wave" aria-hidden="true">
                      <i style={{ height: '24%' }} /><i style={{ height: '58%' }} /><i style={{ height: '90%' }} />
                      <i style={{ height: '48%' }} /><i style={{ height: '76%' }} /><i style={{ height: '35%' }} />
                      <i style={{ height: '84%' }} /><i style={{ height: '62%' }} /><i style={{ height: '30%' }} />
                      <i style={{ height: '72%' }} /><i style={{ height: '44%' }} /><i style={{ height: '22%' }} />
                    </div>
                    <div className="pc-row"><span>Follow-up adaptive probe</span><span className="pc-score">04:18</span></div>
                    <div className="pc-row"><span>Resume context attached</span><span className="pc-score">PDF</span></div>
                  </div>
                  <div className="ly-piece pc-card pc-card--light" style={{ left: '44%', top: '42%', width: '52%', height: '54%' }}>
                    <span className="pc-badge pc-badge--dark">Rubric score</span>
                    <h4 className="pc-title">8.4 / 10</h4>
                    <div className="pc-row"><span>Structure</span><span className="pc-score">9.0</span></div>
                    <div className="pc-row"><span>Evidence</span><span className="pc-score">8.5</span></div>
                    <div className="pc-row"><span>Impact</span><span className="pc-score">8.0</span></div>
                  </div>
                </div>

                <div className="ly-collage__set" aria-hidden="true">
                  <div className="ly-piece pc-card" style={{ left: '6%', top: '8%', width: '60%' }}>
                    <span className="pc-badge">British Parliamentary · Prop</span>
                    <h4 className="pc-title">This House would mandate open weights for public-sector models.</h4>
                    <div className="pc-row"><span>Constructive speech</span><span className="pc-score">Round 2</span></div>
                    <div className="pc-row"><span>POI accepted</span><span className="pc-score">14s</span></div>
                  </div>
                  <div className="ly-piece pc-card pc-card--light" style={{ left: '42%', top: '52%', width: '54%', height: '44%' }}>
                    <span className="pc-badge pc-badge--dark">WUDC speaker scale</span>
                    <h4 className="pc-title">78 · Strong</h4>
                    <div className="pc-row"><span>Engagement with clash</span><span className="pc-score">8.0</span></div>
                    <div className="pc-row"><span>Strategic positioning</span><span className="pc-score">8.2</span></div>
                  </div>
                </div>

                <div className="ly-collage__set" aria-hidden="true">
                  <div className="ly-piece pc-card" style={{ left: '4%', top: '8%', width: '56%' }}>
                    <span className="pc-badge">Group discussion · 4 speakers</span>
                    <h4 className="pc-title">Maya, Arjun, Zoya, and You</h4>
                    <div className="pc-row"><span>Participation balance</span><span className="pc-score">84%</span></div>
                    <div className="pc-row"><span>Multiplayer room code</span><span className="pc-score">OPEN</span></div>
                  </div>
                  <div className="ly-piece pc-card pc-card--light" style={{ left: '46%', top: '48%', width: '50%', height: '48%' }}>
                    <span className="pc-badge pc-badge--dark">AI Coach</span>
                    <h4 className="pc-title">Preparation brief</h4>
                    <div className="pc-row"><span>Weekly target</span><span className="pc-score">3 / 4</span></div>
                    <div className="pc-row"><span>Readiness index</span><span className="pc-score">82</span></div>
                  </div>
                </div>
              </div>

              <div className="span-3 start-10 hero__cta">
                <Link className="btn btn--primary" to={ctaPath}>
                  {ctaLabel}
                  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                    <path className="m-arrow__stem" d="M1 6h8" />
                    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. APP-FRAME: The full workspace */}
        <section className="section" id="workspace" aria-labelledby="workspace-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-5">
                <h2 id="workspace-h">PrepSage AI interview and debate rooms</h2>
              </div>
              <div className="span-6 start-7">
                <p>
                  Pick a room, speak or type your response, receive follow-up probes, and inspect line-by-line rubric feedback once the sitting finishes.
                </p>
                <p><Link className="link" to="/history">Inspect session history</Link></p>
              </div>
            </div>

            <div className="ui app fill" data-scrub="window" role="img" aria-label="PrepSage AI workspace showing active sessions on the left and a live virtual interview turn on the right" data-ui-pause-host>
              <div className="app__pane app__pane--list">
                <div className="ui ui-panel ui-win" data-ui="window" data-open="Active" data-work="Grading" data-done="Scored">
                  <div className="ui-win__bar">
                    <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
                    <span className="ui-win__crumb">Sessions <i>/</i> <b>Rehearsals</b></span>
                    <span className="ui-spacer" />
                    <span className="ui-win__search" aria-hidden="true"><span className="ui-win__ph">Filter</span><span className="ui-kbd">/</span></span>
                  </div>
                  <div className="ui-win__body">
                    <nav className="ui-win__side" aria-hidden="true">
                      <span className="ui-win__nav is-on">All<em>9</em></span>
                      <span className="ui-win__nav">Interview<em>4</em></span>
                      <span className="ui-win__nav">Debate<em>3</em></span>
                      <span className="ui-win__nav">GD<em>2</em></span>
                      <span className="ui-win__label">Context</span>
                      <span className="ui-win__nav"><span className="ui-win__hash">#</span>Resume</span>
                      <span className="ui-win__nav"><span className="ui-win__hash">#</span>Goals</span>
                    </nav>
                    <div className="ui-win__main">
                      <div className="ui-win__cols" aria-hidden="true"><span>Mode</span><span>Focus</span><span>State</span><span>Time</span></div>
                      <ul className="ui-win__rows">
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="1">EL</span><span className="ui-win__who">Explorer Lisa</span><span className="ui-win__sub">Backend Engineer · System design</span><span className="ui-win__st" data-st>Active</span><span className="ui-win__age">2m</span></li>
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="3">BP</span><span className="ui-win__who">British Parl.</span><span className="ui-win__sub">Open weights · Proposition</span><span className="ui-win__st is-done" data-st>Scored</span><span className="ui-win__age">14m</span></li>
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="4">GD</span><span className="ui-win__who">Panel Room</span><span className="ui-win__sub">Remote work productivity</span><span className="ui-win__st is-done" data-st>Scored</span><span className="ui-win__age">1h</span></li>
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="2">EB</span><span className="ui-win__who">Empathetic Bob</span><span className="ui-win__sub">Product Manager · Behavioral</span><span className="ui-win__st is-done" data-st>Scored</span><span className="ui-win__age">1d</span></li>
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="5">OX</span><span className="ui-win__who">Oxford Style</span><span className="ui-win__sub">Carbon border tariffs</span><span className="ui-win__st is-done" data-st>Scored</span><span className="ui-win__age">2d</span></li>
                        <li className="ui-win__row" data-row><span className="ui-avatar" data-tone="3">AI</span><span className="ui-win__who">AI Coach</span><span className="ui-win__sub">STAR framing refinement</span><span className="ui-win__st is-done" data-st>Scored</span><span className="ui-win__age">3d</span></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="app__pane app__pane--open" data-ui-loop>
                <div className="ui ui-panel ui-chat" data-ui="chat">
                  <div className="ui-head">
                    <span className="ui-agent" aria-hidden="true" />
                    <div className="ui-title">Explorer Lisa · Interview room</div>
                    <span className="ui-chat__online">In progress</span>
                    <span className="ui-spacer" />
                  </div>
                  <div className="ui-chat__body">
                    <div className="ui-chat__day">Question 2 of 5</div>
                    <div className="ui-msg ui-msg--bot">
                      <span className="ui-agent ui-msg__av" aria-hidden="true" />
                      <span className="ui-msg__col">
                        <span className="ui-chat__answer">Describe a time you had to disagree with a technical direction. How did you present evidence?</span>
                      </span>
                    </div>
                    <div className="ui-msg ui-msg--me" data-chat-q>
                      <span className="ui-msg__text">I benchmarked p99 latency on our queue worker and shared a two-page trace comparing both designs before the architecture review.</span>
                    </div>
                    <div className="ui-msg ui-msg--bot" data-chat-a>
                      <span className="ui-agent ui-msg__av" aria-hidden="true" />
                      <span className="ui-msg__col">
                        <span className="ui-chat__answer">Clear evidence. Follow-up: what trade-off did the team accept after adopting your queue design?</span>
                        <span className="ui-chat__srcs">
                          <span className="ui-chat__src">Relevance 9.0</span>
                          <span className="ui-chat__src">Evidence 8.8</span>
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="ui-chat__input">
                    <span className="ui-chat__ph">Speak or write your follow-up answer</span>
                    <span className="ui-chat__send" aria-hidden="true">
                      <svg viewBox="0 0 16 16" width="14" height="14">
                        <path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. MODES: 2-screen g2 card groups on surface pair with fluted-glass lit panels */}
        <section className="section ground-surface g2" id="modes" style={{ '--h': 2 }} aria-labelledby="modes-h">
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="modes-h">Four practice rooms. <span className="muted" data-scrub="sweep">One scoring system.</span></h2>
                <p className="measure">Each room uses its own rubric and supports voice input, audio playback, and resume context.</p>
              </div>

              <div className="grid">
                <article className="card card--row span-6 m-nolift">
                  <h3 className="t-card">Rehearse virtual interviews</h3>
                  <p>Practice behavioral, technical, case, or mixed rounds with Lisa or Bob and adaptive follow-up questions.</p>
                  <div className="panel">
                    <div className="stage stage--fill" data-ui-loop>
                      <div className="ui ui-panel ui-voice" data-ui="voice">
                        <div className="ui-voice__top">
                          <span className="ui-chip ui-chip--ink">Live turn</span>
                          <span className="ui-spacer" />
                          <span className="ui-voice__time" data-voice-time>01:42</span>
                        </div>
                        <div className="ui-voice__orb" data-voice-orb />
                        <div className="ui-voice__who"><span className="ui-voice__name">Explorer Lisa</span><span className="ui-voice__with">with candidate</span></div>
                        <div className="ui-voice__cap" data-voice-cap>Walk through the metrics that proved your solution worked.</div>
                        <div className="ui-voice__bar">
                          <span className="ui-voice__btn" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><rect x="6" y="2" width="4" height="8" rx="2" /><path d="M3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14" /></svg></span>
                          <span className="ui-voice__wave" aria-hidden="true"><i style={{ '--h': 4 }} /><i style={{ '--h': 8 }} /><i style={{ '--h': 14 }} /><i style={{ '--h': 9 }} /><i style={{ '--h': 16 }} /><i style={{ '--h': 12 }} /><i style={{ '--h': 18 }} /><i style={{ '--h': 10 }} /><i style={{ '--h': 6 }} /><i style={{ '--h': 14 }} /></span>
                          <span className="ui-voice__btn ui-voice__end" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><path d="M2.2 9.6c3.4-2.6 8.2-2.6 11.6 0l-1.1 1.9-2.5-.9V8.9a7.5 7.5 0 0 0-4.4 0v1.7l-2.5.9z" /></svg></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row span-6 m-nolift">
                  <h3 className="t-card">Debate with points of information</h3>
                  <p>Argue Proposition or Opposition in British Parliamentary, Public Forum, Oxford, Asian Parliamentary, or Worlds Schools.</p>
                  <div className="panel">
                    <div className="stage stage--fill">
                      <div className="ui ui-panel ui-stat" data-ui="stat" data-from="68" data-to="78" data-suffix="">
                        <div className="ui-stat__head">
                          <div className="ui-stat__top">
                            <span className="ui-stat__label">WUDC speaker score</span>
                            <span className="ui-stat__range">Last 14 rounds</span>
                          </div>
                          <div className="ui-stat__line">
                            <span className="ui-stat__num" data-stat-num>78</span>
                            <span className="ui-chip ui-chip--plain ui-stat__delta">Strong tier</span>
                            <span className="ui-stat__sub">5 rubric criteria</span>
                          </div>
                        </div>
                        <div className="ui-stat__chart">
                          <svg className="ui-stat__svg" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
                            <path className="ui-stat__grid" d="M0 30.5H400M0 60.5H400M0 90.5H400" />
                            <path className="ui-stat__cover" fillRule="evenodd" d="" />
                            <g className="ui-stat__bars">
                              <rect rx="3" x="0" y="54" width="21" height="66" /><rect rx="3" x="29" y="48" width="21" height="72" />
                              <rect rx="3" x="58" y="44" width="21" height="76" /><rect rx="3" x="87" y="40" width="21" height="80" />
                              <rect rx="3" x="116" y="42" width="21" height="78" /><rect rx="3" x="145" y="34" width="21" height="86" />
                              <rect rx="3" x="174" y="36" width="21" height="84" /><rect rx="3" x="204" y="28" width="21" height="92" />
                              <rect rx="3" x="233" y="32" width="21" height="88" /><rect rx="3" x="262" y="24" width="21" height="96" />
                              <rect rx="3" x="291" y="28" width="21" height="92" /><rect rx="3" x="320" y="22" width="21" height="98" />
                              <rect rx="3" x="349" y="24" width="21" height="96" /><rect rx="3" x="378" y="16" width="21" height="104" />
                            </g>
                          </svg>
                          <div className="ui-stat__axis" aria-hidden="true"><span>Round 1</span><span>Round 7</span><span>Today</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <div className="group">
              <div className="grid">
                <article className="card card--row span-6 m-nolift">
                  <h3 className="t-card">Lead group discussions</h3>
                  <p>Join an AI panel or open a live multiplayer room with invite codes, balanced sides, and participation scoring.</p>
                  <div className="panel">
                    <div className="stage stage--fill">
                      <div className="ui ui-panel ui-checks" data-ui="checklist">
                        <div className="ui-checks__head">
                          <div className="ui-title">Panel rubric</div>
                          <span className="ui-spacer" />
                          <div className="ui-meta" data-checks-count>4 of 5</div>
                        </div>
                        <div className="ui-checks__bar"><i data-checks-bar style={{ '--k': 0.8 }} /></div>
                        <ul className="ui-checks__list">
                          <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Content depth & examples</span></li>
                          <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Initiative & summarising</span></li>
                          <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Collaboration with speakers</span></li>
                          <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Balanced turn participation</span></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row span-6 m-nolift">
                  <h3 className="t-card">Plan goals with the AI coach</h3>
                  <p>Upload PDF, DOCX, or TXT resumes, track weekly session targets, and refine phrasing with your AI coach.</p>
                  <div className="panel">
                    <div className="stage stage--fill">
                      <div className="ui ui-panel ui-chat" data-ui="chat">
                        <div className="ui-head">
                          <span className="ui-agent" aria-hidden="true" />
                          <div className="ui-title">PrepSage Coach</div>
                        </div>
                        <div className="ui-chat__body">
                          <div className="ui-msg ui-msg--me"><span className="ui-msg__text">How do I tighten my 90-second intro?</span></div>
                          <div className="ui-msg ui-msg--bot"><span className="ui-agent ui-msg__av" aria-hidden="true" /><span className="ui-msg__col"><span className="ui-chat__answer">Lead with one shipped outcome, then connect two skills to the target role.</span></span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
              <p className="mt-6"><Link className="link" to="/home">Open workspace dashboard</Link></p>
            </div>
          </div>
        </section>

        {/* 4. TABS TOUR: Switch modes */}
        <section className="section" id="arena" aria-labelledby="arena-h">
          <div className="wrap">
            <div className="section-head section-head--row">
              <div>
                <h2 id="arena-h">Rehearsal rooms and formats</h2>
              </div>
              <div role="tablist" aria-label="Practice arenas" className="tabs">
                <button className="tab" role="tab" type="button" aria-selected="true" aria-controls="tab-interview">Interview</button>
                <button className="tab" role="tab" type="button" aria-selected="false" aria-controls="tab-debate">Debate</button>
                <button className="tab" role="tab" type="button" aria-selected="false" aria-controls="tab-gd">Group</button>
                <button className="tab" role="tab" type="button" aria-selected="false" aria-controls="tab-multi">Multiplayer</button>
              </div>
            </div>

            <div id="tab-interview" role="tabpanel" className="grid">
              <div className="span-5">
                <p>Choose Explorer Lisa or Empathetic Bob, set 1 to 10 minutes, attach your resume PDF, and answer by microphone or keyboard.</p>
                <ul className="rows mt-6">
                  <li><span>Interview types</span><span className="rows__value">Mixed, Behavioral, Technical, Case</span></li>
                  <li><span>Rubric criteria</span><span className="rows__value">Relevance, Structure, Evidence, Impact</span></li>
                  <li><span>Speech support</span><span className="rows__value">Groq Whisper STT & Orpheus TTS</span></li>
                </ul>
                <p className="mt-6"><Link className="link" to="/interview">Launch interview room</Link></p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-voice" data-ui="voice">
                      <div className="ui-voice__top">
                        <span className="ui-chip ui-chip--ink">Interview audio</span>
                        <span className="ui-spacer" />
                        <span className="ui-voice__time" data-voice-time>03:10</span>
                      </div>
                      <div className="ui-voice__orb" data-voice-orb />
                      <div className="ui-voice__who"><span className="ui-voice__name">Empathetic Bob</span><span className="ui-voice__with">follow-up probe</span></div>
                      <div className="ui-voice__cap" data-voice-cap>What trade-off did your team choose under deadline?</div>
                      <div className="ui-voice__bar">
                        <span className="ui-voice__btn" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><rect x="6" y="2" width="4" height="8" rx="2" /><path d="M3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14" /></svg></span>
                        <span className="ui-voice__wave" aria-hidden="true"><i style={{ '--h': 5 }} /><i style={{ '--h': 10 }} /><i style={{ '--h': 15 }} /><i style={{ '--h': 8 }} /><i style={{ '--h': 14 }} /><i style={{ '--h': 9 }} /></span>
                        <span className="ui-voice__btn ui-voice__end" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><path d="M2.2 9.6c3.4-2.6 8.2-2.6 11.6 0l-1.1 1.9-2.5-.9V8.9a7.5 7.5 0 0 0-4.4 0v1.7l-2.5.9z" /></svg></span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div id="tab-debate" role="tabpanel" hidden className="grid">
              <div className="span-5">
                <p>Take Proposition or Opposition, deliver constructive, rebuttal, or summary speeches, and raise Points of Information.</p>
                <ul className="rows mt-6">
                  <li><span>Supported formats</span><span className="rows__value">BP, Public Forum, Oxford, Asian, WSDC</span></li>
                  <li><span>POI handling</span><span className="rows__value">Accept or reject decisions in round</span></li>
                  <li><span>Scale</span><span className="rows__value">WUDC 50 to 95 speaker band</span></li>
                </ul>
                <p className="mt-6"><Link className="link" to="/debate">Open debate arena</Link></p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-chat" data-ui="chat">
                      <div className="ui-head">
                        <span className="ui-agent" aria-hidden="true" />
                        <div className="ui-title">Opposition bench · POI</div>
                      </div>
                      <div className="ui-chat__body">
                        <div className="ui-msg ui-msg--me"><span className="ui-msg__text">On that premise, how do small clinics afford compliance?</span></div>
                        <div className="ui-msg ui-msg--bot"><span className="ui-agent ui-msg__av" aria-hidden="true" /><span className="ui-msg__col"><span className="ui-chat__answer">Accepted. Tiered exemptions cover independent clinics under 20 beds.</span></span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div id="tab-gd" role="tabpanel" hidden className="grid">
              <div className="span-5">
                <p>Test how you enter a moving room, build on Maya, Arjun, Zoya, and Kabir, and summarise competing viewpoints.</p>
                <ul className="rows mt-6">
                  <li><span>Panelists</span><span className="rows__value">2 to 4 named AI participants</span></li>
                  <li><span>Rubric criteria</span><span className="rows__value">Depth, Clarity, Initiative, Collaboration</span></li>
                  <li><span>Languages</span><span className="rows__value">Multilingual speech and text</span></li>
                </ul>
                <p className="mt-6"><Link className="link" to="/gd">Start group discussion</Link></p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-chat" data-ui="chat">
                      <div className="ui-head">
                        <span className="ui-agent" aria-hidden="true" />
                        <div className="ui-title">Group discussion panel</div>
                      </div>
                      <div className="ui-chat__body">
                        <div className="ui-msg ui-msg--bot"><span className="ui-agent ui-msg__av" aria-hidden="true" /><span className="ui-msg__col"><span className="ui-chat__answer">Arjun: Hybrid teams save commute time but need explicit pairing blocks.</span></span></div>
                        <div className="ui-msg ui-msg--me"><span className="ui-msg__text">I agree with Arjun and would add quarterly in-person sprints.</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div id="tab-multi" role="tabpanel" hidden className="grid">
              <div className="span-5">
                <p>Host up to 24 participants in a shared debate or group discussion with optional AI opponents and synchronized room state.</p>
                <ul className="rows mt-6">
                  <li><span>Visibility</span><span className="rows__value">Public directory or private code</span></li>
                  <li><span>Side balancing</span><span className="rows__value">Proposition vs Opposition auto-balance</span></li>
                  <li><span>Room evaluation</span><span className="rows__value">Host finalises full room report</span></li>
                </ul>
                <p className="mt-6"><Link className="link" to="/debate">Browse live rooms</Link></p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-checks" data-ui="checklist">
                      <div className="ui-checks__head">
                        <div className="ui-title">Shared lobby</div>
                        <span className="ui-spacer" />
                        <div className="ui-meta" data-checks-count>3 active</div>
                      </div>
                      <div className="ui-checks__bar"><i data-checks-bar style={{ '--k': 0.75 }} /></div>
                      <ul className="ui-checks__list">
                        <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Host opened Proposition</span></li>
                        <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">2 speakers joined Opposition</span></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. TERMINAL RUN + COUNTER-ROLLS MOMENT */}
        <section className="section ground-surface" id="rubrics" aria-labelledby="rubrics-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-5">
                <h2 id="rubrics-h">Interview, debate, and coaching flow</h2>
                <p className="mt-4">
                  Spoken audio or typed answers route through language detection, resume context grounding, and structured rubric scoring.
                </p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-term" data-ui="terminal-run">
                      <div className="ui-term__head">
                        <span className="ui-dots" aria-hidden="true"><i /><i /><i /></span>
                        <span className="ui-term__title">prepsage/evaluate</span>
                        <span className="ui-meta">rubric v2</span>
                        <span className="ui-spacer" />
                        <span className="ui-meta">4 checks</span>
                      </div>
                      <div className="ui-term__screen" data-term-screen>
                        <div className="ui-term__track" data-term-track>
                          <div className="ui-term__ln ui-term__cmd"><span className="ui-term__cwd">~/prepsage</span><span className="ui-term__sig">$</span><span className="ui-term__typed" data-term-cmd>score --wudc</span></div>
                          <div className="ui-term__ln ui-term__meter" data-term-out data-term-meter><span className="ui-term__bar" style={{ '--p': 1 }}><i /></span><span className="ui-term__count" data-term-count>4 of 4 criteria</span></div>
                          <div className="ui-term__ln ui-term__log" data-term-out data-term-step><svg className="ui-term__tick" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg><span className="ui-term__path">interview/relevance</span><span className="ui-term__n">9.0 / 10</span><span className="ui-term__t">420ms</span></div>
                          <div className="ui-term__ln ui-term__log" data-term-out data-term-step><svg className="ui-term__tick" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg><span className="ui-term__path">debate/wudc_band</span><span className="ui-term__n">78 · Strong</span><span className="ui-term__t">610ms</span></div>
                          <div className="ui-term__ln ui-term__log" data-term-out data-term-step><svg className="ui-term__tick" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg><span className="ui-term__path">gd/collaboration</span><span className="ui-term__n">8.4 / 10</span><span className="ui-term__t">510ms</span></div>
                          <div className="ui-term__ln ui-term__log" data-term-out data-term-step><svg className="ui-term__tick" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" /></svg><span className="ui-term__path">coach/resume_context</span><span className="ui-term__n">Grounded</span><span className="ui-term__t">190ms</span></div>
                          <div className="ui-term__ln ui-term__gap" data-term-out aria-hidden="true" />
                          <div className="ui-term__ln ui-term__sum" data-term-out><span className="ui-term__key">Readiness</span><span className="ui-term__val">84%</span><span className="ui-term__dim">(Strong)</span></div>
                          <div className="ui-term__ln ui-term__done" data-term-out data-term-done><span className="ui-term__ok"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 8.3 2.4 2.4 4.6-5" /></svg></span><b>Saved</b><span className="ui-term__dim">to history</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid stat-band-row" data-moment="counter-rolls" data-moment-opts='{"duration": 450, "stagger": 40}'>
              <div className="span-3">
                <p className="t-stat">4</p>
                <p className="t-small muted">Practice modes: interview, debate, GD, coaching</p>
              </div>
              <div className="span-3">
                <p className="t-stat">5</p>
                <p className="t-small muted">Debate formats with WUDC tier calibration</p>
              </div>
              <div className="span-3">
                <p className="t-stat">24</p>
                <p className="t-small muted">Max speakers in a multiplayer room</p>
              </div>
              <div className="span-3">
                <p className="t-stat">100</p>
                <p className="t-small muted">Point readiness scale across all sittings</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. LIQUID-TYPE MOMENT + WEEKLY CADENCE */}
        <section className="section" id="focus" aria-labelledby="focus-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-5">
                <div data-moment="liquid-type" data-moment-opts='{"strength": 1, "radius": 0.3}'>
                  <h2 id="focus-h" className="mo-lt__type" style={{ fontSize: 'clamp(36px, 4.2vw, 60px)', lineHeight: 1.05 }}>
                    Practice before the room counts.
                  </h2>
                </div>
                <p className="mt-6">
                  Upload PDF, DOCX, or TXT resumes up to {'2\u00a0MB'} so interview prompts probe your actual work and track weekly session goals.
                </p>
              </div>
              <div className="span-6 start-7">
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-calendar" data-ui="calendar" data-start="12" data-end="16" data-month="Oct">
                      <div className="ui-cal__head">
                        <div className="ui-cal__month">October <span>2026</span></div>
                        <span className="ui-spacer" />
                        <span className="ui-meta" data-cal-range>Oct 12 – 16</span>
                        <span className="ui-cal__nav" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><path d="M10 4 6 8l4 4" /></svg></span>
                        <span className="ui-cal__nav" aria-hidden="true"><svg className="ui-icon" viewBox="0 0 16 16"><path d="m6 4 4 4-4 4" /></svg></span>
                      </div>
                      <div className="ui-cal__dow" aria-hidden="true"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span></div>
                      <div className="ui-cal__days">
                        <span className="ui-cal__d is-out"><b>28</b></span><span className="ui-cal__d is-out"><b>29</b></span><span className="ui-cal__d is-out"><b>30</b></span><span className="ui-cal__d" data-d="1"><b>1</b></span><span className="ui-cal__d" data-d="2"><b>2</b></span><span className="ui-cal__d" data-d="3"><b>3</b></span><span className="ui-cal__d" data-d="4"><b>4</b></span>
                        <span className="ui-cal__d" data-d="5"><b>5</b></span><span className="ui-cal__d" data-d="6"><b>6</b></span><span className="ui-cal__d" data-d="7"><b>7</b></span><span className="ui-cal__d" data-d="8"><b>8</b></span><span className="ui-cal__d is-today" data-d="9"><b>9</b></span><span className="ui-cal__d" data-d="10"><b>10</b></span><span className="ui-cal__d" data-d="11"><b>11</b></span>
                        <span className="ui-cal__d is-start" data-d="12"><b>12</b></span><span className="ui-cal__d is-in" data-d="13"><b>13</b></span><span className="ui-cal__d is-in" data-d="14"><b>14</b></span><span className="ui-cal__d is-in" data-d="15"><b>15</b></span><span className="ui-cal__d is-end" data-d="16"><b>16</b></span><span className="ui-cal__d" data-d="17"><b>17</b></span><span className="ui-cal__d" data-d="18"><b>18</b></span>
                        <span className="ui-cal__d" data-d="19"><b>19</b></span><span className="ui-cal__d" data-d="20"><b>20</b></span><span className="ui-cal__d" data-d="21"><b>21</b></span><span className="ui-cal__d" data-d="22"><b>22</b></span><span className="ui-cal__d" data-d="23"><b>23</b></span><span className="ui-cal__d is-mark" data-d="24"><b>24</b></span><span className="ui-cal__d" data-d="25"><b>25</b></span>
                      </div>
                      <div className="ui-cal__events">
                        <div className="ui-cal__ev" data-ev="12">
                          <span className="ui-cal__date"><b>12</b><i>Oct</i></span>
                          <span className="ui-cal__evtext"><span className="ui-cal__evtitle">Mock interview · Lisa</span><span className="ui-cal__evsub">Resume context attached</span></span>
                        </div>
                        <div className="ui-cal__ev" data-ev="16">
                          <span className="ui-cal__date"><b>16</b><i>Oct</i></span>
                          <span className="ui-cal__evtext"><span className="ui-cal__evtitle">BP Debate · Proposition</span><span className="ui-cal__evsub">WUDC speaker calibration</span></span>
                        </div>
                        <div className="ui-cal__ev" data-ev="24">
                          <span className="ui-cal__date"><b>24</b><i>Oct</i></span>
                          <span className="ui-cal__evtext"><span className="ui-cal__evtitle">Panel interview day</span><span className="ui-cal__evsub">Final readiness target</span></span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ */}
        <section className="section ground-surface" id="faq" aria-labelledby="faq-h">
          <div className="wrap">
            <div className="grid">
              <div className="span-5">
                <h2 id="faq-h">Common questions</h2>
                <div className="panel">
                  <div className="stage stage--fill">
                    <div className="ui ui-panel ui-checks" data-ui="checklist">
                      <div className="ui-checks__head">
                        <div className="ui-title">Account readiness</div>
                        <span className="ui-spacer" />
                        <div className="ui-meta" data-checks-count>3 of 3</div>
                      </div>
                      <div className="ui-checks__bar"><i data-checks-bar style={{ '--k': 1 }} /></div>
                      <ul className="ui-checks__list">
                        <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Voice recording & TTS playback</span></li>
                        <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">PDF & DOCX resume grounding</span></li>
                        <li className="ui-check is-done"><span className="ui-check__box"><svg viewBox="0 0 16 16"><path d="m4.5 8.2 2.3 2.3 4.7-5" /></svg></span><span className="ui-check__label">Saved rubric score & transcript</span></li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              <div className="span-6 start-7 faq">
                <details open>
                  <summary>Can I use voice as well as text?</summary>
                  <p>Yes. Every room supports microphone recording, transcription, audio playback, and browser speech fallback.</p>
                </details>
                <details open>
                  <summary>How does resume upload affect questions?</summary>
                  <p>PDF, DOCX, and TXT files up to 2 MB ground prompts in your real projects.</p>
                </details>
                <details open>
                  <summary>Can teams practice together in one room?</summary>
                  <p>Yes. Host public or code-gated debate and GD rooms for up to 24 speakers.</p>
                </details>
                <details open>
                  <summary>What happens when a session ends?</summary>
                  <p>You get a percentage score, readiness rating, rubric notes, and saved transcript.</p>
                </details>
                <details open>
                  <summary>Which debate scales are supported?</summary>
                  <p>BP, Public Forum, Oxford, Asian Parliamentary, and Worlds Schools scored 50 to 95.</p>
                </details>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing footer--dark" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Ready for your next sitting</h2>
            </div>
            <Link className="btn btn--primary btn--xl btn--wide" to={ctaPath}>
              {ctaLabel}
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </Link>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-5">
                <a className="footer__mark" href="#top">
                  <img src="/static/logo.png" alt="PrepSage AI" width={338} height={88} loading="lazy" />
                </a>
                <p className="footer__lede">Virtual interview, debate, group discussion, and AI coaching platform.</p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Practice</h3>
                <ul>
                  <li><Link to="/interview">Virtual interview</Link></li>
                  <li><Link to="/debate">Debate arena</Link></li>
                  <li><Link to="/gd">Group discussion</Link></li>
                  <li><Link to="/coach">AI coach</Link></li>
                </ul>
              </div>
              <div className="span-3 footer__col">
                <h3>Account</h3>
                <ul>
                  <li><Link to="/login">Sign in</Link></li>
                  <li><Link to="/register">Create account</Link></li>
                  <li><Link to="/home">Workspace</Link></li>
                  <li><Link to="/history">Session history</Link></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>© 2026 PrepSage AI</span>
            </div>
          </div>
        </div>
      </footer>

      <nav className="actionbar" aria-label="Quick actions">
        <Link className="btn btn--primary" to={ctaPath}>{ctaLabel}</Link>
      </nav>
    </>
  );
}
