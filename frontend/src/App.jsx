import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Spinner } from 'react-bootstrap';
import { setCredentials } from './features/auth/authSlice';
import { authApi } from './features/auth/authApi';
import AuthGuard     from './guards/AuthGuard';
import RoleGuard     from './guards/RoleGuard';
import AppLayout     from './components/layout/AppLayout';
import ErrorBoundary from './components/common/ErrorBoundary';

// Eagerly loaded — critical path, no meaningful bundle-size savings from lazy
import LoginPage          from './pages/LoginPage';
import DashboardPage      from './pages/DashboardPage';
import ProjectsPage       from './pages/ProjectsPage';
import ProjectDetailPage  from './pages/ProjectDetailPage';
import LogHoursPage       from './pages/LogHoursPage';
import MyEntriesPage      from './pages/MyEntriesPage';

// Lazy loaded — heavy pages, NFR-P-03
const ApprovalQueuePage = lazy(() => import('./pages/ApprovalQueuePage'));
const ReportsPage       = lazy(() => import('./pages/ReportsPage'));
const AdminPanel        = lazy(() => import('./pages/AdminPanel'));
const SettingsPage      = lazy(() => import('./pages/SettingsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));

const CenteredSpinner = () => (
  <div className="d-flex align-items-center justify-content-center" style={{ height: '100vh' }}>
    <Spinner animation="border" variant="primary" />
  </div>
);

/** Wraps every page in ErrorBoundary + Suspense */
const Page = ({ children }) => (
  <ErrorBoundary>
    <Suspense fallback={<CenteredSpinner />}>
      {children}
    </Suspense>
  </ErrorBoundary>
);

const App = () => {
  const dispatch = useDispatch();
  // Hold rendering until we know auth state.
  // Prevents AuthGuard from redirecting to /login before silent refresh resolves.
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    const silentRefresh = async () => {
      const stored = localStorage.getItem('refreshToken');
      if (!stored) { setBootstrapping(false); return; }
      try {
        const result = await dispatch(
          authApi.endpoints.refresh.initiate({ refreshToken: stored })
        ).unwrap();
        if (result?.status === 'success') {
          const { accessToken, refreshToken: newRT, user } = result.data;
          dispatch(setCredentials({ user, accessToken }));
          localStorage.setItem('refreshToken', newRT);
        }
      } catch {
        localStorage.removeItem('refreshToken');
      } finally {
        setBootstrapping(false);
      }
    };
    silentRefresh();
  }, [dispatch]);

  if (bootstrapping) return <CenteredSpinner />;

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<AuthGuard />}>
        <Route element={<AppLayout />}>

          {/* All authenticated roles */}
          <Route path="/dashboard"     element={<Page><DashboardPage /></Page>} />
          <Route path="/projects"      element={<Page><ProjectsPage /></Page>} />
          <Route path="/projects/:id"  element={<Page><ProjectDetailPage /></Page>} />
          <Route path="/time-entries"  element={<Page><MyEntriesPage /></Page>} />
          <Route path="/settings"      element={<Page><SettingsPage /></Page>} />
          <Route path="/notifications" element={<Page><NotificationsPage /></Page>} />

          {/* Employee only */}
          <Route element={<RoleGuard roles={['employee']} />}>
            <Route path="/time-entries/new" element={<Page><LogHoursPage /></Page>} />
          </Route>

          {/* Manager + Admin */}
          <Route element={<RoleGuard roles={['manager', 'admin']} />}>
            <Route path="/approvals" element={<Page><ApprovalQueuePage /></Page>} />
            <Route path="/reports"   element={<Page><ReportsPage /></Page>} />
          </Route>

          {/* Admin only */}
          <Route element={<RoleGuard roles={['admin']} />}>
            <Route path="/admin" element={<Page><AdminPanel /></Page>} />
            <Route path="/users" element={<Navigate to="/admin" replace />} />
          </Route>

        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
