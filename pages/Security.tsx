import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, addDoc, query, where, orderBy, limit, onSnapshot, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { SecurityAlert } from '../types';
import { ShieldAlert, Eye, Radio, Activity, Lock, Unlock, AlertTriangle, MapPin, CheckCircle, Video, Camera, X } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';

const ResidentSecurity = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [panicActive, setPanicActive] = useState(false);
  const [countDown, setCountDown] = useState(0);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const activatePanic = async (type: 'panic' | 'medical' | 'fire') => {
    if (!user?.complexId) return;
    try {
      await addDoc(collection(db, 'security_alerts'), {
        complexId: user.complexId,
        type,
        userId: user.uid,
        userName: user.displayName,
        unit: `${user.tower || ''} ${user.apartment || ''}`,
        status: 'active',
        createdAt: serverTimestamp()
      });
      setPanicActive(true);
      setCountDown(5); // Simulation of signal sending
    } catch (error) {
      console.error("Error sending alert:", error);
      alert("Error al enviar alerta. Llame al número de emergencia.");
    }
  };

  useEffect(() => {
    if (panicActive && countDown > 0) {
      const timer = setTimeout(() => setCountDown(countDown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countDown === 0 && panicActive) {
      setTimeout(() => setPanicActive(false), 3000); // Reset UI
    }
  }, [panicActive, countDown]);

  // Handle Camera for Face ID Registration
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isFaceModalOpen) {
       navigator.mediaDevices.getUserMedia({ video: true })
         .then(s => {
            stream = s;
            if (videoRef.current) videoRef.current.srcObject = s;
         })
         .catch(err => alert("No se pudo acceder a la cámara."));
    }
    return () => {
       if (stream) stream.getTracks().forEach(t => t.stop());
    };
  }, [isFaceModalOpen]);

  const captureFace = () => {
     setIsCapturing(true);
     // Simulate processing delay
     setTimeout(() => {
        setIsCapturing(false);
        setIsFaceModalOpen(false);
        addNotification("Biometría Registrada", "Tu rostro ha sido registrado exitosamente para FastPass.", "success");
     }, 2000);
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-900">Centro de Seguridad Personal</h2>
        <p className="text-slate-500">Acceso rápido a emergencias y control</p>
      </div>

      <div className="bg-red-50 border border-red-100 rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-sm">
        <button
          onClick={() => activatePanic('panic')}
          className={`w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-200 shadow-xl ${
            panicActive 
              ? 'bg-red-600 scale-95 shadow-inner' 
              : 'bg-gradient-to-br from-red-500 to-red-700 hover:scale-105 hover:shadow-red-500/50'
          }`}
        >
          <ShieldAlert size={64} className="text-white mb-2" />
          <span className="text-white font-bold text-xl uppercase tracking-wider">
            {panicActive ? (countDown > 0 ? `ENVIANDO ${countDown}...` : '¡ENVIADA!') : 'S.O.S'}
          </span>
        </button>
        <p className="mt-6 text-red-800 font-medium max-w-xs">
          Presione solo en caso de emergencia real. Esto notificará a la portería y administración inmediatamente.
        </p>
        
        <div className="grid grid-cols-2 gap-4 mt-6 w-full max-w-sm">
          <button onClick={() => activatePanic('medical')} className="flex items-center justify-center gap-2 bg-white border border-red-200 text-red-700 py-3 rounded-xl hover:bg-red-50 font-medium">
            <Activity size={18} /> Médica
          </button>
          <button onClick={() => activatePanic('fire')} className="flex items-center justify-center gap-2 bg-white border-red-200 text-red-700 py-3 rounded-xl hover:bg-red-50 font-medium">
            <AlertTriangle size={18} /> Incendio
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Access Controls */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Lock size={20} className="text-blue-500" /> Accesos Rápidos (FastPass)
          </h3>
          <div className="space-y-3">
             <div className="p-3 bg-slate-50 rounded-lg flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                    <Eye size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">FaceID</p>
                    <p className="text-xs text-gray-500">Biometría Facial</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsFaceModalOpen(true)}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded-lg font-bold hover:bg-blue-700"
                >
                  Registrar
                </button>
             </div>
             
             <button className="w-full py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-blue-500 hover:text-blue-600 transition-colors">
                + Generar Llave Virtual (QR)
             </button>
          </div>
        </div>

        {/* Recent Logs */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
           <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Activity size={20} className="text-purple-500" /> Mis Accesos Recientes
          </h3>
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-start gap-3 pb-3 border-b border-gray-50 last:border-0">
                <div className="mt-1 w-2 h-2 rounded-full bg-green-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Entrada Peatonal</p>
                  <p className="text-xs text-gray-500">Hoy, 08:3{i} AM • FaceID</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FaceID Modal */}
      {isFaceModalOpen && (
         <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden relative">
               <button onClick={() => setIsFaceModalOpen(false)} className="absolute top-4 right-4 text-white z-10 bg-black/20 rounded-full p-1"><X size={24}/></button>
               <div className="aspect-[3/4] bg-black relative">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover"></video>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                     <div className="w-48 h-64 border-2 border-white/50 rounded-full"></div>
                  </div>
                  <div className="absolute bottom-6 left-0 right-0 flex justify-center">
                     <button 
                        onClick={captureFace}
                        disabled={isCapturing}
                        className="w-16 h-16 bg-white rounded-full border-4 border-gray-300 flex items-center justify-center hover:scale-105 transition-transform"
                     >
                        {isCapturing ? <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div> : <Camera size={24} className="text-gray-800"/>}
                     </button>
                  </div>
               </div>
               <div className="p-4 text-center">
                  <h3 className="font-bold text-lg">Registro Facial</h3>
                  <p className="text-sm text-gray-500">Asegúrate de tener buena iluminación y mirar al frente.</p>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

const AdminSecurityMonitor = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [activeCamera, setActiveCamera] = useState(1);

  useEffect(() => {
    if (!user?.complexId) return;

    const q = query(
      collection(db, 'security_alerts'),
      where('complexId', '==', user.complexId),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newAlerts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SecurityAlert));
      setAlerts(newAlerts);
    });

    return () => unsubscribe();
  }, [user]);

  const resolveAlert = async (id: string) => {
    try {
      await updateDoc(doc(db, 'security_alerts', id), {
        status: 'resolved',
        resolvedBy: user?.displayName
      });
    } catch (error) {
      console.error("Error resolving alert:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Centro de Monitoreo</h2>
          <p className="text-slate-500">Supervisión en tiempo real</p>
        </div>
        <div className="flex gap-2">
           <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold animate-pulse flex items-center gap-2">
             <div className="w-2 h-2 bg-red-600 rounded-full"></div> EN VIVO
           </span>
        </div>
      </div>

      {/* Camera Grid Simulation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden relative aspect-video shadow-lg">
          {/* Main Camera Feed Placeholder */}
          <div className="absolute inset-0 flex items-center justify-center text-gray-600 bg-gray-900">
             <div className="text-center">
                <Video size={48} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm font-mono">CÁMARA {activeCamera} - ENTRADA PRINCIPAL</p>
                <p className="text-xs text-gray-500 mt-1">LPR ACTIVO: PLACA DETECTADA [ABC-123]</p>
             </div>
          </div>
          <div className="absolute top-4 left-4 bg-black/50 text-white text-xs px-2 py-1 rounded font-mono">
            REC • {new Date().toLocaleTimeString()}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 h-full">
            {[1, 2, 3, 4].map((cam) => (
              <div 
                key={cam} 
                onClick={() => setActiveCamera(cam)}
                className={`bg-gray-800 rounded-lg aspect-video relative cursor-pointer border-2 ${activeCamera === cam ? 'border-blue-500' : 'border-transparent'}`}
              >
                 <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs text-gray-500 font-mono">CAM {cam}</span>
                 </div>
              </div>
            ))}
          </div>
          
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex-1">
             <h3 className="font-bold text-gray-800 mb-3 text-sm flex items-center gap-2">
                <MapPin size={16} /> Control de Rondas (NFC/QR)
             </h3>
             <div className="space-y-3">
                <div className="flex items-center justify-between text-xs p-2 bg-green-50 rounded border border-green-100">
                   <span>Zona Piscina</span>
                   <span className="font-mono text-green-700">10:45 AM</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 bg-green-50 rounded border border-green-100">
                   <span>Parqueadero S1</span>
                   <span className="font-mono text-green-700">10:30 AM</span>
                </div>
                <div className="flex items-center justify-between text-xs p-2 bg-gray-50 rounded border border-gray-200 text-gray-400">
                   <span>Torre B - Hall</span>
                   <span className="font-mono">Pendiente</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Alerts Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-red-500" size={20} />
            Alertas de Seguridad
          </h3>
        </div>
        <div className="divide-y divide-gray-100">
          {alerts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Sin alertas activas</div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className={`p-4 flex items-center justify-between ${alert.status === 'active' ? 'bg-red-50' : 'bg-white'}`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-full ${alert.type === 'panic' ? 'bg-red-200 text-red-700' : 'bg-orange-200 text-orange-700'}`}>
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-sm uppercase">
                      {alert.type === 'panic' ? 'Botón de Pánico' : alert.type}
                    </p>
                    <p className="text-sm text-gray-600">
                      {alert.userName} - {alert.unit}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {alert.createdAt?.seconds ? new Date(alert.createdAt.seconds * 1000).toLocaleString() : 'Justo ahora'}
                    </p>
                  </div>
                </div>
                
                {alert.status === 'active' ? (
                  <button 
                    onClick={() => resolveAlert(alert.id)}
                    className="px-4 py-2 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
                  >
                    <CheckCircle size={14} /> ATENDER
                  </button>
                ) : (
                  <span className="px-3 py-1 bg-gray-100 text-gray-500 text-xs rounded-full font-medium">
                    Atendido por {alert.resolvedBy}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const SecurityPage = () => {
  const { user } = useAuth();
  if (user?.role === 'resident') return <ResidentSecurity />;
  return <AdminSecurityMonitor />;
};
