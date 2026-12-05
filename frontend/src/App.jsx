import React, { Suspense, lazy, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import LandingPage from './pages/LandingPage';

function RouteStyleManager() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const isLanding = pathname === '/';
    document.querySelectorAll('link[data-landing-style="1"]').forEach((link) => {
      link.disabled = !isLanding;
    });
  }, [pathname]);
  return null;
}

const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const VerifyEmailPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.VerifyEmailPage })));
const OnboardingPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const InterviewRoomPage = lazy(() => import('./pages/InterviewRoomPage'));
const DebatePage = lazy(() => import('./pages/DebatePage'));
const GroupDiscussionPage = lazy(() => import('./pages/GroupDiscussionPage'));
const CoachPage = lazy(() => import('./pages/CoachPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function RouteFallback() {
  return (
    <div className="ps-spinner-fallback">
      <div className="ps-spinner-ring" />
    </div>
  );
}

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <RouteFallback />;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/home" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <RouteStyleManager />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
              <Route path="/home" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />

              <Route path="/interview" element={<ProtectedRoute><InterviewPage /></ProtectedRoute>} />
              <Route path="/interview/room/:publicId" element={<ProtectedRoute><InterviewRoomPage /></ProtectedRoute>} />
              <Route path="/practice" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
              <Route path="/practice/:publicId" element={<ProtectedRoute><InterviewRoomPage /></ProtectedRoute>} />

              <Route path="/arena" element={<ProtectedRoute><DebatePage /></ProtectedRoute>} />
              <Route path="/debate" element={<ProtectedRoute><DebatePage /></ProtectedRoute>} />
              <Route path="/gd" element={<ProtectedRoute><GroupDiscussionPage /></ProtectedRoute>} />
              <Route path="/coach" element={<ProtectedRoute><CoachPage /></ProtectedRoute>} />

              <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
              <Route path="/history/:publicId" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />

              <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />

              <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
