import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, addDoc, query, where, getDocs, updateDoc, doc, orderBy, serverTimestamp } from 'firebase/firestore';
import { LostItem } from '../../types';
import { Search, Plus, CheckCircle, HelpCircle, MapPin, Tag } from 'lucide-react';

export const LostFoundPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [activeTab, setActiveTab] = useState<'found' | 'lost'>('found');
  const [items, setItems] = useState<LostItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location: '',
    type: 'lost' as 'lost' | 'found',
    contactName: user?.displayName || '',
    contactPhone: user?.phone || ''
  });

  const fetchItems = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
       const q = query(collection(db, 'lost_items'), where('complexId', '==', user.complexId), orderBy('date', 'desc'));
       const snap = await getDocs(q);
       const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as LostItem));
       setItems(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
       await addDoc(collection(db, 'lost_items'), {
          ...formData,
          complexId: user.complexId,
          date: serverTimestamp(),
          status: 'open'
       });
       addNotification('Reporte Creado', formData.type === 'found' ? 'Gracias por reportar el objeto encontrado.' : 'Se ha publicado tu búsqueda.', 'success');
       setIsModalOpen(false);
       setFormData({ name: '', description: '', location: '', type: 'lost', contactName: user.displayName || '', contactPhone: user.phone || '' });
       fetchItems();
    } catch (e) { console.error(e); }
  };

  const handleResolve = async (id: string) => {
     if(!confirm("¿Marcar este caso como resuelto/entregado?")) return;
     try {
        await updateDoc(doc(db, 'lost_items', id), { status: 'resolved' });
        fetchItems();
     } catch (e) { console.error(e); }
  };

  const filteredItems = items.filter(i => i.type === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Objetos Perdidos y Encontrados</h2>
          <p className="text-slate-500">Ayuda a recuperar pertenencias en la comunidad</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
           <Plus size={20} /> Reportar Objeto
        </button>
      </div>

      <div className="flex bg-gray-100 p-1 rounded-lg w-fit">
          <button onClick={() => setActiveTab('found')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center gap-2 ${activeTab === 'found' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>
             <CheckCircle size={16} /> Encontrados (En Portería)
          </button>
          <button onClick={() => setActiveTab('lost')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center gap-2 ${activeTab === 'lost' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>
             <HelpCircle size={16} /> Buscando (Perdidos)
          </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {loading ? <p className="text-gray-500 col-span-full text-center py-10">Cargando...</p> : 
          filteredItems.length === 0 ? <div className="col-span-full bg-white p-10 rounded-xl border border-gray-200 text-center text-gray-500">No hay registros en esta categoría.</div> :
          filteredItems.map(item => (
            <div key={item.id} className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden relative ${item.status === 'resolved' ? 'opacity-60' : ''}`}>
               {item.status === 'resolved' && (
                  <div className="absolute inset-0 bg-white/50 z-10 flex items-center justify-center backdrop-blur-[1px]">
                     <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-bold uppercase text-sm border border-green-200 transform -rotate-12">
                        {item.type === 'found' ? 'Entregado' : 'Encontrado'}
                     </span>
                  </div>
               )}
               <div className="p-5">
                  <div className="flex justify-between items-start mb-2">
                     <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${item.type === 'found' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {item.type === 'found' ? 'Encontrado' : 'Perdido'}
                     </span>
                     <span className="text-xs text-gray-400">
                        {item.date?.seconds ? new Date(item.date.seconds * 1000).toLocaleDateString() : 'Reciente'}
                     </span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2">{item.name}</h3>
                  <p className="text-sm text-gray-600 mb-4">{item.description}</p>
                  
                  <div className="space-y-2 text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                     <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-gray-400"/>
                        <span>{item.location}</span>
                     </div>
                     <div className="flex items-center gap-2">
                        <Tag size={14} className="text-gray-400"/>
                        <span>Contacto: {item.contactName} {item.contactPhone && `(${item.contactPhone})`}</span>
                     </div>
                  </div>

                  {item.status === 'open' && (
                     <button onClick={() => handleResolve(item.id)} className="w-full mt-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-blue-600 transition-colors">
                        Marcar como {item.type === 'found' ? 'Entregado' : 'Encontrado'}
                     </button>
                  )}
               </div>
            </div>
         ))}
      </div>

      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6">
               <h3 className="text-xl font-bold mb-4">Reportar Objeto</h3>
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium mb-1">¿Qué quieres reportar?</label>
                     <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg bg-white">
                        <option value="lost">Perdí un objeto (Búsqueda)</option>
                        <option value="found">Encontré un objeto (Reporte)</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Objeto</label>
                     <input required placeholder="Ej: Llaves, Billetera..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Descripción</label>
                     <textarea required placeholder="Color, marca, características..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={2} />
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Lugar / Ubicación</label>
                     <input required placeholder="Ej: Zona BBQ, Parqueadero..." value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium mb-1">Nombre Contacto</label>
                        <input required value={formData.contactName} onChange={e => setFormData({...formData, contactName: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                     </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Teléfono</label>
                        <input value={formData.contactPhone} onChange={e => setFormData({...formData, contactPhone: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                     </div>
                  </div>
                  
                  <div className="flex justify-end gap-2 pt-2">
                     <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600">Cancelar</button>
                     <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold">Publicar</button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};
