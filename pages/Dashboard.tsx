import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { 
  Users, Home, Calendar, Package, AlertCircle, 
  TrendingUp, Activity, CheckCircle, Car
} from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center bg-${color}-50 text-${color}-600`}>
        <Icon size={24} />
      </div>
      {trend && (
        <div className="flex items-center gap-1 text-emerald-600 text-sm font-medium">
          <TrendingUp size={16} />
          <span>{trend}</span>
        </div>
      )}
    </div>
    <h3 className="text-gray-500 text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    users: 0,
    reservations: 0,
    packages: 0,
    zones: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user?.complexId) return;

      try {
        const usersColl = collection(db, 'users');
        const qUsers = query(usersColl, where('complexId', '==', user.complexId));
        const usersSnap = await getCountFromServer(qUsers);

        const resColl = collection(db, 'reservations');
        const qRes = query(resColl, where('complexId', '==', user.complexId), where('status', '==', 'approved'));
        const resSnap = await getCountFromServer(qRes);

        const pkgColl = collection(db, 'packages');
        const qPkg = query(pkgColl, where('complexId', '==', user.complexId), where('status', '==', 'pending'));
        const pkgSnap = await getCountFromServer(qPkg);

        const zoneColl = collection(db, 'zones');
        const qZone = query(zoneColl, where('complexId', '==', user.complexId));
        const zoneSnap = await getCountFromServer(qZone);

        setStats({
          users: usersSnap.data().count,
          reservations: resSnap.data().count,
          packages: pkgSnap.data().count,
          zones: zoneSnap.data().count
        });
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      }
    };

    fetchStats();
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Panel de Administración</h2>
        <p className="text-slate-500">Resumen general del conjunto residencial</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Usuarios" value={stats.users} icon={Users} color="blue" />
        <StatCard title="Reservas Activas" value={stats.reservations} icon={Calendar} color="emerald" />
        <StatCard title="Paquetes Pendientes" value={stats.packages} icon={Package} color="orange" />
        <StatCard title="Zonas Comunes" value={stats.zones} icon={Home} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-lg text-slate-900 mb-4">Actividad Reciente</h3>
          <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
            <Activity size={32} className="mb-2 opacity-50" />
            No hay actividad reciente para mostrar
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-lg text-slate-900 mb-4">Notificaciones de Portería</h3>
          <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
            <AlertCircle size={32} className="mb-2 opacity-50" />
            Sin alertas pendientes
          </div>
        </div>
      </div>
    </div>
  );
};

const ResidentDashboard = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-2xl font-bold text-slate-900">Mi Hogar</h2>
      <p className="text-slate-500">Bienvenido de nuevo</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg shadow-blue-200">
        <h3 className="text-blue-100 font-medium mb-1">Mis Paquetes</h3>
        <div className="flex items-end justify-between">
          <span className="text-4xl font-bold">0</span>
          <div className="p-2 bg-white/20 rounded-lg">
            <Package size={24} />
          </div>
        </div>
        <p className="text-sm text-blue-100 mt-4">Todo al día</p>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-gray-500 font-medium mb-1">Próxima Reserva</h3>
        <div className="flex items-center gap-4 mt-2">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Calendar size={24} />
          </div>
          <div>
            <p className="font-bold text-gray-900 text-sm">Sin reservas</p>
            <p className="text-xs text-gray-500">Programa una visita</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-gray-500 font-medium mb-1">Estado de Cuenta</h3>
        <div className="flex items-center gap-4 mt-2">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="font-bold text-gray-900">Al día</p>
            <p className="text-sm text-gray-500">Gracias por tu pago</p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const PorteroDashboard = () => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold text-slate-900">Control de Acceso y Portería</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
       <button className="h-40 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-colors group">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
             <Package className="text-blue-600" size={32} />
          </div>
          <span className="font-bold text-lg text-gray-700 group-hover:text-blue-700">Registrar Paquete</span>
       </button>
       <button className="h-40 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:border-emerald-500 hover:bg-emerald-50 transition-colors group">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
             <Car className="text-emerald-600" size={32} />
          </div>
          <span className="font-bold text-lg text-gray-700 group-hover:text-emerald-700">Registro Visitante</span>
       </button>
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  if (!user) return null;

  switch (user.role) {
    case 'superadmin':
    case 'admin':
      return <AdminDashboard />;
    case 'resident':
      return <ResidentDashboard />;
    case 'portero':
      return <PorteroDashboard />;
    case 'instructor':
      return <AdminDashboard />; 
    default:
      return <div>Role not recognized</div>;
  }
};
