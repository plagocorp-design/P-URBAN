import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import DashboardLayout from '../Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';

const HomeSuperadmin = React.lazy(() => import('./sections/HomeSuperadmin'));
const Conjuntos = React.lazy(() => import('./sections/Conjuntos'));
const UsuariosGlobal = React.lazy(() => import('./sections/UsuariosGlobal'));
const Metricas = React.lazy(() => import('./sections/Metricas'));
const ConfigSuperadmin = React.lazy(() => import('./sections/ConfigSuperadmin'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

export default function SuperadminDashboard() {
  const { userProfile, setViewRole } = useAuth();
  return (
    <DashboardLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route index element={
            <Box>
              <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
                Panel Super Administrador
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Bienvenido, {userProfile?.name || 'Superadmin'}
              </Typography>
              <HomeSuperadmin />
            </Box>
          } />
          <Route path="conjuntos" element={<Conjuntos />} />
          <Route path="usuarios" element={<UsuariosGlobal />} />
          <Route path="metricas" element={<Metricas />} />
          <Route path="configuracion" element={<ConfigSuperadmin />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
