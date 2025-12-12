import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { db } from '../../services/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ClipboardCheck, QrCode, LogIn, Camera, MapPin, Truck, History, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { RoundLog } from '../../types';

export const GuardOpsPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [activeShift, setActiveShift] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'access' | 'rounds' | 'shift'>('access');
  
  // Offline Simulation
  const [isOffline, setIsOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);

  // Toggle offline mode manually for demo
  const toggleOffline = () => {
     setIsOffline(!isOffline);
     if (!isOffline) {
        addNotification('Modo Offline Activado', 'Los registros se guardarán localmente.', 'warning');
     } else {
        addNotification('Conexión Restaurada', 'Sincronizando datos pendientes...', 'success');
        syncData();
     }
  };

  const syncData = async () => {
     if (offlineQueue.length === 0) return;
     
     // Simulate batch upload
     const queue = [...offlineQueue];
     setOfflineQueue([]);
     
     for (const item of queue) {
        try {
           // If timestamp was simulated string, replace with serverTimestamp
           await addDoc(collection(db, 'round_logs'), {
              ...item,
              scanTime: serverTimestamp()
           });
        } catch (e) { console.error(e); }
     }
     addNotification('Sincronización Completada', `${queue.length} registros subidos a la nube.`, 'success');
  };

  const startShift = async () => {
    if (!user?.complexId) return;
    try {
       const ref = await addDoc(collection(db, 'guard_shifts'), {
         complexId: user.complexId,
         guardId: user.uid,
         guardName: user.displayName,
         startTime: serverTimestamp(),
         status: 'active',
         startInventory: 'Radios: 2, Linternas: 2, Llaves: Ok'
       });
       setActiveShift(ref.id);
       addNotification('Turno Iniciado', 'Buen servicio.', 'success');
    } catch (e) {
       alert("Error iniciando turno");
    }
  };

  const endShift = () => {
    setActiveShift(null);
    alert("Turno finalizado. Novedades enviadas.");
  };

  const logRound = async (checkpoint: string) => {
    if (!user?.complexId) return;
    setScanning(true);
    
    setTimeout(async () => {
      const logData = {
        complexId: user.complexId,
        guardId: user.uid,
        checkpoint,
        method: 'QR',
        status: 'ok',
        scanTime: new Date().toISOString() // Local string for offline
      };

      if (isOffline) {
         setOfflineQueue(prev => [...prev, logData]);
         addNotification('Guardado Localmente', 'Se subirá cuando haya conexión.', 'warning');
      } else {
         await addDoc(collection(db, 'round_logs'), {
            ...logData,
            scanTime: serverTimestamp()
         });
         addNotification('Ronda Registrada', `Punto: ${checkpoint}`, 'success');
      }
      setScanning(false);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Operaciones de Vigilancia</h2>
          <p className="text-slate-500">Bitácora digital y control de rondas</p>
        </div>
        <div className="flex gap-4 items-center">
            {/* Offline Toggle Simulator */}
            <button 
               onClick={toggleOffline}
               className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${isOffline ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-green-600 border-green-200'}`}
            >
               {isOffline ? <WifiOff size={14}/> : <Wifi size={14}/>}
               {isOffline ? 'OFFLINE' : 'ONLINE'}
            </button>
            {offlineQueue.length > 0 && (
               <button onClick={syncData} className="flex items-center gap-2 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-bold animate-pulse">
                  <RefreshCw size={14} /> Sincronizar ({offlineQueue.length})
               </button>
            )}

           {!activeShift ? (
             <button onClick={startShift} className="bg-green-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-green-700 shadow-lg shadow-green-200 flex items-center gap-2">
                <LogIn size={20} /> Iniciar Turno
             </button>
           ) : (
             <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-green-700 bg-green-50 px-3 py-1 rounded-full animate-pulse">
                   Turno Activo
                </span>
                <button onClick={endShift} className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-700 text-sm">
                   Finalizar
                </button>
             </div>
           )}
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button 
          onClick={() => setActiveTab('access')}
          className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${activeTab === 'access' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white hover:border-blue-300'}`}
        >
           <Truck size={24} />
           <span className="font-bold text-sm">Visitas/Proveedores</span>
        </button>
        <button 
          onClick={() => setActiveTab('rounds')}
          className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${activeTab === 'rounds' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white hover:border-blue-300'}`}
        >
           <QrCode size={24} />
           <span className="font-bold text-sm">Control Rondas</span>
        </button>
        <button 
          onClick={() => setActiveTab('shift')}
          className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${activeTab === 'shift' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white hover:border-blue-300'}`}
        >
           <ClipboardCheck size={24} />
           <span className="font-bold text-sm">Bitácora / Minuta</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 min-h-[400px] p-6">
         
         {activeTab === 'rounds' && (
            <div className="max-w-md mx-auto text-center space-y-8">
               {isOffline && (
                  <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg text-sm mb-4">
                     Estás en modo sin conexión. Los registros se guardarán en tu dispositivo.
                  </div>
               )}

               <div className="w-full aspect-square bg-gray-900 rounded-2xl flex items-center justify-center relative overflow-hidden">
                  {scanning ? (
                    <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                       <p className="text-white font-mono text-xl font-bold animate-pulse">ESCANEANDO...</p>
                    </div>
                  ) : (
                    <Camera size={64} className="text-gray-600" />
                  )}
                  <div className="absolute inset-0 border-2 border-white/30 m-8 rounded-lg"></div>
               </div>
               
               <p className="text-gray-500">Escanea el código QR ubicado en el punto de control</p>
               
               <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => logRound('Piscina')} className="py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                     <MapPin size={16} /> Piscina
                  </button>
                  <button onClick={() => logRound('Parqueadero')} className="py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                     <MapPin size={16} /> Parqueadero
                  </button>
                  <button onClick={() => logRound('Torre A')} className="py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                     <MapPin size={16} /> Torre A
                  </button>
                  <button onClick={() => logRound('Lobby')} className="py-3 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center justify-center gap-2">
                     <MapPin size={16} /> Lobby
                  </button>
               </div>
            </div>
         )}

         {activeTab === 'access' && (
            <div>
               <h3 className="font-bold text-lg mb-4">Registro de Ingreso</h3>
               <form className="space-y-4 max-w-lg">
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tipo</label>
                        <select className="w-full px-3 py-2 border rounded-lg bg-white">
                           <option>Visitante</option>
                           <option>Domicilio</option>
                           <option>Contratista</option>
                        </select>
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Placa / Cédula</label>
                        <input type="text" className="w-full px-3 py-2 border rounded-lg" placeholder="ABC-123" />
                     </div>
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Destino (Apto)</label>
                      <input type="text" className="w-full px-3 py-2 border rounded-lg" placeholder="Torre 1 - 202" />
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Observación</label>
                      <textarea className="w-full px-3 py-2 border rounded-lg" rows={2}></textarea>
                  </div>
                  <button type="button" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700">
                     Registrar Ingreso
                  </button>
               </form>
            </div>
         )}
         
         {activeTab === 'shift' && (
             <div>
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                   <History size={20} /> Historial de Minuta
                </h3>
                <div className="space-y-4">
                   {offlineQueue.length > 0 && (
                      <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                         <p className="font-bold text-yellow-800">Registros Pendientes de Subida: {offlineQueue.length}</p>
                         <p className="text-xs text-yellow-600">Conéctate a internet para sincronizar.</p>
                      </div>
                   )}
                   {[1,2,3].map(i => (
                      <div key={i} className="flex gap-4 p-4 border rounded-lg bg-gray-50">
                         <div className="text-center min-w-[60px]">
                            <p className="text-xl font-bold text-gray-700">10:{30 + i}</p>
                            <p className="text-xs text-gray-500">AM</p>
                         </div>
                         <div className="border-l-2 border-gray-300 pl-4">
                            <p className="font-bold text-gray-900">Novedad de Mantenimiento</p>
                            <p className="text-sm text-gray-600">Se reporta ascensor torre B con ruidos extraños. Se notifica a administración.</p>
                            <p className="text-xs text-gray-400 mt-2">Registrado por: Juan Perez</p>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
         )}
      </div>
    </div>
  );
};
