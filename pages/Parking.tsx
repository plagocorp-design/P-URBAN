import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { ParkingSlot } from '../types';
import { Car, Circle, CheckCircle, XCircle, Info } from 'lucide-react';

export const ParkingPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [filter, setFilter] = useState<'all' | 'visitor' | 'resident'>('all');
  const [selectedLevel, setSelectedLevel] = useState('Sótano 1');

  // Mock data generator if DB is empty
  const fetchSlots = async () => {
    if (!user?.complexId) return;
    try {
       const q = query(collection(db, 'parking_slots'), where('complexId', '==', user.complexId));
       const snap = await getDocs(q);
       
       if (snap.empty) {
          // Generate mock grid
          const mockSlots: ParkingSlot[] = [];
          for(let i=1; i<=20; i++) {
             mockSlots.push({
                id: `p-${i}`,
                complexId: user.complexId,
                number: `${100 + i}`,
                type: i > 15 ? 'visitor' : 'resident',
                status: i === 5 || i === 18 ? 'occupied' : 'free',
                level: 'Sótano 1',
                assignedToUnit: i <= 15 ? `Apto ${200+i}` : undefined
             });
          }
          setSlots(mockSlots);
       } else {
          setSlots(snap.docs.map(d => ({ id: d.id, ...d.data() } as ParkingSlot)));
       }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchSlots();
  }, [user]);

  const toggleVisitorStatus = (slot: ParkingSlot) => {
     if (user?.role !== 'admin' && user?.role !== 'portero') return;
     if (slot.type !== 'visitor') return;

     const newStatus = slot.status === 'free' ? 'occupied' : 'free';
     
     // Optimistic update
     setSlots(prev => prev.map(s => s.id === slot.id ? { ...s, status: newStatus } : s));
     addNotification('Estado Actualizado', `Parqueadero ${slot.number} ahora está ${newStatus === 'free' ? 'Libre' : 'Ocupado'}`, 'success');
  };

  const filteredSlots = slots.filter(s => {
     if (filter !== 'all' && s.type !== filter) return false;
     return true;
  });

  return (
    <div className="space-y-6">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
             <h2 className="text-2xl font-bold text-slate-900">Gestión de Parqueaderos</h2>
             <p className="text-slate-500">Visualización y control de celdas</p>
          </div>
          <div className="flex bg-gray-100 p-1 rounded-lg">
             <button onClick={() => setFilter('all')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'all' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Todos</button>
             <button onClick={() => setFilter('resident')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'resident' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Residentes</button>
             <button onClick={() => setFilter('visitor')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${filter === 'visitor' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Visitantes</button>
          </div>
       </div>

       <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
             <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <Car size={20} /> Mapa: {selectedLevel}
             </h3>
             <div className="flex gap-4 text-xs">
                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-green-500"></div> Libre</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-red-500"></div> Ocupado</div>
                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Asignado</div>
             </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
             {filteredSlots.map(slot => (
                <div 
                  key={slot.id}
                  onClick={() => toggleVisitorStatus(slot)}
                  className={`
                     relative p-4 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105
                     ${slot.type === 'visitor' ? 'border-dashed' : 'border-solid'}
                     ${slot.status === 'occupied' ? 'bg-red-50 border-red-200' : slot.type === 'resident' ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'}
                  `}
                >
                   <span className="font-bold text-lg text-slate-700">{slot.number}</span>
                   <span className="text-[10px] uppercase font-bold text-gray-500 mt-1">{slot.type === 'visitor' ? 'VISITA' : 'PROP.'}</span>
                   
                   {slot.status === 'occupied' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/10 rounded-lg">
                         <Car size={32} className="text-slate-800" />
                      </div>
                   )}
                   
                   {slot.type === 'resident' && slot.assignedToUnit && (
                      <div className="absolute bottom-1 bg-white/80 px-2 py-0.5 rounded text-[10px] font-mono">
                         {slot.assignedToUnit}
                      </div>
                   )}
                </div>
             ))}
          </div>
       </div>

       {user?.role === 'resident' && (
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
             <Info className="text-blue-600 mt-1" size={20} />
             <div>
                <h4 className="font-bold text-blue-900">Tu Parqueadero</h4>
                <p className="text-sm text-blue-800">
                   Tienes asignada la celda <span className="font-bold">105</span> en el Sótano 1. Si encuentras un vehículo no autorizado, repórtalo en Seguridad.
                </p>
             </div>
          </div>
       )}
    </div>
  );
};
