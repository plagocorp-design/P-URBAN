import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import DashboardLayout from '../Layout/DashboardLayout';

const HomeAdmin = React.lazy(() => import('./operations/HomeAdmin'));
const Paqueteria = React.lazy(() => import('./operations/Paqueteria'));
const Parqueadero = React.lazy(() => import('./operations/Parqueadero'));
const Seguridad = React.lazy(() => import('./operations/Seguridad'));
const Citofonia = React.lazy(() => import('./operations/Citofonia'));
const Custodia = React.lazy(() => import('./operations/Custodia'));
const Mantenimiento = React.lazy(() => import('./operations/Mantenimiento'));
const IoT = React.lazy(() => import('./operations/IoT'));
const Usuarios = React.lazy(() => import('./administration/Usuarios'));
const Reservas = React.lazy(() => import('./administration/Reservas'));
const Contabilidad = React.lazy(() => import('./administration/Contabilidad'));
const Reportes = React.lazy(() => import('./administration/Reportes'));
const Asambleas = React.lazy(() => import('./administration/Asambleas'));
const Comunidad = React.lazy(() => import('./community/Comunidad'));
const Chat = React.lazy(() => import('./community/Chat'));
const Eventos = React.lazy(() => import('./community/Eventos'));
const Encuestas = React.lazy(() => import('./community/Encuestas'));
const Marketplace = React.lazy(() => import('./community/Marketplace'));
const Documentos = React.lazy(() => import('./community/Documentos'));
const Mascotas = React.lazy(() => import('./community/Mascotas'));
const ObjetosPerdidos = React.lazy(() => import('./community/ObjetosPerdidos'));
const Configuracion = React.lazy(() => import('./system/Configuracion'));
const Auditoria = React.lazy(() => import('./system/Auditoria'));
const Visitantes = React.lazy(() => import('./operations/Visitantes'));

const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

export default function AdminDashboard() {
  return (
    <DashboardLayout>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route index element={<HomeAdmin />} />
          <Route path="paqueteria" element={<Paqueteria />} />
          <Route path="parqueadero" element={<Parqueadero />} />
          <Route path="seguridad" element={<Seguridad />} />
          <Route path="citofonia" element={<Citofonia />} />
          <Route path="custodia" element={<Custodia />} />
          <Route path="mantenimiento" element={<Mantenimiento />} />
          <Route path="iot" element={<IoT />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="reservas" element={<Reservas />} />
          <Route path="contabilidad" element={<Contabilidad />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="asambleas" element={<Asambleas />} />
          <Route path="comunidad" element={<Comunidad />} />
          <Route path="chat" element={<Chat />} />
          <Route path="eventos" element={<Eventos />} />
          <Route path="encuestas" element={<Encuestas />} />
          <Route path="marketplace" element={<Marketplace />} />
          <Route path="documentos" element={<Documentos />} />
          <Route path="mascotas" element={<Mascotas />} />
          <Route path="objetos-perdidos" element={<ObjetosPerdidos />} />
          <Route path="configuracion" element={<Configuracion />} />
          <Route path="auditoria" element={<Auditoria />} />
          <Route path="visitantes" element={<Visitantes />} />
        </Routes>
      </Suspense>
    </DashboardLayout>
  );
}
