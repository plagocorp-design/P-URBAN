import React, { useState, useEffect } from 'react';
import { Reservation } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, serverTimestamp } from 'firebase/firestore';
import { Calendar, CheckCircle, XCircle, Filter, Clock } from 'lucide-react';

export const ReservationsPage: React.FC = () => {
  const { user } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchReservations = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
      // In a real app, you would need composite indexes for complexId + date sorting
      // For now, we fetch by complexId and sort in memory if index is missing
      const q = query(
        collection(db, 'reservations'), 
        where('complexId', '==', user.complexId)
      );
      
      const querySnapshot = await getDocs(q);
      const fetchedReservations: Reservation[] = [];
      querySnapshot.forEach((doc) => {
        fetchedReservations.push({ id: doc.id, ...doc.data() } as Reservation);
      });

      // Sort by date desc (newest first)
      fetchedReservations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setReservations(fetchedReservations);
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, [user]);

  const handleStatusChange = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'reservations', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      // Optimistic update
      setReservations(prev => prev.map(res => 
        res.id === id ? { ...res, status: newStatus } : res
      ));
    } catch (error) {
      console.error(`Error updating reservation ${id}:`, error);
      alert("No se pudo actualizar el estado de la reserva.");
    }
  };

  const filteredReservations = reservations.filter(res => 
    statusFilter === 'all' ? true : res.status === statusFilter
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const translateStatus = (status: string) => {
    switch (status) {
      case 'approved': return 'Aprobada';
      case 'rejected': return 'Rechazada';
      case 'pending': return 'Pendiente';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Reservas</h2>
          <p className="text-slate-500">Gestiona las solicitudes de zonas comunes</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-2">
          <Filter size={18} className="text-gray-500" />
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent border-none outline-none text-sm text-gray-700 font-medium"
          >
            <option value="all">Todas</option>
            <option value="pending">Pendientes</option>
            <option value="approved">Aprobadas</option>
            <option value="rejected">Rechazadas</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
              <tr>
                <th className="px-6 py-4">Zona / Fecha</th>
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Horario</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8">Cargando reservas...</td></tr>
              ) : filteredReservations.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8">No hay reservas para mostrar.</td></tr>
              ) : (
                filteredReservations.map((res) => (
                  <tr key={res.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <Calendar size={20} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{res.zoneId || 'Zona'}</p>
                          <p className="text-xs text-slate-500">{res.date}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">{res.userName}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} className="text-gray-400" />
                        <span>{res.startTime} - {res.endTime}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(res.status)}`}>
                        {translateStatus(res.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {res.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleStatusChange(res.id, 'approved')}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Aprobar"
                          >
                            <CheckCircle size={20} />
                          </button>
                          <button 
                            onClick={() => handleStatusChange(res.id, 'rejected')}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Rechazar"
                          >
                            <XCircle size={20} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
