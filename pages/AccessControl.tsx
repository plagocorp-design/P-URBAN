import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { db } from '../services/firebase';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { Vehicle, GuestPass } from '../types';
import { Car, Key, QrCode, Plus, Trash2, Clock, Check, RefreshCw } from 'lucide-react';

export const AccessControlPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [activeTab, setActiveTab] = useState<'vehicles' | 'guests'>('vehicles');
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [guests, setGuests] = useState<GuestPass[]>([]);
  const [loading, setLoading] = useState(false);

  // Forms
  const [plate, setPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [guestName, setGuestName] = useState('');
  const [validHours, setValidHours] = useState(24);

  const fetchVehicles = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'vehicles'), where('complexId', '==', user.complexId), where('userId', '==', user.uid));
      const snap = await getDocs(q);
      setVehicles(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vehicle)));
    } catch (e) { console.error(e); }
  };

  const fetchGuests = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'guest_passes'), where('complexId', '==', user.complexId), where('userId', '==', user.uid));
      const snap = await getDocs(q);
      setGuests(snap.docs.map(d => ({ id: d.id, ...d.data() } as GuestPass)));
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab === 'vehicles') fetchVehicles();
    else fetchGuests();
  }, [user, activeTab]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
      await addDoc(collection(db, 'vehicles'), {
        complexId: user.complexId,
        userId: user.uid,
        licensePlate: plate.toUpperCase(),
        brand,
        color: 'Desconocido',
        status: 'pending'
      });
      addNotification('Vehículo Registrado', 'Tu vehículo ha sido enviado para aprobación.', 'success');
      setPlate(''); setBrand('');
      fetchVehicles();
    } catch (e) {
      addNotification('Error', 'No se pudo registrar el vehículo', 'error');
    }
  };

  const handleGenerateQR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      const validUntil = new Date();
      validUntil.setHours(validUntil.getHours() + Number(validHours));

      await addDoc(collection(db, 'guest_passes'), {
        complexId: user.complexId,
        userId: user.uid,
        guestName,
        validUntil,
        code,
        status: 'active',
        type: 'qr',
        createdAt: serverTimestamp()
      });
      addNotification('Pase Generado', `Código QR generado para ${guestName}`, 'success');
      setGuestName('');
      fetchGuests();
    } catch (e) {
      addNotification('Error', 'No se pudo generar el pase', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
         <div>
            <h2 className="text-2xl font-bold text-slate-900">Control de Acceso</h2>
            <p className="text-slate-500">Gestiona vehículos y llaves virtuales</p>
         </div>
         <div className="flex bg-white p-1 rounded-lg border border-gray-200">
             <button 
               onClick={() => setActiveTab('vehicles')}
               className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'vehicles' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
             >
               <Car size={16} /> Vehículos (LPR)
             </button>
             <button 
               onClick={() => setActiveTab('guests')}
               className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'guests' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
             >
               <Key size={16} /> Invitados (QR)
             </button>
         </div>
      </div>

      {activeTab === 'vehicles' && (
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
               {vehicles.length === 0 ? (
                  <div className="p-8 text-center bg-white rounded-xl border border-gray-200 text-gray-500">No tienes vehículos registrados.</div>
               ) : vehicles.map(v => (
                  <div key={v.id} className="bg-white p-5 rounded-xl border border-gray-200 flex justify-between items-center">
                     <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                           <Car size={24} />
                        </div>
                        <div>
                           <h3 className="text-xl font-bold font-mono text-slate-900">{v.licensePlate}</h3>
                           <p className="text-sm text-gray-500">{v.brand} • {v.color}</p>
                        </div>
                     </div>
                     <span className={`px-3 py-1 rounded-full text-xs font-bold ${v.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {v.status === 'active' ? 'AUTORIZADO' : 'PENDIENTE'}
                     </span>
                  </div>
               ))}
            </div>
            
            <div className="bg-white p-6 rounded-xl border border-gray-200 h-fit">
               <h3 className="font-bold text-lg mb-4">Registrar Vehículo</h3>
               <form onSubmit={handleAddVehicle} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Placa</label>
                     <input required value={plate} onChange={e => setPlate(e.target.value)} className="w-full px-3 py-2 border rounded-lg uppercase" placeholder="ABC-123" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Marca/Modelo</label>
                     <input required value={brand} onChange={e => setBrand(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Toyota Corolla" />
                  </div>
                  <button className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700">Guardar</button>
               </form>
            </div>
         </div>
      )}

      {activeTab === 'guests' && (
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
               {guests.map(g => (
                  <div key={g.id} className="bg-white p-5 rounded-xl border border-gray-200 relative overflow-hidden group">
                     <div className="flex justify-between items-start mb-4">
                        <div>
                           <p className="text-xs text-gray-500 uppercase font-bold">Pase de Invitado</p>
                           <h3 className="font-bold text-lg text-slate-900">{g.guestName}</h3>
                        </div>
                        <QrCode className="text-gray-300" size={32} />
                     </div>
                     
                     <div className="bg-gray-100 p-3 rounded-lg flex items-center justify-center mb-3">
                        <p className="font-mono text-2xl font-bold tracking-widest text-slate-800">{g.code}</p>
                     </div>
                     
                     <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Clock size={12} />
                        Vence: {g.validUntil?.toDate ? g.validUntil.toDate().toLocaleString() : '...'}
                     </div>

                     <div className="absolute top-0 right-0 w-2 h-full bg-green-500"></div>
                  </div>
               ))}
               {guests.length === 0 && <div className="col-span-full p-8 text-center bg-white rounded-xl border border-gray-200 text-gray-500">No has generado pases activos.</div>}
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 h-fit">
               <h3 className="font-bold text-lg mb-4">Generar Llave Virtual</h3>
               <form onSubmit={handleGenerateQR} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Invitado</label>
                     <input required value={guestName} onChange={e => setGuestName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Juan Pérez" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Validez (Horas)</label>
                     <select value={validHours} onChange={e => setValidHours(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg bg-white">
                        <option value={4}>4 Horas</option>
                        <option value={12}>12 Horas</option>
                        <option value={24}>24 Horas</option>
                        <option value={48}>48 Horas</option>
                     </select>
                  </div>
                  <button className="w-full bg-indigo-600 text-white py-2 rounded-lg font-bold hover:bg-indigo-700 flex items-center justify-center gap-2">
                     <QrCode size={18} /> Generar Código
                  </button>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};
