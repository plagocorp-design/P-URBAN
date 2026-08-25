import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import DashboardLayout from '../Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';

const HomePortero = React.lazy(() => import('./sections/HomePortero'));
const PaqueteriaPortero = React.lazy(() => import('./sections/PaqueteriaPortero'));
const AccesoPortero = React.lazy(() => import('./sections/AccesoPortero'));
const CitofoniaPortero = React.lazy(() => import('./sections/CitofoniaPortero'));
const ScanVisitor = React.lazy(() => import('./sections/ScanVisitor'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

export default function PorteroDashboard() {
  const { userProfile } = useAuth();
  return (
    <DashboardLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route index element={
            <Box>
              <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
                Panel del Portero
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Bienvenido, {userProfile?.name || 'Portero'}
              </Typography>
              <HomePortero />
            </Box>
          } />
          <Route path="paqueteria" element={<PaqueteriaPortero />} />
          <Route path="acceso" element={<AccesoPortero />} />
          <Route path="citofonia" element={<CitofoniaPortero />} />
          <Route path="visitantes" element={<ScanVisitor />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
