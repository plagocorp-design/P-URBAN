import React, { useState, useEffect } from 'react';
import { Zone } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Plus, Edit2, Trash2, X, Save, MapPin } from 'lucide-react';

export const ZonesPage: React.FC = () => {
  const { user } = useAuth();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);

  const [formData, setFormData] = useState<Partial<Zone>>({
    name: '',
    capacity: 10,
    type: 'other',
    status: 'active',
    openTime: '08:00',
    closeTime: '22:00',
    description: ''
  });

  const fetchZones = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'zones'), where('complexId', '==', user.complexId));
      const querySnapshot = await getDocs(q);
      const fetchedZones: Zone[] = [];
      querySnapshot.forEach((doc) => {
        fetchedZones.push({ id: doc.id, ...doc.data() } as Zone);
      });
      setZones(fetchedZones);
    } catch (error) {
      console.error("Error fetching zones:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, [user]);

  const handleOpenModal = (zone?: Zone) => {
    if (zone) {
      setEditingZone(zone);
      setFormData({ ...zone });
    } else {
      setEditingZone(null);
      setFormData({
        name: '',
        capacity: 10,
        type: 'other',
        status: 'active',
        openTime: '08:00',
        closeTime: '22:00',
        description: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;

    try {
      if (editingZone) {
        await updateDoc(doc(db, 'zones', editingZone.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        const newRef = doc(collection(db, 'zones'));
        await setDoc(newRef, {
          ...formData,
          id: newRef.id,
          complexId: user.complexId,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      fetchZones();
    } catch (error) {
      console.error("Error saving zone:", error);
      alert("Error saving zone.");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta zona?')) {
      try {
        await deleteDoc(doc(db, 'zones', id));
        fetchZones();
      } catch (error) {
        console.error("Error deleting zone:", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Zonas Comunes</h2>
          <p className="text-slate-500">Configura áreas disponibles para reserva</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={20} /> Nueva Zona
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p className="col-span-full text-center text-gray-500">Cargando zonas...</p>
        ) : zones.length === 0 ? (
          <p className="col-span-full text-center text-gray-500">No hay zonas configuradas.</p>
        ) : (
          zones.map(zone => (
            <div key={zone.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="h-32 bg-slate-100 flex items-center justify-center">
                <MapPin size={48} className="text-slate-300" />
              </div>
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-900">{zone.name}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase ${
                    zone.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {zone.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{zone.description || 'Sin descripción'}</p>
                
                <div className="flex items-center justify-between text-sm text-gray-500 pt-4 border-t border-gray-100">
                  <div>
                    <p>Cap: {zone.capacity} pers.</p>
                    <p>{zone.openTime} - {zone.closeTime}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleOpenModal(zone)} className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(zone.id)} className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingZone ? 'Editar Zona' : 'Nueva Zona'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre</label>
                <input 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                    <select 
                      value={formData.type}
                      onChange={e => setFormData({...formData, type: e.target.value as any})}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="pool">Piscina</option>
                      <option value="gym">Gimnasio</option>
                      <option value="hall">Salón Social</option>
                      <option value="bbq">BBQ</option>
                      <option value="park">Parque</option>
                      <option value="other">Otro</option>
                    </select>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as any})}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      <option value="active">Activo</option>
                      <option value="maintenance">Mantenimiento</option>
                      <option value="inactive">Inactivo</option>
                    </select>
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Capacidad</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      value={formData.capacity}
                      onChange={e => setFormData({...formData, capacity: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Apertura</label>
                    <input 
                      type="time"
                      required
                      value={formData.openTime}
                      onChange={e => setFormData({...formData, openTime: e.target.value})}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Cierre</label>
                    <input 
                      type="time"
                      required
                      value={formData.closeTime}
                      onChange={e => setFormData({...formData, closeTime: e.target.value})}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                 </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                <textarea 
                  rows={3}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Save size={18} /> Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
