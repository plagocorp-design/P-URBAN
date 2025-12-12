import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { db, auth } from '../services/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { User, Mail, Phone, MapPin, Lock, Save, Loader2 } from 'lucide-react';

export const ProfilePage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [updating, setUpdating] = useState(false);
  
  const [formData, setFormData] = useState({
     displayName: user?.displayName || '',
     phone: user?.phone || '',
  });

  const handleUpdate = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!user) return;
     setUpdating(true);
     try {
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
           displayName: formData.displayName,
           phone: formData.phone
        });
        addNotification('Perfil Actualizado', 'Tus datos han sido guardados correctamente.', 'success');
     } catch (error) {
        console.error(error);
        addNotification('Error', 'No se pudo actualizar el perfil.', 'error');
     } finally {
        setUpdating(false);
     }
  };

  const handleChangePassword = async () => {
     if (!user?.email) return;
     try {
        await sendPasswordResetEmail(auth, user.email);
        addNotification('Correo Enviado', 'Revisa tu bandeja de entrada para restablecer tu contraseña.', 'info');
     } catch (error) {
        addNotification('Error', 'No se pudo enviar el correo de restablecimiento.', 'error');
     }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
       <div>
          <h2 className="text-2xl font-bold text-slate-900">Mi Perfil</h2>
          <p className="text-slate-500">Gestiona tu información personal y seguridad</p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sidebar Card */}
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm text-center h-fit">
             <div className="w-24 h-24 mx-auto bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-3xl font-bold text-white mb-4 shadow-lg">
                {user.displayName?.charAt(0)}
             </div>
             <h3 className="font-bold text-xl text-slate-900">{formData.displayName}</h3>
             <p className="text-slate-500 text-sm capitalize mb-4">{user.role}</p>
             
             <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800 font-medium mb-2">
                {user.tower && user.apartment ? `${user.tower} - ${user.apartment}` : 'Sin Unidad Asignada'}
             </div>
          </div>

          {/* Form Card */}
          <div className="md:col-span-2 space-y-6">
             <form onSubmit={handleUpdate} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                   <User size={20} className="text-blue-600" /> Información Personal
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                   <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                      <input 
                         value={formData.displayName}
                         onChange={e => setFormData({...formData, displayName: e.target.value})}
                         className="w-full px-3 py-2 border rounded-lg" 
                      />
                   </div>
                   <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                      <div className="relative">
                         <Phone size={16} className="absolute left-3 top-3 text-gray-400" />
                         <input 
                            value={formData.phone}
                            onChange={e => setFormData({...formData, phone: e.target.value})}
                            className="w-full pl-9 pr-3 py-2 border rounded-lg" 
                         />
                      </div>
                   </div>
                </div>

                <div className="mb-6">
                   <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
                   <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3 text-gray-400" />
                      <input 
                         value={user.email}
                         disabled
                         className="w-full pl-9 pr-3 py-2 border rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed" 
                      />
                   </div>
                </div>

                <div className="flex justify-end">
                   <button disabled={updating} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2 disabled:opacity-70">
                      {updating ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} 
                      {updating ? 'Guardando...' : 'Guardar Cambios'}
                   </button>
                </div>
             </form>

             <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                   <Lock size={20} className="text-red-600" /> Seguridad
                </h3>
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-slate-900">Contraseña</p>
                      <p className="text-sm text-gray-500">Cambia tu contraseña periodicamente para mayor seguridad.</p>
                   </div>
                   <button onClick={handleChangePassword} type="button" className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50">
                      Cambiar Contraseña
                   </button>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};