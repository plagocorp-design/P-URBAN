import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { Pet } from '../../types';
import { PawPrint, Plus, Search, Trash2, Info } from 'lucide-react';

export const PetsPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    species: 'dog' as 'dog' | 'cat' | 'other',
    breed: '',
    color: '',
    notes: ''
  });

  const fetchPets = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
       const colRef = collection(db, 'pets');
       // Residents only see their pets, Admin/Portero see all
       const q = (user.role === 'resident') 
          ? query(colRef, where('complexId', '==', user.complexId), where('ownerId', '==', user.uid))
          : query(colRef, where('complexId', '==', user.complexId));
       
       const snap = await getDocs(q);
       const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Pet));
       setPets(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    fetchPets();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
       await addDoc(collection(db, 'pets'), {
          ...formData,
          complexId: user.complexId,
          ownerId: user.uid,
          ownerName: user.displayName || 'Residente',
          unit: `${user.tower || ''} ${user.apartment || ''}`,
       });
       addNotification('Mascota Registrada', `${formData.name} ha sido añadido al censo.`, 'success');
       setIsModalOpen(false);
       setFormData({ name: '', species: 'dog', breed: '', color: '', notes: '' });
       fetchPets();
    } catch (e) { console.error(e); }
  };

  const handleDelete = async (id: string) => {
     if(!confirm("¿Eliminar mascota del registro?")) return;
     try {
        await deleteDoc(doc(db, 'pets', id));
        fetchPets();
     } catch (e) { console.error(e); }
  };

  const filteredPets = pets.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.unit.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Registro de Mascotas</h2>
          <p className="text-slate-500">Censo de amigos peludos del conjunto</p>
        </div>
        {user?.role === 'resident' && (
           <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
              <Plus size={20} /> Registrar Mascota
           </button>
        )}
      </div>

      {(user?.role === 'admin' || user?.role === 'portero') && (
         <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
               value={searchTerm}
               onChange={e => setSearchTerm(e.target.value)}
               className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
               placeholder="Buscar por nombre o unidad..."
            />
         </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {filteredPets.length === 0 ? (
            <div className="col-span-full p-10 bg-white rounded-xl border border-gray-200 text-center text-gray-500">
               <PawPrint size={48} className="mx-auto text-gray-300 mb-2" />
               <p>No hay mascotas registradas.</p>
            </div>
         ) : filteredPets.map(pet => (
            <div key={pet.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
               <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl shadow-sm ${pet.species === 'cat' ? 'bg-orange-100' : 'bg-blue-100'}`}>
                  {pet.species === 'cat' ? '🐱' : pet.species === 'dog' ? '🐶' : '🐹'}
               </div>
               <div className="flex-1">
                  <div className="flex justify-between items-start">
                     <h3 className="font-bold text-lg text-slate-900">{pet.name}</h3>
                     {user?.role === 'resident' && (
                        <button onClick={() => handleDelete(pet.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={16}/></button>
                     )}
                  </div>
                  <p className="text-sm text-gray-600">{pet.breed} • {pet.color}</p>
                  <p className="text-xs text-gray-400 mt-1">Dueño: {pet.unit} ({pet.ownerName})</p>
               </div>
            </div>
         ))}
      </div>

      {isModalOpen && (
         <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg p-6">
               <h3 className="text-xl font-bold mb-4">Nueva Mascota</h3>
               <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium mb-1">Nombre</label>
                     <input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium mb-1">Especie</label>
                        <select value={formData.species} onChange={e => setFormData({...formData, species: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg bg-white">
                           <option value="dog">Perro</option>
                           <option value="cat">Gato</option>
                           <option value="other">Otro</option>
                        </select>
                     </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">Raza</label>
                        <input required value={formData.breed} onChange={e => setFormData({...formData, breed: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                     </div>
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Color</label>
                     <input required value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium mb-1">Notas (Vacunas/Alergias)</label>
                     <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg" rows={2} />
                  </div>
                  
                  <div className="flex justify-end gap-2 pt-2">
                     <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600">Cancelar</button>
                     <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold">Registrar</button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};
