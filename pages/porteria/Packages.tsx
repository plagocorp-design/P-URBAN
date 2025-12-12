import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, addDoc, query, where, getDocs, updateDoc, doc, serverTimestamp, orderBy } from 'firebase/firestore';
import { Package } from '../../types';
import { Package as PackageIcon, Search, Check, Truck, Box, User } from 'lucide-react';

export const PackagesPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');

  // New Package Form
  const [formData, setFormData] = useState({
    unit: '',
    recipientName: '',
    carrier: '',
    type: 'box',
    notes: ''
  });

  const fetchPackages = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
      const colRef = collection(db, 'packages');
      let q;

      if (user.role === 'portero' || user.role === 'admin') {
         // Portero sees all active or history based on tab
         if (activeTab === 'pending') {
            q = query(colRef, where('complexId', '==', user.complexId), where('status', '==', 'pending'));
         } else {
            // Simple limit for history
            q = query(colRef, where('complexId', '==', user.complexId), where('status', '==', 'delivered'), orderBy('pickupDate', 'desc'));
         }
      } else {
         // Resident only sees their own
         if (activeTab === 'pending') {
            q = query(colRef, where('complexId', '==', user.complexId), where('unit', '==', `${user.tower || ''} ${user.apartment || ''}`.trim()), where('status', '==', 'pending'));
         } else {
            q = query(colRef, where('complexId', '==', user.complexId), where('unit', '==', `${user.tower || ''} ${user.apartment || ''}`.trim()), orderBy('arrivalDate', 'desc'));
         }
      }
      
      // Note: Complex queries might require index in Firestore. Assuming basic queries work or fallback.
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Package));
      setPackages(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    fetchPackages();
  }, [user, activeTab]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
       await addDoc(collection(db, 'packages'), {
          ...formData,
          complexId: user.complexId,
          status: 'pending',
          arrivalDate: serverTimestamp()
       });
       addNotification('Paquete Registrado', `Se ha notificado a la unidad ${formData.unit}`, 'success');
       setFormData({ unit: '', recipientName: '', carrier: '', type: 'box', notes: '' });
       fetchPackages();
    } catch (e) {
       addNotification('Error', 'No se pudo registrar el paquete', 'error');
    }
  };

  const handleDeliver = async (pkg: Package) => {
     if (!confirm(`¿Confirmar entrega de paquete para ${pkg.recipientName}?`)) return;
     try {
        await updateDoc(doc(db, 'packages', pkg.id), {
           status: 'delivered',
           pickupDate: serverTimestamp(),
           pickupBy: 'Propietario (Verificado)'
        });
        addNotification('Entrega Exitosa', 'El paquete ha sido marcado como entregado.', 'success');
        fetchPackages();
     } catch (e) { console.error(e); }
  };

  const filteredPackages = packages.filter(p => 
    p.unit.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.recipientName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Correspondencia</h2>
          <p className="text-slate-500">Control de paquetes y domicilios</p>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-lg">
           <button onClick={() => setActiveTab('pending')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'pending' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Pendientes</button>
           <button onClick={() => setActiveTab('history')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'history' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Historial</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
         {/* Form only for Portero/Admin */}
         {(user?.role === 'portero' || user?.role === 'admin' || user?.role === 'superadmin') && (
            <div className="bg-white p-6 rounded-xl border border-gray-200 h-fit">
               <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Box size={20} className="text-blue-600" /> Registrar Paquete
               </h3>
               <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Unidad (Apto)</label>
                     <input required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Torre 1 - 202" />
                  </div>
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Destinatario</label>
                     <input required value={formData.recipientName} onChange={e => setFormData({...formData, recipientName: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Nombre completo" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Transportadora</label>
                        <input required value={formData.carrier} onChange={e => setFormData({...formData, carrier: e.target.value})} className="w-full px-3 py-2 border rounded-lg" placeholder="Amazon, DHL..." />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                        <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg bg-white">
                           <option value="box">Caja</option>
                           <option value="envelope">Sobre</option>
                           <option value="food">Domicilio</option>
                        </select>
                     </div>
                  </div>
                  <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center justify-center gap-2">
                     <PackageIcon size={18} /> Registrar y Notificar
                  </button>
               </form>
            </div>
         )}

         {/* Package List */}
         <div className={`${(user?.role === 'portero' || user?.role === 'admin') ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
            {(user?.role === 'portero' || user?.role === 'admin') && (
               <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                     value={searchTerm}
                     onChange={e => setSearchTerm(e.target.value)}
                     className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                     placeholder="Buscar por apartamento o nombre..."
                  />
               </div>
            )}

            {filteredPackages.length === 0 ? (
               <div className="p-10 text-center bg-white rounded-xl border border-gray-200 text-gray-500">
                  <PackageIcon size={48} className="mx-auto text-gray-300 mb-2" />
                  <p>No hay paquetes en esta lista.</p>
               </div>
            ) : filteredPackages.map(pkg => (
               <div key={pkg.id} className="bg-white p-5 rounded-xl border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-4">
                     <div className={`w-12 h-12 rounded-full flex items-center justify-center ${pkg.type === 'food' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                        {pkg.type === 'food' ? <Truck size={24} /> : <Box size={24} />}
                     </div>
                     <div>
                        <h4 className="font-bold text-slate-900">{pkg.unit} - {pkg.recipientName}</h4>
                        <p className="text-sm text-gray-500">
                           {pkg.carrier} • {pkg.arrivalDate?.seconds ? new Date(pkg.arrivalDate.seconds * 1000).toLocaleString() : 'Recién'}
                        </p>
                     </div>
                  </div>
                  
                  {pkg.status === 'pending' && (user?.role === 'portero' || user?.role === 'admin') ? (
                     <button onClick={() => handleDeliver(pkg)} className="px-4 py-2 bg-green-100 text-green-700 font-bold rounded-lg hover:bg-green-200 flex items-center gap-2">
                        <Check size={18} /> Entregar
                     </button>
                  ) : (
                     <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${pkg.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                        {pkg.status === 'pending' ? 'En Portería' : `Entregado ${pkg.pickupDate ? new Date(pkg.pickupDate.seconds * 1000).toLocaleDateString() : ''}`}
                     </span>
                  )}
               </div>
            ))}
         </div>
      </div>
    </div>
  );
};
