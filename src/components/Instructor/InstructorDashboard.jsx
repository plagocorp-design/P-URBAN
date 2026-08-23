import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import DashboardLayout from '../Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';

const HomeInstructor = React.lazy(() => import('./sections/HomeInstructor'));
const MisZonas = React.lazy(() => import('./sections/MisZonas'));
const Asistencia = React.lazy(() => import('./sections/Asistencia'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

export default function InstructorDashboard() {
  const { userProfile } = useAuth();
  return (
    <DashboardLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route index element={
            <Box>
              <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
                Panel del Instructor
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Bienvenido, {userProfile?.name || 'Instructor'}
              </Typography>
              <HomeInstructor />
            </Box>
          } />
          <Route path="zonas" element={<MisZonas />} />
          <Route path="asistencia" element={<Asistencia />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
