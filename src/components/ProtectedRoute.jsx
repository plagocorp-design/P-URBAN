import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CircularProgress, Box } from '@mui/material';

function ProtectedRoute({ children, requiredRole = null, requiresComplex = false }) {
  const { currentUser, userProfile, effectiveRole, isProfileComplete } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  if (!userProfile) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  // Role check: superadmin puede acceder a cualquier ruta protegida
  if (requiredRole && effectiveRole !== requiredRole) {
    if (userProfile.role === 'superadmin') {
      // Permitir acceso aunque el effectiveRole no coincida
    } else {
      switch (effectiveRole) {
        case 'admin':
          return <Navigate to="/admin" />;
        case 'superadmin':
          return <Navigate to="/superadmin" />;
        case 'instructor':
          return <Navigate to="/instructor" />;
        case 'portero':
          return <Navigate to="/portero" />;
        case 'resident':
          return <Navigate to="/resident" />;
        default:
          return <Navigate to="/login" />;
      }
    }
  }

  // Gating por conjunto activo: requerido para paneles no-superadmin
  // Considerar fallback desde localStorage para evitar resets en navegación
  const localActive = (typeof window !== 'undefined' ? localStorage.getItem('activeComplexId') : null);
  const hasComplex = !!(userProfile?.complexId || localActive);
  if (requiresComplex && !hasComplex) {
    // Si es residente sin complexId, dirigir a completar perfil
    if (effectiveRole === 'resident') {
      return <Navigate to="/first-login" />;
    }
    return <Navigate to="/superadmin" />;
  }

  // Protección de perfil incompleto para residente (evitar fallas en secciones)
  if (requiredRole === 'resident' && !isProfileComplete) {
    return <Navigate to="/first-login" />;
  }

  return children;
}

export default ProtectedRoute;
