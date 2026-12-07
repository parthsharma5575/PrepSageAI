import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import '../workspace.css';
import {
  Compass,
  Flame,
  LayoutDashboard,
  Mic,
  MessageSquare,
  Scale,
  Sparkles,
  History,
  User as UserIcon,
  Shield,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { EASE_ENTER } from './MotionPrimitives';
import WalkthroughModal from './WalkthroughModal';

const NAV_ITEMS = [
  { to: '/home', label: 'Workspace', icon: LayoutDashboard, tourId: 'nav-workspace' },
  { to: '/interview', label: 'Interview', icon: Mic, tourId: 'nav-interview' },
  { to: '/debate', label: 'Debate', icon: Scale, tourId: 'nav-debate' },
  { to: '/gd', label: 'Discussion', icon: MessageSquare, tourId: 'nav-gd' },
  { to: '/coach', label: 'AI Coach', icon: Sparkles, tourId: 'nav-coach' },
  { to: '/history', label: 'History', icon: History, tourId: 'nav-history' },
];

export function BrandLogo({ to = '/', height = 34 }) {
  return (
    <Link to={to} className="inline-flex items-center text-white no-underline group shrink-0">
      <img
        src="/static/logo.png"
        alt="PrepSage AI"
        width={338}
        height={88}
        style={{ height: `${height}px`, width: 'auto' }}
        className="block object-contain transition-transform duration-150 group-hover:scale-[1.02]"
      />
    </Link>
  );
}

export default function AppShell({ children, title, subtitle, actions }) {
  const { user, logout, walkthroughOpen, openWalkthrough, closeWalkthrough } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleOpenTour = () => {
    setMobileOpen(false);
    if (location.pathname !== '/home' && location.pathname !== '/dashboard') {
      navigate('/home');
    }
    setTimeout(() => openWalkthrough(), 40);
  };

  const items = user?.role === 'admin'
    ? [...NAV_ITEMS, { to: '/admin', label: 'Operations', icon: Shield }]
    : NAV_ITEMS;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="ps-app-root flex flex-col">
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          backgroundColor: 'rgba(15, 31, 16, 0.94)',
          backdropFilter: 'blur(12px)',
          borderColor: 'rgba(255, 255, 255, 0.1)',
        }}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 xl:gap-6 min-w-0">
            <BrandLogo to={user ? '/home' : '/'} height={32} />
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Workspace navigation">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    data-tour={item.tourId}
                    className="relative px-2.5 xl:px-3.5 py-2 rounded-full text-[13px] xl:text-sm font-medium no-underline whitespace-nowrap shrink-0 transition-colors"
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={reduced ? undefined : 'nav-active-pill'}
                            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: '#162a17', border: '1px solid rgba(198, 241, 157, 0.28)' }}
                          />
                        )}
                        <span
                          className={`relative z-10 inline-flex items-center gap-1.5 ${
                            isActive ? 'text-[#c6f19d]' : 'text-[#9aa39a] hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:flex items-center gap-2 xl:gap-2.5 shrink-0">
            {user && (
              <>
                <div
                  className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs ps-mono whitespace-nowrap"
                  style={{
                    backgroundColor: '#162a17',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                  }}
                >
                  <span className="inline-flex items-center gap-1 text-[#c6f19d]" title="Practice streak">
                    <Flame className="w-3.5 h-3.5" />
                    {user.practice_streak || 0}d
                  </span>
                  <span className="text-white/20">|</span>
                  <span className="text-white">{user.total_points || 0} pts</span>
                  <span className="text-white/20">|</span>
                  <span className="capitalize text-[#9aa39a]">{user.level || 'beginner'}</span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenTour}
                  title="Open app walkthrough"
                  aria-label="Open app walkthrough"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/12 text-xs font-medium text-[#c6f19d] hover:border-[#c6f19d]/40 hover:bg-[#c6f19d]/10 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Tour</span>
                </button>
                <NavLink
                  to="/account"
                  data-tour="nav-account"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 py-2 rounded-full text-xs xl:text-sm font-medium no-underline border whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#162a17] border-[#c6f19d]/40 text-[#c6f19d]'
                        : 'border-white/12 text-white/90 hover:border-white/25'
                    }`
                  }
                >
                  <UserIcon className="w-4 h-4 shrink-0" />
                  <span className="max-w-[104px] truncate">{user.full_name || user.email}</span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2.5 rounded-full border border-white/12 text-[#9aa39a] hover:text-white hover:border-white/25 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2.5 rounded-full border border-white/16 text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: EASE_ENTER }}
              className="lg:hidden border-t px-4 py-4 space-y-2"
              style={{ backgroundColor: '#0f1f10', borderColor: 'rgba(255,255,255,0.1)' }}
            >
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium no-underline ${
                        isActive
                          ? 'bg-[#162a17] text-[#c6f19d] border border-[#c6f19d]/30'
                          : 'text-white/85 hover:bg-white/5'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
              <button
                type="button"
                onClick={handleOpenTour}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[#c6f19d] hover:bg-[#c6f19d]/10 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                App walkthrough
              </button>
              <NavLink
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/85 no-underline hover:bg-white/5"
              >
                <UserIcon className="w-4 h-4" />
                Account & sessions
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {(title || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              {title && (
                <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-white">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm sm:text-base text-[#9aa39a] mt-1.5 max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
        )}
        {children}
      </main>
      <WalkthroughModal open={walkthroughOpen} onClose={closeWalkthrough} />
    </div>
    </MotionConfig>
  );
}
