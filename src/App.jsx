import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { ComplexProvider } from './contexts/ComplexContext';
import ProtectedRoute from './components/ProtectedRoute';
import PageLoader from './components/Common/PageLoader';
const Login = React.lazy(() => import('./components/Auth/Login'));
const FirstLogin = React.lazy(() => import('./components/Auth/FirstLogin'));
const AdminDashboard = React.lazy(() => import('./components/Admin/AdminDashboard'));
const SuperadminDashboard = React.lazy(() => import('./components/Superadmin/SuperadminDashboard'));
const InstructorDashboard = React.lazy(() => import('./components/Instructor/InstructorDashboard'));
import { useAuth } from './contexts/AuthContext';
const ResidentDashboard = React.lazy(() => import('./components/Resident/ResidentDashboard'));
const Unsubscribe = React.lazy(() => import('./components/Unsubscribe'));
const PorteroDashboard = React.lazy(() => import('./components/Porteria/PorteroDashboard'));
const ValidateAttendance = React.lazy(() => import('./components/Common/ValidateAttendance'));

function AppRouter() {
  const { currentUser, userProfile } = useAuth();

  if (!currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
        <Route path="/:slug/login" element={<Suspense fallback={<PageLoader />}><Login /></Suspense>} />
        <Route path="/unsubscribe" element={<Suspense fallback={<PageLoader />}><Unsubscribe /></Suspense>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  if (!userProfile) {
    return <PageLoader />;
  }

  const getDefaultRoute = () => {
    switch (userProfile.role) {
      case 'superadmin': return '/superadmin';
      case 'admin': return '/admin';
      case 'instructor': return '/instructor';
      case 'portero': return '/portero';
      case 'resident': return '/resident';
      default: return '/login';
    }
  };

  return (
    <Routes>
      <Route path="/login" element={<Navigate to={getDefaultRoute()} />} />
      <Route path="/superadmin/*" element={
        <ProtectedRoute requiredRole="superadmin">
          <Suspense fallback={<PageLoader />}><SuperadminDashboard /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/admin/*" element={
        <ProtectedRoute requiredRole="admin" requiresComplex={true}>
          <Suspense fallback={<PageLoader />}><AdminDashboard /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/instructor/*" element={
        <ProtectedRoute requiredRole="instructor" requiresComplex={true}>
          <Suspense fallback={<PageLoader />}><InstructorDashboard /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/portero/*" element={
        <ProtectedRoute requiredRole="portero" requiresComplex={true}>
          <Suspense fallback={<PageLoader />}><PorteroDashboard /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/resident/*" element={
        <ProtectedRoute requiredRole="resident" requiresComplex={true}>
          <Suspense fallback={<PageLoader />}><ResidentDashboard /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/first-login" element={
        <ProtectedRoute>
          <Suspense fallback={<PageLoader />}><FirstLogin /></Suspense>
        </ProtectedRoute>
      } />
      <Route path="/unsubscribe" element={<Suspense fallback={<PageLoader />}><Unsubscribe /></Suspense>} />
      <Route path="/validate" element={<Suspense fallback={<PageLoader />}><ValidateAttendance /></Suspense>} />
      <Route path="/" element={<Navigate to={getDefaultRoute()} />} />
      <Route path="*" element={<Navigate to={getDefaultRoute()} />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <ComplexProvider>
            <AppRouter />
          </ComplexProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
