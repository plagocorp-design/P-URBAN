import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, limit } from 'firebase/firestore';
import { ChatMessage } from '../types';
import { Phone, Video, Mic, Search, Send, User } from 'lucide-react';

export const IntercomPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'directory' | 'chat'>('chat');
  
  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Directory State (Simulated)
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user?.complexId) return;

    // Listen to messages
    const q = query(
      collection(db, 'chat_messages'),
      where('complexId', '==', user.complexId),
      orderBy('createdAt', 'asc'),
      limit(50) // Last 50 messages
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
      setMessages(msgs);
      scrollToBottom();
    });

    return () => unsubscribe();
  }, [user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user?.complexId) return;

    try {
      await addDoc(collection(db, 'chat_messages'), {
        complexId: user.complexId,
        senderId: user.uid,
        senderName: user.displayName,
        senderRole: user.role,
        text: newMessage,
        createdAt: serverTimestamp(),
        channel: 'general'
      });
      setNewMessage('');
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  // Simulated Directory Data
  const directory = [
    { id: '1', name: 'Portería Principal', role: 'portero', status: 'online' },
    { id: '2', name: 'Administración', role: 'admin', status: 'offline' },
    { id: '3', name: 'Torre 1 - 101', role: 'resident', status: 'online' },
    { id: '4', name: 'Torre 1 - 102', role: 'resident', status: 'online' },
  ];

  const filteredDirectory = directory.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col md:flex-row gap-6">
      
      {/* Sidebar / Tabs */}
      <div className="w-full md:w-80 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-100">
           <h2 className="font-bold text-slate-900 mb-4">Comunicación</h2>
           <div className="flex bg-gray-100 p-1 rounded-lg">
             <button 
               onClick={() => setActiveTab('directory')}
               className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'directory' ? 'bg-white shadow-sm text-slate-900' : 'text-gray-500'}`}
             >
               Directorio
             </button>
             <button 
               onClick={() => setActiveTab('chat')}
               className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'chat' ? 'bg-white shadow-sm text-slate-900' : 'text-gray-500'}`}
             >
               Chat General
             </button>
           </div>
        </div>

        {/* Directory List */}
        {activeTab === 'directory' && (
          <div className="flex-1 overflow-y-auto p-2">
            <div className="px-2 mb-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Buscar..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-lg text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            {filteredDirectory.map(contact => (
              <div key={contact.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer group">
                 <div className="flex items-center gap-3">
                    <div className="relative">
                       <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
                          <User size={20} />
                       </div>
                       <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${contact.status === 'online' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                    </div>
                    <div>
                       <p className="font-medium text-sm text-slate-900">{contact.name}</p>
                       <p className="text-xs text-slate-500 capitalize">{contact.role}</p>
                    </div>
                 </div>
                 <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-2 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200" title="Llamada de voz">
                       <Phone size={14} />
                    </button>
                    <button className="p-2 bg-purple-100 text-purple-600 rounded-full hover:bg-purple-200" title="Videollamada">
                       <Video size={14} />
                    </button>
                 </div>
              </div>
            ))}
          </div>
        )}

        {/* Active Chats List (Stub) */}
        {activeTab === 'chat' && (
           <div className="flex-1 p-4 text-center text-gray-500 text-sm">
             <p>Chat general del conjunto.</p>
             <p className="mt-2 text-xs">Todos los residentes y administrativos pueden ver estos mensajes.</p>
           </div>
        )}
      </div>

      {/* Main Chat Area */}
      {activeTab === 'chat' ? (
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">#</div>
                <div>
                   <h3 className="font-bold text-slate-900">Canal General</h3>
                   <p className="text-xs text-slate-500">Comunidad P-Urban</p>
                </div>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
             {messages.map(msg => {
               const isMe = msg.senderId === user?.uid;
               return (
                 <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">
                       {msg.senderName.charAt(0)}
                    </div>
                    <div className={`max-w-[70%] rounded-2xl p-3 text-sm ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 rounded-tl-none'}`}>
                       {!isMe && <p className="text-xs font-bold text-gray-900 mb-1">{msg.senderName} <span className="opacity-50 font-normal capitalize">({msg.senderRole})</span></p>}
                       <p>{msg.text}</p>
                       <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>
                          {msg.createdAt?.seconds ? new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '...'}
                       </p>
                    </div>
                 </div>
               )
             })}
             <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100 flex gap-2">
             <button type="button" className="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors">
                <Mic size={20} />
             </button>
             <input 
               type="text" 
               className="flex-1 bg-gray-100 border-0 rounded-full px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
               placeholder="Escribe un mensaje..."
               value={newMessage}
               onChange={e => setNewMessage(e.target.value)}
             />
             <button type="submit" disabled={!newMessage.trim()} className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                <Send size={20} />
             </button>
          </form>
        </div>
      ) : (
        /* Video Call Placeholder */
        <div className="flex-1 bg-slate-900 rounded-xl flex items-center justify-center flex-col text-white">
           <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-4 animate-pulse">
              <Phone size={32} />
           </div>
           <h3 className="text-xl font-bold">Selecciona un contacto</h3>
           <p className="text-slate-400">Inicia una llamada de voz o video</p>
        </div>
      )}

    </div>
  );
};
