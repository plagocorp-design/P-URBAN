import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, serverTimestamp } from 'firebase/firestore';
import { Classified } from '../../types';
import { ShoppingBag, Plus, Tag, Phone, Image as ImageIcon } from 'lucide-react';

export const MarketplacePage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [items, setItems] = useState<Classified[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'sell' | 'service'>('all');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0,
    type: 'sell',
    contactPhone: ''
  });

  const fetchItems = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'classifieds'), where('complexId', '==', user.complexId), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as Classified)));
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchItems();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
      await addDoc(collection(db, 'classifieds'), {
        ...formData,
        complexId: user.complexId,
        userId: user.uid,
        userName: user.displayName,
        status: 'active',
        createdAt: serverTimestamp()
      });
      addNotification('Anuncio Publicado', 'Tu clasificado ya es visible para la comunidad.', 'success');
      setIsModalOpen(false);
      fetchItems();
    } catch (e) { console.error(e); }
  };

  const contactViaWhatsapp = (phone: string, title: string) => {
     const msg = `Hola, estoy interesado en tu anuncio de P-Urban: ${title}`;
     window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const filteredItems = items.filter(i => filter === 'all' || i.type === filter);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Marketplace</h2>
          <p className="text-slate-500">Compra, venta y servicios vecinales</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
           <Plus size={20} /> Publicar Anuncio
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
         <button onClick={() => setFilter('all')} className={`px-4 py-1 rounded-full text-sm font-medium whitespace-nowrap ${filter === 'all' ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600'}`}>Todos</button>
         <button onClick={() => setFilter('sell')} className={`px-4 py-1 rounded-full text-sm font-medium whitespace-nowrap ${filter === 'sell' ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600'}`}>Ventas</button>
         <button onClick={() => setFilter('service')} className={`px-4 py-1 rounded-full text-sm font-medium whitespace-nowrap ${filter === 'service' ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-600'}`}>Servicios</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
         {filteredItems.map(item => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
               <div className="h-40 bg-gray-100 flex items-center justify-center text-gray-300">
                  {item.imageUrl ? <img src={item.imageUrl} className="w-full h-full object-cover" /> : <ImageIcon size={40} />}
               </div>
               <div className="p-4 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                     <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${item.type === 'service' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {item.type === 'service' ? 'Servicio' : 'Venta'}
                     </span>
                     <span className="text-green-700 font-bold">$ {item.price.toLocaleString()}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 mb-1 line-clamp-1">{item.title}</h3>
                  <p className="text-xs text-gray-500 mb-4 line-clamp-2 flex-1">{item.description}</p>
                  
                  <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
                     <span className="text-xs text-gray-400">Por: {item.userName}</span>
                     <button onClick={() => contactViaWhatsapp(item.contactPhone, item.title)} className="p-2 bg-green-100 text-green-600 rounded-full hover:bg-green-200">
                        <Phone size={16} />
                     </button>
                  </div>
               </div>
            </div>
         ))}
      </div>

      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6">
               <h3 className="text-xl font-bold mb-4">Nuevo Anuncio</h3>
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium mb-1">Título</label>
                     <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-3 py-2 border rounded-lg" maxLength={50} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium mb-1">Precio</label>
                        <input type="number" required value={formData.price} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" />
                     </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Tipo</label>
                        <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg bg-white">
                           <option value="sell">Venta</option>
                           <option value="buy">Compra</option>
                           <option value="service">Servicio</option>
                        </select>
                     </div>
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Descripción</label>
                     <textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={3} />
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Teléfono Contacto (WhatsApp)</label>
                     <input required value={formData.contactPhone} onChange={e => setFormData({...formData, contactPhone: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="573001234567" />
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
