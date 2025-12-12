import React, { useState, useEffect } from 'react';
import { Reservation, Zone } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { Calendar, CheckCircle, XCircle, Filter, Clock, Plus, X, Save } from 'lucide-react';

export const ReservationsPage: React.FC = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    zoneId: '',
    date: '',
    startTime: '',
    endTime: ''
  });

  const fetchZones = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'zones'), where('complexId', '==', user.complexId), where('status', '==', 'active'));
      const snap = await getDocs(q);
      const fetchedZones = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Zone));
      setZones(fetchedZones);
      
      // Set default zone if available
      if (fetchedZones.length > 0) {
        setFormData(prev => ({ ...prev, zoneId: fetchedZones[0].id }));
      }
    } catch (e) {
      console.error("Error fetching zones", e);
    }
  };

  const fetchReservations = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
      let q;
      // Filter by role: Residents only see their own, Admins/Guards see all
      if (user.role === 'resident') {
        q = query(
          collection(db, 'reservations'), 
          where('complexId', '==', user.complexId),
          where('userId', '==', user.uid)
        );
      } else {
        q = query(
          collection(db, 'reservations'), 
          where('complexId', '==', user.complexId)
        );
      }
      
      const querySnapshot = await getDocs(q);
      const fetchedReservations: Reservation[] = [];
      querySnapshot.forEach((doc) => {
        fetchedReservations.push({ id: doc.id, ...doc.data() } as Reservation);
      });

      // Sort in memory (ideal: composite index in Firestore)
      fetchedReservations.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setReservations(fetchedReservations);
    } catch (error) {
      console.error("Error fetching reservations:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
    fetchReservations();
  }, [user]);

  const handleStatusChange = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'reservations', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      setReservations(prev => prev.map(res => 
        res.id === id ? { ...res, status: newStatus } : res
      ));
      addNotification('Estado Actualizado', `La reserva ha sido ${newStatus === 'approved' ? 'aprobada' : 'rechazada'}.`, 'success');
    } catch (error) {
      console.error(`Error updating reservation ${id}:`, error);
      addNotification('Error', 'No se pudo actualizar la reserva.', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;

    // Basic validation
    if (!formData.zoneId || !formData.date || !formData.startTime || !formData.endTime) {
       addNotification('Error', 'Por favor completa todos los campos.', 'warning');
       return;
    }
    
    if (formData.startTime >= formData.endTime) {
       addNotification('Error', 'La hora de inicio debe ser anterior a la hora de fin.', 'warning');
       return;
    }

    try {
       await addDoc(collection(db, 'reservations'), {
          complexId: user.complexId,
          userId: user.uid,
          userName: user.displayName || 'Usuario',
          zoneId: formData.zoneId,
          date: formData.date,
          startTime: formData.startTime,
          endTime: formData.endTime,
          status: 'pending',
          createdAt: serverTimestamp()
       });
       addNotification('Solicitud Enviada', 'Tu reserva está pendiente de aprobación.', 'success');
       setIsModalOpen(false);
       setFormData({ ...formData, date: '', startTime: '', endTime: '' });
       fetchReservations();
    } catch (e) {
       console.error(e);
       addNotification('Error', 'No se pudo crear la reserva.', 'error');
    }
  };

  const getZoneName = (id: string) => {
    const zone = zones.find(z => z.id === id);
    return zone ? zone.name : 'Zona Desconocida';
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
        
        <div className="flex gap-3">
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
           <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
              <Plus size={20} /> Nueva Reserva
           </button>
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
                          <p className="font-semibold text-slate-900">{getZoneName(res.zoneId)}</p>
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
                      {res.status === 'pending' && (user?.role === 'admin' || user?.role === 'superadmin') && (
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
                      {res.status === 'pending' && user?.role === 'resident' && (
                         <span className="text-xs text-gray-400 italic">Esperando aprobación</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-6">
               <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold">Nueva Reserva</h3>
                  <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24}/></button>
               </div>
               
               {zones.length === 0 ? (
                  <div className="text-center py-6">
                     <p className="text-gray-500">No hay zonas activas disponibles para reservar.</p>
                  </div>
               ) : (
                  <form onSubmit={handleCreate} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium mb-1">Zona Común</label>
                        <select 
                           value={formData.zoneId} 
                           onChange={e => setFormData({...formData, zoneId: e.target.value})} 
                           className="w-full px-3 py-2 border rounded-lg bg-white"
                        >
                           {zones.map(z => (
                              <option key={z.id} value={z.id}>{z.name} (Cap: {z.capacity})</option>
                           ))}
                        </select>
                     </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Fecha</label>
                        <input 
                           type="date" 
                           required 
                           min={new Date().toISOString().split('T')[0]}
                           value={formData.date} 
                           onChange={e => setFormData({...formData, date: e.target.value})} 
                           className="w-full px-3 py-2 border rounded-lg" 
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="block text-sm font-medium mb-1">Hora Inicio</label>
                           <input 
                              type="time" 
                              required 
                              value={formData.startTime} 
                              onChange={e => setFormData({...formData, startTime: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg" 
                           />
                        </div>
                        <div>
                           <label className="block text-sm font-medium mb-1">Hora Fin</label>
                           <input 
                              type="time" 
                              required 
                              value={formData.endTime} 
                              onChange={e => setFormData({...formData, endTime: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg" 
                           />
                        </div>
                     </div>
                     
                     <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
                           <Save size={18} /> Solicitar
                        </button>
                     </div>
                  </form>
               )}
            </div>
         </div>
      )}
    </div>
  );
};