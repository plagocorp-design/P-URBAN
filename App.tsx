import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext'; 
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { UsersPage } from './pages/admin/Users';
import { ZonesPage } from './pages/admin/Zones';
import { ReservationsPage } from './pages/admin/Reservations';
import { SecurityPage } from './pages/Security'; 
import { CommunityPage } from './pages/Community';
import { AccountingPage } from './pages/Accounting';
import { IntercomPage } from './pages/Intercom';
import { GuardOpsPage } from './pages/porteria/GuardOps';
import { AccessControlPage } from './pages/AccessControl'; 
import { ReportsPage } from './pages/admin/Reports'; 
import { SettingsPage } from './pages/Settings'; 
import { NewsPage } from './pages/News'; 
import { PackagesPage } from './pages/porteria/Packages'; 
import { MarketplacePage } from './pages/community/Marketplace'; 
import { IoTControlPage } from './pages/admin/IoTControl'; 
import { ParkingPage } from './pages/Parking'; 
import { DocumentsPage } from './pages/Documents'; 
import { ProfilePage } from './pages/Profile'; 
import { LostFoundPage } from './pages/services/LostFound';
import { PetsPage } from './pages/services/Pets'; 
import { ComplexesPage } from './pages/superadmin/Complexes'; // New
import { CustodyPage } from './pages/porteria/Custody'; // New

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="h-screen w-full flex items-center justify-center text-slate-500">Cargando...</div>;
  if (!user) return <Navigate to="/login" replace />;

  return <Layout>{children}</Layout>;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      
      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      
      <Route path="/users" element={<PrivateRoute><UsersPage /></PrivateRoute>} />
      <Route path="/zones" element={<PrivateRoute><ZonesPage /></PrivateRoute>} />
      <Route path="/reservations" element={<PrivateRoute><ReservationsPage /></PrivateRoute>} />
      
      {/* Modules */}
      <Route path="/security" element={<PrivateRoute><SecurityPage /></PrivateRoute>} />
      <Route path="/access" element={<PrivateRoute><AccessControlPage /></PrivateRoute>} />
      <Route path="/parking" element={<PrivateRoute><ParkingPage /></PrivateRoute>} />
      <Route path="/packages" element={<PrivateRoute><PackagesPage /></PrivateRoute>} />
      <Route path="/marketplace" element={<PrivateRoute><MarketplacePage /></PrivateRoute>} />
      <Route path="/community" element={<PrivateRoute><CommunityPage /></PrivateRoute>} />
      <Route path="/documents" element={<PrivateRoute><DocumentsPage /></PrivateRoute>} />
      <Route path="/accounting" element={<PrivateRoute><AccountingPage /></PrivateRoute>} />
      <Route path="/intercom" element={<PrivateRoute><IntercomPage /></PrivateRoute>} />
      <Route path="/porteria" element={<PrivateRoute><GuardOpsPage /></PrivateRoute>} />
      <Route path="/reports" element={<PrivateRoute><ReportsPage /></PrivateRoute>} />
      <Route path="/iot" element={<PrivateRoute><IoTControlPage /></PrivateRoute>} />
      <Route path="/settings" element={<PrivateRoute><SettingsPage /></PrivateRoute>} />
      <Route path="/news" element={<PrivateRoute><NewsPage /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
      
      {/* New Service Modules */}
      <Route path="/lost-found" element={<PrivateRoute><LostFoundPage /></PrivateRoute>} />
      <Route path="/pets" element={<PrivateRoute><PetsPage /></PrivateRoute>} />

      {/* New V3.0 Modules */}
      <Route path="/super-admin" element={<PrivateRoute><ComplexesPage /></PrivateRoute>} />
      <Route path="/custody" element={<PrivateRoute><CustodyPage /></PrivateRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}