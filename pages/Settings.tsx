import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { db } from '../services/firebase';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { Complex } from '../types';
import { Building, CreditCard, Save, Phone, Mail } from 'lucide-react';

export const SettingsPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [loading, setLoading] = useState(false);
  
  const [settings, setSettings] = useState<Partial<Complex>>({
    name: '',
    address: '',
    settings: {
      paymentDay: 5,
      interestRate: 1.5,
      bankName: '',
      bankAccount: '',
      contactEmail: '',
      contactPhone: ''
    }
  });

  useEffect(() => {
    if (!user?.complexId) return;
    const loadSettings = async () => {
       try {
          const docRef = doc(db, 'complexes', user.complexId!);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
             setSettings(snap.data() as Complex);
          } else {
             // If complex doc doesn't exist, init with basic
             setSettings({
                id: user.complexId,
                name: 'Mi Conjunto',
                address: '',
                settings: {
                   paymentDay: 5,
                   interestRate: 1.5
                }
             });
          }
       } catch (e) { console.error(e); }
    };
    loadSettings();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    setLoading(true);
    try {
       const docRef = doc(db, 'complexes', user.complexId);
       // Check if exists first to decide set or update? Firestore set with merge is safe
       await setDoc(docRef, { ...settings, id: user.complexId }, { merge: true });
       addNotification('Configuración Guardada', 'Los datos del conjunto han sido actualizados.', 'success');
    } catch (e) {
       addNotification('Error', 'No se pudo guardar la configuración.', 'error');
    } finally {
       setLoading(false);
    }
  };

  const updateNestedSetting = (key: string, value: any) => {
     setSettings(prev => ({
        ...prev,
        settings: {
           ...prev.settings,
           [key]: value
        }
     }));
  };

  if (user?.role !== 'admin' && user?.role !== 'superadmin') {
     return <div className="p-8 text-center text-gray-500">No tienes permisos para acceder a esta configuración.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
       <div>
          <h2 className="text-2xl font-bold text-slate-900">Configuración del Conjunto</h2>
          <p className="text-slate-500">Gestiona la información general y financiera</p>
       </div>

       <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* General Info */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
             <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                <Building size={20} className="text-blue-600" /> Información General
             </h3>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Conjunto</label>
                <input required value={settings.name} onChange={e => setSettings({...settings, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
                <input value={settings.address} onChange={e => setSettings({...settings, address: e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono Contacto</label>
                   <div className="relative">
                      <Phone size={16} className="absolute left-3 top-3 text-gray-400" />
                      <input value={settings.settings?.contactPhone || ''} onChange={e => updateNestedSetting('contactPhone', e.target.value)} className="w-full pl-9 pr-3 py-2 border rounded-lg" />
                   </div>
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Email Contacto</label>
                   <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3 text-gray-400" />
                      <input value={settings.settings?.contactEmail || ''} onChange={e => updateNestedSetting('contactEmail', e.target.value)} className="w-full pl-9 pr-3 py-2 border rounded-lg" />
                   </div>
                </div>
             </div>
          </div>

          {/* Financial Config */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
             <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4">
                <CreditCard size={20} className="text-green-600" /> Configuración Financiera
             </h3>
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Día Corte Factura</label>
                   <input type="number" min="1" max="31" value={settings.settings?.paymentDay || 5} onChange={e => updateNestedSetting('paymentDay', parseInt(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Interés Mora (%)</label>
                   <input type="number" step="0.1" value={settings.settings?.interestRate || 1.5} onChange={e => updateNestedSetting('interestRate', parseFloat(e.target.value))} className="w-full px-3 py-2 border rounded-lg" />
                </div>
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Banco Recaudo</label>
                <input value={settings.settings?.bankName || ''} onChange={e => updateNestedSetting('bankName', e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Ej: Bancolombia" />
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Número de Cuenta</label>
                <input value={settings.settings?.bankAccount || ''} onChange={e => updateNestedSetting('bankAccount', e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="Ahorros 123..." />
             </div>
          </div>
          
          <div className="md:col-span-2 flex justify-end">
             <button disabled={loading} className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2 shadow-lg shadow-blue-200">
                <Save size={20} /> Guardar Configuración
             </button>
          </div>
       </form>
    </div>
  );
};
