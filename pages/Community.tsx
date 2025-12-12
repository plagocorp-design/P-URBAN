import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, addDoc, query, where, getDocs, serverTimestamp, updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { PQRS, Poll } from '../types';
import { MessageSquare, Plus, Send, ChevronRight, CheckCircle, Clock, AlertCircle, Activity, BarChart2 } from 'lucide-react';

export const CommunityPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'pqrs' | 'polls'>('pqrs');
  
  // PQRS State
  const [pqrsList, setPqrsList] = useState<PQRS[]>([]);
  const [isPQRSModalOpen, setIsPQRSModalOpen] = useState(false);
  const [pqrsForm, setPqrsForm] = useState({ type: 'petition', subject: '', description: '' });

  // Polls State
  const [polls, setPolls] = useState<Poll[]>([]);

  const fetchPQRS = async () => {
    if (!user?.complexId) return;
    try {
      const colRef = collection(db, 'pqrs');
      let q = user.role === 'admin' || user.role === 'superadmin' 
        ? query(colRef, where('complexId', '==', user.complexId))
        : query(colRef, where('complexId', '==', user.complexId), where('userId', '==', user.uid));

      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PQRS));
      data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPqrsList(data);
    } catch (error) { console.error(error); }
  };

  const fetchPolls = async () => {
    if (!user?.complexId) return;
    try {
      const q = query(collection(db, 'polls'), where('complexId', '==', user.complexId));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Poll));
      setPolls(data);
    } catch (error) { console.error(error); }
  };

  useEffect(() => {
    if (activeTab === 'pqrs') fetchPQRS();
    else fetchPolls();
  }, [user, activeTab]);

  const handlePQRSSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.complexId) return;
    try {
      await addDoc(collection(db, 'pqrs'), {
        ...pqrsForm,
        complexId: user.complexId,
        userId: user.uid,
        status: 'open',
        createdAt: serverTimestamp(),
        responses: []
      });
      setIsPQRSModalOpen(false);
      setPqrsForm({ type: 'petition', subject: '', description: '' });
      fetchPQRS();
    } catch (error) { alert("Error al enviar solicitud."); }
  };

  const handleVote = async (pollId: string, optionId: string) => {
    if (!user) return;
    // Check if user already voted in this poll locally first
    const poll = polls.find(p => p.id === pollId);
    if (!poll) return;
    
    const hasVoted = poll.options.some(opt => opt.votes.includes(user.uid));
    if (hasVoted) {
      alert("Ya has votado en esta encuesta.");
      return;
    }

    try {
      // In Firestore, we would need to find the index of the option to update.
      // For simplicity in this demo, we assume we fetch, modify, update whole array.
      // A production app should use a transaction or arrayUnion on specific path.
      const updatedOptions = poll.options.map(opt => {
        if (opt.id === optionId) {
          return { ...opt, votes: [...opt.votes, user.uid] };
        }
        return opt;
      });

      await updateDoc(doc(db, 'polls', pollId), { options: updatedOptions });
      fetchPolls();
    } catch (error) { console.error("Error voting:", error); }
  };

  // --- Render Helpers ---

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'petition': return 'Petición';
      case 'complaint': return 'Queja';
      case 'claim': return 'Reclamo';
      case 'suggestion': return 'Sugerencia';
      default: return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded flex items-center gap-1"><Clock size={12}/> Abierto</span>;
      case 'in_progress': return <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-bold rounded flex items-center gap-1"><Activity size={12}/> En Proceso</span>;
      case 'closed': return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-bold rounded flex items-center gap-1"><CheckCircle size={12}/> Cerrado</span>;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Comunidad</h2>
          <p className="text-slate-500">Participación y solicitudes</p>
        </div>
        <div className="flex bg-white p-1 rounded-lg border border-gray-200">
           <button 
             onClick={() => setActiveTab('pqrs')}
             className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'pqrs' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
           >
             PQRS
           </button>
           <button 
             onClick={() => setActiveTab('polls')}
             className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'polls' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
           >
             Votaciones
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          
          {/* PQRS VIEW */}
          {activeTab === 'pqrs' && (
            <>
              <div className="flex justify-end">
                <button onClick={() => setIsPQRSModalOpen(true)} className="text-sm bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
                  <Plus size={16} /> Nueva PQRS
                </button>
              </div>
              {pqrsList.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
                  <MessageSquare size={48} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-gray-500">No hay solicitudes registradas.</p>
                </div>
              ) : (
                pqrsList.map(item => (
                  <div key={item.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-gray-500 uppercase">{getTypeLabel(item.type)}</span>
                        <span className="text-xs text-gray-400">• {item.createdAt?.seconds ? new Date(item.createdAt.seconds * 1000).toLocaleDateString() : 'Pendiente'}</span>
                      </div>
                      {getStatusBadge(item.status)}
                    </div>
                    <h3 className="font-bold text-slate-900">{item.subject}</h3>
                    <p className="text-gray-600 text-sm mt-1 mb-3">{item.description}</p>
                    <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-xs text-gray-400">
                       <span>ID: {item.id.slice(0,8)}</span>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {/* POLLS VIEW */}
          {activeTab === 'polls' && (
             <div className="space-y-6">
                {polls.length === 0 ? (
                   <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
                      <BarChart2 size={48} className="mx-auto text-gray-300 mb-2" />
                      <p className="text-gray-500">No hay votaciones activas.</p>
                   </div>
                ) : polls.map(poll => {
                   const totalVotes = poll.options.reduce((acc, curr) => acc + curr.votes.length, 0);
                   const userVoted = poll.options.some(opt => opt.votes.includes(user?.uid || ''));

                   return (
                     <div key={poll.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <div className="flex justify-between mb-4">
                           <h3 className="font-bold text-lg text-slate-900">{poll.question}</h3>
                           <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded font-bold uppercase">{poll.status}</span>
                        </div>
                        
                        <div className="space-y-3">
                           {poll.options.map(opt => {
                              const percentage = totalVotes === 0 ? 0 : Math.round((opt.votes.length / totalVotes) * 100);
                              const isSelected = opt.votes.includes(user?.uid || '');
                              
                              return (
                                 <div key={opt.id} className="relative">
                                    <button 
                                      disabled={userVoted}
                                      onClick={() => handleVote(poll.id, opt.id)}
                                      className={`w-full text-left p-3 rounded-lg border-2 transition-all relative z-10 flex justify-between items-center
                                        ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-100 hover:border-blue-200 bg-white'}
                                        ${userVoted ? 'cursor-default' : 'cursor-pointer'}
                                      `}
                                    >
                                       <span className={`font-medium ${isSelected ? 'text-blue-700' : 'text-gray-700'}`}>{opt.text}</span>
                                       {userVoted && <span className="font-bold text-gray-500">{percentage}%</span>}
                                    </button>
                                    {/* Progress Bar Background */}
                                    {userVoted && (
                                       <div 
                                          className="absolute top-0 left-0 h-full bg-blue-100/50 rounded-lg z-0 transition-all duration-500"
                                          style={{ width: `${percentage}%` }}
                                       />
                                    )}
                                 </div>
                              )
                           })}
                        </div>
                        <div className="mt-4 text-xs text-gray-400 text-right">
                           Total votos: {totalVotes} • {userVoted ? 'Ya votaste' : 'Tu voto es anónimo'}
                        </div>
                     </div>
                   );
                })}
             </div>
          )}

        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200">
             <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <AlertCircle size={18} className="text-orange-500" /> Avisos
             </h3>
             <ul className="space-y-3 text-sm text-gray-600">
                <li className="pb-3 border-b border-gray-100">
                   <span className="font-bold block text-gray-800">Asamblea General</span>
                   Sábado 25 de Octubre. 6:00 PM
                </li>
             </ul>
          </div>
        </div>
      </div>

      {/* PQRS Modal */}
      {isPQRSModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold text-slate-900">Nueva Solicitud</h3>
            </div>
            <form onSubmit={handlePQRSSubmit} className="p-6 space-y-4">
               {/* Form Fields simplified for brevity */}
               <input 
                 className="w-full px-3 py-2 border rounded-lg" 
                 placeholder="Asunto"
                 value={pqrsForm.subject}
                 onChange={e => setPqrsForm({...pqrsForm, subject: e.target.value})} 
               />
               <textarea 
                 className="w-full px-3 py-2 border rounded-lg" 
                 placeholder="Descripción"
                 value={pqrsForm.description}
                 onChange={e => setPqrsForm({...pqrsForm, description: e.target.value})} 
               />
               <div className="flex justify-end gap-2">
                 <button type="button" onClick={() => setIsPQRSModalOpen(false)} className="px-4 py-2 text-gray-600">Cancelar</button>
                 <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Enviar</button>
               </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
