import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { AuthProvider } from './contexts/AuthContext';
import { ComplexProvider } from './contexts/ComplexContext';
import theme from './theme/theme';
import ProtectedRoute from './components/ProtectedRoute';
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

// Component to handle initial routing based on user role
function AppRouter() {
  const { currentUser, userProfile } = useAuth();

  if (!currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<Suspense fallback={<div>Loading...</div>}><Login /></Suspense>} />
        {/* Login personalizado por conjunto via slug */}
        <Route path="/:slug/login" element={<Suspense fallback={<div>Loading...</div>}><Login /></Suspense>} />
        <Route path="/unsubscribe" element={<Suspense fallback={<div>Loading...</div>}><Unsubscribe /></Suspense>} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  if (!userProfile) {
    return <div>Loading...</div>;
  }

  // Redirect to appropriate dashboard based on role
  const getDefaultRoute = () => {
    switch (userProfile.role) {
      case 'superadmin':
        return '/superadmin';
      case 'admin':
        return '/admin';
      case 'instructor':
        return '/instructor';
      case 'portero':
        return '/portero';
      case 'resident':
        return '/resident';
      default:
        return '/login';
    }
  };

  return (
    <Routes>
      <Route path="/login" element={<Navigate to={getDefaultRoute()} />} />
      {/* Superadmin Routes */}
      <Route
        path="/superadmin/*"
        element={
          <ProtectedRoute requiredRole="superadmin">
            <Suspense fallback={<div>Loading...</div>}>
              <SuperadminDashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Admin Routes */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute requiredRole="admin" requiresComplex={true}>
            <Suspense fallback={<div>Loading...</div>}>
              <AdminDashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Instructor Routes */}
      <Route
        path="/instructor/*"
        element={
          <ProtectedRoute requiredRole="instructor" requiresComplex={true}>
            <Suspense fallback={<div>Loading...</div>}>
              <InstructorDashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Portero Routes */}
      <Route
        path="/portero/*"
        element={
          <ProtectedRoute requiredRole="portero" requiresComplex={true}>
            <Suspense fallback={<div>Loading...</div>}>
              <PorteroDashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Resident Routes */}
      <Route
        path="/resident/*"
        element={
          <ProtectedRoute requiredRole="resident" requiresComplex={true}>
            <Suspense fallback={<div>Loading...</div>}>
              <ResidentDashboard />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* First Login Route */}
      <Route
        path="/first-login"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div>Loading...</div>}>
              <FirstLogin />
            </Suspense>
          </ProtectedRoute>
        }
      />
      {/* Unsubscribe Route - accessible to all */}
      <Route path="/unsubscribe" element={<Suspense fallback={<div>Loading...</div>}><Unsubscribe /></Suspense>} />
      {/* Attendance Validation (admin/instructor gating inside component) */}
      <Route path="/validate" element={<Suspense fallback={<div>Loading...</div>}><ValidateAttendance /></Suspense>} />
      {/* Default redirect */}
      <Route path="/" element={<Navigate to={getDefaultRoute()} />} />
      <Route path="*" element={<Navigate to={getDefaultRoute()} />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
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
