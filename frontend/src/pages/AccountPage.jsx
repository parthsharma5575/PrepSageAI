import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, Save, Loader2, LogOut, Trophy, ChevronDown, ChevronUp, User, Compass } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppShell from '../components/AppShell';
import { AnimatedBar, PageTransition } from '../components/MotionPrimitives';

export default function AccountPage() {
  const { user, refreshMe, openWalkthrough } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profile'); // profile | security
  const [showOptional, setShowOptional] = useState(false);

  const [profile, setProfile] = useState({
    full_name: '',
    headline: '',
    institution: '',
    field_of_study: '',
    target_role: '',
    timezone: 'UTC',
    phone: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_new_password: '',
  });
  const [savingPass, setSavingPass] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [progress, setProgress] = useState(null);

  useEffect(() => {
    if (user) {
      setProfile({
        full_name: user.full_name || '',
        headline: user.headline || '',
        institution: user.institution || '',
        field_of_study: user.field_of_study || '',
        target_role: user.target_role || '',
        timezone: user.timezone || 'UTC',
        phone: user.phone || '',
      });
    }
    api.getProgress().then(setProgress).catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateAccount(profile);
      await refreshMe();
      pushToast({ title: 'Profile updated', message: res?.message || 'Saved.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not save profile', message: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await api.changePassword(passwords);
      setPasswords({ current_password: '', new_password: '', confirm_new_password: '' });
      pushToast({ title: 'Password changed', message: res?.message || 'Other sessions signed out.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Password change failed', message: err.message });
    } finally {
      setSavingPass(false);
    }
  };

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      const res = await api.revokeOtherSessions();
      pushToast({ title: 'Sessions revoked', message: res?.message || 'All other sessions signed out.' });
    } catch (err) {
      pushToast({ tone: 'error', title: 'Could not revoke sessions', message: err.message });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <AppShell
      title="Account & security"
      subtitle="Manage your learner profile, preparation brief, password, and active login sessions."
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              navigate('/home');
              setTimeout(() => openWalkthrough(), 60);
            }}
            className="ps-pill-btn ps-pill-btn--secondary"
          >
            <Compass className="w-4 h-4 text-[#c6f19d]" />
            Replay app tour
          </button>
          <Link to="/onboarding" className="ps-pill-btn ps-pill-btn--secondary no-underline">
            Edit preparation brief
          </Link>
        </div>
      }
    >
      <PageTransition className="space-y-6 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-full p-1 bg-[#162a17] border border-white/10">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'security', label: 'Password & Sessions', icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                    active ? 'bg-[#c6f19d] text-[#0f1f10]' : 'text-[#9aa39a] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
          {progress && (
            <div className="flex items-center gap-3 px-4 py-2 rounded-full ps-surface-subtle text-xs">
              <Trophy className="w-3.5 h-3.5 text-[#c6f19d]" />
              <span className="capitalize text-white font-medium">{progress.level}</span>
              <span className="ps-mono text-[#c6f19d]">{progress.total_points} pts</span>
            </div>
          )}
        </div>

        {tab === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="ps-surface p-6 space-y-5">
            <div>
              <h2 className="text-lg font-medium text-white">Essentials</h2>
              <p className="text-xs text-[#9aa39a] mt-0.5">Your display name and preparation goal.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="ps-label">Full name</label>
                <input
                  required
                  minLength={2}
                  className="ps-input"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                />
              </div>
              <div>
                <label className="ps-label">Target role</label>
                <input
                  className="ps-input"
                  value={profile.target_role}
                  onChange={(e) => setProfile({ ...profile, target_role: e.target.value })}
                  placeholder="e.g. Backend Engineer"
                />
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#c6f19d] hover:underline cursor-pointer"
              >
                {showOptional ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                {showOptional ? 'Hide optional bio details' : 'Customize headline, institution, timezone & phone (optional)'}
              </button>
            </div>

            {showOptional && (
              <div className="space-y-4 pt-2 border-t border-white/10">
                <div>
                  <label className="ps-label">Headline</label>
                  <input
                    className="ps-input"
                    placeholder="e.g. Final-year CS student & Varsity Debater"
                    value={profile.headline}
                    onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="ps-label">Institution</label>
                    <input
                      className="ps-input"
                      value={profile.institution}
                      onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="ps-label">Field of study</label>
                    <input
                      className="ps-input"
                      value={profile.field_of_study}
                      onChange={(e) => setProfile({ ...profile, field_of_study: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="ps-label">Timezone</label>
                    <input
                      className="ps-input"
                      value={profile.timezone}
                      onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="ps-label">Phone (optional)</label>
                    <input
                      className="ps-input"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}

            <button type="submit" disabled={savingProfile} className="ps-pill-btn ps-pill-btn--primary">
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4" /> Save profile</>}
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleChangePassword} className="ps-surface p-6 space-y-4">
              <h2 className="text-base font-medium text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#c6f19d]" />
                Change password
              </h2>
              <div>
                <label className="ps-label">Current password</label>
                <input
                  type="password"
                  required
                  className="ps-input"
                  value={passwords.current_password}
                  onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
                />
              </div>
              <div>
                <label className="ps-label">New password (10+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={10}
                  className="ps-input"
                  value={passwords.new_password}
                  onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                />
              </div>
              <div>
                <label className="ps-label">Confirm new password</label>
                <input
                  type="password"
                  required
                  minLength={10}
                  className="ps-input"
                  value={passwords.confirm_new_password}
                  onChange={(e) => setPasswords({ ...passwords, confirm_new_password: e.target.value })}
                />
              </div>
              <button type="submit" disabled={savingPass} className="ps-pill-btn ps-pill-btn--secondary w-full">
                {savingPass ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update password'}
              </button>
            </form>

            <div className="space-y-5">
              {progress && (
                <div className="ps-surface p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-medium text-white flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-[#c6f19d]" />
                      Level progress
                    </h2>
                    <span className="text-xs ps-mono text-[#c6f19d] capitalize">{progress.level}</span>
                  </div>
                  <AnimatedBar percent={progress.level_progress?.percentage || 0} />
                  <p className="text-xs text-[#9aa39a] ps-mono">
                    {progress.total_points} pts total
                    {progress.level_progress?.next_level
                      ? ` · ${progress.level_progress.points_to_next} pts to ${progress.level_progress.next_level}`
                      : ' · Top tier reached'}
                  </p>
                </div>
              )}

              <div className="ps-surface p-6 space-y-3">
                <h2 className="text-base font-medium text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#c6f19d]" />
                  Session security
                </h2>
                <p className="text-xs text-[#9aa39a] leading-relaxed">
                  Signed in as <span className="text-white">{user?.email}</span> ({user?.is_verified ? 'verified' : 'unverified'}). Revoke all other browsers if you signed in on a shared device.
                </p>
                <button
                  type="button"
                  onClick={handleRevoke}
                  disabled={revoking}
                  className="ps-pill-btn ps-pill-btn--danger w-full"
                >
                  {revoking ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogOut className="w-4 h-4" /> Sign out other sessions</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </PageTransition>
    </AppShell>
  );
}
