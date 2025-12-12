import React, { useState } from 'react';
import { useNotification } from '../../context/NotificationContext';
import { Power, Wifi, WifiOff, Settings, AlertTriangle, ArrowUpCircle } from 'lucide-react';
import { IoTDevice } from '../../types';

export const IoTControlPage = () => {
  const { addNotification } = useNotification();
  
  // Mock Data
  const [devices, setDevices] = useState<IoTDevice[]>([
     { id: '1', complexId: 'c1', name: 'Ascensor Torre A', type: 'elevator', status: 'online', ipAddress: '192.168.1.101', lastPing: new Date() },
     { id: '2', complexId: 'c1', name: 'Puerta Principal', type: 'gate', status: 'online', ipAddress: '192.168.1.102', lastPing: new Date() },
     { id: '3', complexId: 'c1', name: 'Barrera Vehicular Salida', type: 'barrier', status: 'offline', ipAddress: '192.168.1.105', lastPing: new Date(Date.now() - 3600000) },
  ]);

  const toggleDevice = (id: string) => {
     addNotification('Comando Enviado', 'Reiniciando dispositivo...', 'info');
     // Simulación
     setTimeout(() => {
        setDevices(prev => prev.map(d => d.id === id ? { ...d, status: 'online', lastPing: new Date() } : d));
        addNotification('Éxito', 'Dispositivo en línea.', 'success');
     }, 2000);
  };

  const callElevator = (id: string) => {
     addNotification('IoT', 'Llamando ascensor a PB...', 'info');
  };

  return (
    <div className="space-y-6">
       <div>
          <h2 className="text-2xl font-bold text-slate-900">Control de Dispositivos IoT</h2>
          <p className="text-slate-500">Gestión remota de ascensores y accesos</p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices.map(device => (
             <div key={device.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
                <div className={`absolute top-0 right-0 p-2 rounded-bl-xl text-xs font-bold uppercase ${device.status === 'online' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                   {device.status}
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                   <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${device.status === 'online' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                      {device.type === 'elevator' ? <ArrowUpCircle size={24} /> : <Settings size={24} />}
                   </div>
                   <div>
                      <h3 className="font-bold text-slate-900">{device.name}</h3>
                      <p className="text-xs text-gray-500 font-mono">{device.ipAddress}</p>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                   <button onClick={() => toggleDevice(device.id)} className="flex items-center justify-center gap-2 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-sm font-medium">
                      <Power size={16} /> Reiniciar
                   </button>
                   {device.type === 'elevator' && (
                      <button onClick={() => callElevator(device.id)} className="flex items-center justify-center gap-2 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
                         Llamar PB
                      </button>
                   )}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400 flex items-center gap-1">
                   {device.status === 'online' ? <Wifi size={12} /> : <WifiOff size={12} />}
                   Última conexión: {device.lastPing.toLocaleTimeString()}
                </div>
             </div>
          ))}
       </div>
    </div>
  );
};
