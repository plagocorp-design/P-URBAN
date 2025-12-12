import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, query, where, getCountFromServer, getDocs, orderBy, limit, Timestamp } from 'firebase/firestore';
import { 
  Users, Home, Calendar, Package, AlertCircle, 
  TrendingUp, Activity, CheckCircle, Car, Clock, DollarSign
} from 'lucide-react';
import { Reservation, Package as PackageType, Invoice, SecurityAlert } from '../types';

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
  const [recentActivity, setRecentActivity] = useState<SecurityAlert[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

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

        // Fetch recent alerts for activity feed
        const alertsColl = collection(db, 'security_alerts');
        const qAlerts = query(alertsColl, where('complexId', '==', user.complexId), orderBy('createdAt', 'desc'), limit(5));
        const alertsSnap = await getDocs(qAlerts);
        setRecentActivity(alertsSnap.docs.map(d => ({ id: d.id, ...d.data() } as SecurityAlert)));
        
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      } finally {
        setLoadingActivity(false);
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
          <h3 className="font-bold text-lg text-slate-900 mb-4">Actividad Reciente (Seguridad)</h3>
          <div className="space-y-4">
             {loadingActivity ? (
                <p className="text-sm text-gray-400">Cargando actividad...</p>
             ) : recentActivity.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400 text-sm">
                   <Activity size={32} className="mb-2 opacity-50" />
                   No hay alertas recientes
                </div>
             ) : (
                recentActivity.map(alert => (
                   <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                      <div className={`mt-1 p-1.5 rounded-full ${alert.type === 'panic' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                         <AlertCircle size={16} />
                      </div>
                      <div>
                         <p className="text-sm font-bold text-gray-800">{alert.type === 'panic' ? 'Botón de Pánico' : 'Alerta Médica'}</p>
                         <p className="text-xs text-gray-600">{alert.userName} - {alert.unit}</p>
                         <p className="text-[10px] text-gray-400 mt-1">
                            {alert.createdAt?.seconds ? new Date(alert.createdAt.seconds * 1000).toLocaleString() : 'Reciente'}
                         </p>
                      </div>
                   </div>
                ))
             )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-lg text-slate-900 mb-4">Estado del Sistema</h3>
          <div className="grid grid-cols-2 gap-4">
             <div className="p-4 bg-green-50 border border-green-100 rounded-lg">
                <p className="text-xs text-green-600 font-bold uppercase mb-1">Servidor</p>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                   <span className="font-bold text-gray-800">En Línea</span>
                </div>
             </div>
             <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                <p className="text-xs text-blue-600 font-bold uppercase mb-1">Base de Datos</p>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                   <span className="font-bold text-gray-800">Conectado</span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResidentDashboard = () => {
   const { user } = useAuth();
   const [pendingPackages, setPendingPackages] = useState(0);
   const [nextReservation, setNextReservation] = useState<Reservation | null>(null);
   const [totalDebt, setTotalDebt] = useState(0);

   useEffect(() => {
      const fetchData = async () => {
         if (!user?.complexId) return;
         
         // 1. Packages
         const unitString = `${user.tower || ''} ${user.apartment || ''}`.trim();
         const qPkg = query(
            collection(db, 'packages'), 
            where('complexId', '==', user.complexId),
            where('unit', '==', unitString),
            where('status', '==', 'pending')
         );
         const pkgSnap = await getCountFromServer(qPkg);
         setPendingPackages(pkgSnap.data().count);

         // 2. Reservations
         const today = new Date().toISOString().split('T')[0];
         const qRes = query(
            collection(db, 'reservations'),
            where('complexId', '==', user.complexId),
            where('userId', '==', user.uid),
            where('date', '>=', today),
            orderBy('date', 'asc'),
            limit(1)
         );
         const resSnap = await getDocs(qRes);
         if (!resSnap.empty) {
            setNextReservation({ id: resSnap.docs[0].id, ...resSnap.docs[0].data() } as Reservation);
         }

         // 3. Debt
         const qInv = query(
            collection(db, 'invoices'),
            where('complexId', '==', user.complexId),
            where('userId', '==', user.uid),
            where('status', 'in', ['pending', 'overdue'])
         );
         const invSnap = await getDocs(qInv);
         const debt = invSnap.docs.reduce((acc, doc) => acc + (doc.data().amount || 0), 0);
         setTotalDebt(debt);
      };
      
      fetchData();
   }, [user]);

   return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Mi Hogar</h2>
        <p className="text-slate-500">Bienvenido de nuevo, {user?.displayName}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg shadow-blue-200 relative overflow-hidden">
          <h3 className="text-blue-100 font-medium mb-1 relative z-10">Mis Paquetes</h3>
          <div className="flex items-end justify-between relative z-10">
            <span className="text-4xl font-bold">{pendingPackages}</span>
            <div className="p-2 bg-white/20 rounded-lg">
              <Package size={24} />
            </div>
          </div>
          <p className="text-sm text-blue-100 mt-4 relative z-10">
             {pendingPackages > 0 ? 'Tienes paquetes por recoger' : 'Todo al día'}
          </p>
          <Package size={120} className="absolute -bottom-6 -right-6 text-white/10" />
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 relative overflow-hidden">
          <h3 className="text-gray-500 font-medium mb-1">Próxima Reserva</h3>
          <div className="flex items-center gap-4 mt-2">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <Calendar size={24} />
            </div>
            <div>
               {nextReservation ? (
                  <>
                     <p className="font-bold text-gray-900 text-sm">{nextReservation.date}</p>
                     <p className="text-xs text-gray-500">{nextReservation.startTime} - {nextReservation.endTime}</p>
                  </>
               ) : (
                  <>
                     <p className="font-bold text-gray-900 text-sm">Sin reservas</p>
                     <p className="text-xs text-gray-500">Programa una visita</p>
                  </>
               )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-gray-500 font-medium mb-1">Estado de Cuenta</h3>
          <div className="flex items-center gap-4 mt-2">
            <div className={`p-3 rounded-lg ${totalDebt > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
               {totalDebt > 0 ? <DollarSign size={24} /> : <CheckCircle size={24} />}
            </div>
            <div>
              <p className={`font-bold text-lg ${totalDebt > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                 {totalDebt > 0 ? `$ ${totalDebt.toLocaleString()}` : 'Al día'}
              </p>
              <p className="text-xs text-gray-500">{totalDebt > 0 ? 'Saldo pendiente' : 'Gracias por tu pago'}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-white rounded-xl p-6 border border-gray-200">
         <h3 className="font-bold text-slate-800 mb-4">Accesos Rápidos</h3>
         <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="#/reservations" className="flex flex-col items-center gap-2 p-4 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-600 transition-colors">
               <Calendar size={24} />
               <span className="text-xs font-bold">Reservar Zona</span>
            </a>
            <a href="#/access" className="flex flex-col items-center gap-2 p-4 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-600 transition-colors">
               <Car size={24} />
               <span className="text-xs font-bold">Mis Vehículos</span>
            </a>
            <a href="#/marketplace" className="flex flex-col items-center gap-2 p-4 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-600 transition-colors">
               <Clock size={24} />
               <span className="text-xs font-bold">Marketplace</span>
            </a>
            <a href="#/community" className="flex flex-col items-center gap-2 p-4 rounded-lg bg-gray-50 hover:bg-blue-50 hover:text-blue-600 transition-colors">
               <AlertCircle size={24} />
               <span className="text-xs font-bold">PQRS</span>
            </a>
         </div>
      </div>
    </div>
   );
};

const PorteroDashboard = () => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold text-slate-900">Control de Acceso y Portería</h2>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
       <a href="#/packages" className="h-40 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-colors group">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
             <Package className="text-blue-600" size={32} />
          </div>
          <span className="font-bold text-lg text-gray-700 group-hover:text-blue-700">Registrar Paquete</span>
       </a>
       <a href="#/porteria" className="h-40 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:border-emerald-500 hover:bg-emerald-50 transition-colors group">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
             <Car className="text-emerald-600" size={32} />
          </div>
          <span className="font-bold text-lg text-gray-700 group-hover:text-emerald-700">Control Acceso</span>
       </a>
       <a href="#/intercom" className="h-40 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center hover:border-purple-500 hover:bg-purple-50 transition-colors group">
          <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
             <Clock className="text-purple-600" size={32} />
          </div>
          <span className="font-bold text-lg text-gray-700 group-hover:text-purple-700">Bitácora / Minuta</span>
       </a>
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