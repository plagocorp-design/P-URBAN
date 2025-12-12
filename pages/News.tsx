import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, addDoc, query, where, getDocs, orderBy, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { Announcement } from '../types';
import { Bell, Tag, Calendar, Trash2, Plus, Info } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

export const NewsPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [news, setNews] = useState<Announcement[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'general'
  });

  const fetchNews = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'announcements'), where('complexId', '==', user.complexId), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement));
      setNews(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchNews();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
      await addDoc(collection(db, 'announcements'), {
        ...formData,
        complexId: user.complexId,
        authorName: user.displayName || 'Administración',
        createdAt: serverTimestamp()
      });
      addNotification('Noticia Publicada', 'El anuncio ha sido enviado a todos los residentes.', 'success');
      setIsModalOpen(false);
      setFormData({ title: '', content: '', category: 'general' });
      fetchNews();
    } catch (e) {
      addNotification('Error', 'No se pudo publicar la noticia.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta noticia?')) {
      await deleteDoc(doc(db, 'announcements', id));
      fetchNews();
    }
  };

  const getCategoryColor = (cat: string) => {
    switch(cat) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'maintenance': return 'bg-orange-100 text-orange-800';
      case 'event': return 'bg-purple-100 text-purple-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const getCategoryLabel = (cat: string) => {
     switch(cat) {
        case 'urgent': return 'Urgente';
        case 'maintenance': return 'Mantenimiento';
        case 'event': return 'Evento';
        default: return 'General';
     }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Noticias y Comunicados</h2>
          <p className="text-slate-500">Mantente informado de lo que sucede en tu conjunto</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'superadmin') && (
          <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
             <Plus size={20} /> Nuevo Anuncio
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {news.length === 0 ? (
            <div className="col-span-full p-10 bg-white rounded-xl border border-gray-200 text-center">
               <Info size={48} className="mx-auto text-gray-300 mb-2" />
               <p className="text-gray-500">No hay noticias recientes.</p>
            </div>
         ) : news.map(item => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
               <div className={`h-2 w-full ${getCategoryColor(item.category).split(' ')[0].replace('bg-', 'bg-')}`}></div>
               <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-3">
                     <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${getCategoryColor(item.category)}`}>
                        {getCategoryLabel(item.category)}
                     </span>
                     {(user?.role === 'admin' || user?.role === 'superadmin') && (
                        <button onClick={() => handleDelete(item.id)} className="text-gray-400 hover:text-red-500">
                           <Trash2 size={16} />
                        </button>
                     )}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-gray-600 text-sm line-clamp-4">{item.content}</p>
               </div>
               <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                     <Calendar size={14} />
                     {item.createdAt?.seconds ? new Date(item.createdAt.seconds * 1000).toLocaleDateString() : 'Hoy'}
                  </div>
                  <span>Por: {item.authorName}</span>
               </div>
            </div>
         ))}
      </div>

      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl p-6">
               <h3 className="text-xl font-bold text-slate-900 mb-4">Publicar Noticia</h3>
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                     <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                     <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg bg-white">
                        <option value="general">General</option>
                        <option value="maintenance">Mantenimiento</option>
                        <option value="event">Evento</option>
                        <option value="urgent">Urgente</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Contenido</label>
                     <textarea required rows={5} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                     <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
                     <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Publicar</button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};
