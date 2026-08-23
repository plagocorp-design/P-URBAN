import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import DashboardLayout from '../Layout/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';

const HomeResident = React.lazy(() => import('./sections/HomeResident'));
const MisPaquetes = React.lazy(() => import('./sections/MisPaquetes'));
const MisReservas = React.lazy(() => import('./sections/MisReservas'));
const MisMascotas = React.lazy(() => import('./sections/MisMascotas'));
const ComunidadRes = React.lazy(() => import('./sections/ComunidadRes'));
const ChatRes = React.lazy(() => import('./sections/ChatRes'));
const EventosRes = React.lazy(() => import('./sections/EventosRes'));
const EncuestasRes = React.lazy(() => import('./sections/EncuestasRes'));
const MarketplaceRes = React.lazy(() => import('./sections/MarketplaceRes'));
const ObjetosPerdidosRes = React.lazy(() => import('./sections/ObjetosPerdidosRes'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

function ResidentHome() {
  const { userProfile } = useAuth();
  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 1 }}>
        Bienvenido, {userProfile?.name || 'Residente'}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Torre {userProfile?.tower || '-'} · Apartamento {userProfile?.apartment || '-'}
      </Typography>
      <HomeResident />
    </Box>
  );
}

export default function ResidentDashboard() {
  return (
    <DashboardLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route index element={<ResidentHome />} />
          <Route path="paquetes" element={<MisPaquetes />} />
          <Route path="reservas" element={<MisReservas />} />
          <Route path="mascotas" element={<MisMascotas />} />
          <Route path="comunidad" element={<ComunidadRes />} />
          <Route path="chat" element={<ChatRes />} />
          <Route path="eventos" element={<EventosRes />} />
          <Route path="encuestas" element={<EncuestasRes />} />
          <Route path="marketplace" element={<MarketplaceRes />} />
          <Route path="objetos-perdidos" element={<ObjetosPerdidosRes />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
