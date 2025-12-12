import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { 
  Menu, X, Home, Users, Map, Calendar, Package, 
  Car, Bell, Settings, LogOut, User as UserIcon,
  ShieldAlert, FileText, MessageSquare, PieChart,
  Radio, Bot, Key, FileBarChart, ShoppingBag, Wifi, FolderOpen, PawPrint, HelpCircle
} from 'lucide-react';
import { Role } from '../types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: PieChart, roles: ['superadmin', 'admin', 'instructor', 'portero', 'resident'] },
  { label: 'Seguridad', path: '/security', icon: ShieldAlert, roles: ['admin', 'portero', 'resident'] },
  { label: 'Control Acceso', path: '/access', icon: Key, roles: ['admin', 'resident'] },
  { label: 'Parqueaderos', path: '/parking', icon: Car, roles: ['admin', 'portero', 'resident'] },
  { label: 'Paquetería', path: '/packages', icon: Package, roles: ['admin', 'portero', 'resident'] },
  { label: 'Comunidad', path: '/community', icon: MessageSquare, roles: ['admin', 'resident'] },
  { label: 'Objetos Perdidos', path: '/lost-found', icon: HelpCircle, roles: ['admin', 'portero', 'resident'] }, // Added
  { label: 'Mascotas', path: '/pets', icon: PawPrint, roles: ['admin', 'portero', 'resident'] }, // Added
  { label: 'Documentos', path: '/documents', icon: FolderOpen, roles: ['admin', 'resident'] },
  { label: 'Marketplace', path: '/marketplace', icon: ShoppingBag, roles: ['admin', 'resident'] },
  { label: 'Contabilidad', path: '/accounting', icon: FileText, roles: ['admin', 'resident'] },
  { label: 'Reportes', path: '/reports', icon: FileBarChart, roles: ['superadmin', 'admin'] },
  { label: 'Control IoT', path: '/iot', icon: Wifi, roles: ['superadmin', 'admin'] },
  { label: 'Citofonía', path: '/intercom', icon: Radio, roles: ['admin', 'portero', 'resident'] },
  { label: 'Usuarios', path: '/users', icon: Users, roles: ['superadmin', 'admin'] },
  { label: 'Zonas Comunes', path: '/zones', icon: Map, roles: ['superadmin', 'admin', 'instructor', 'resident'] },
  { label: 'Reservas', path: '/reservations', icon: Calendar, roles: ['admin', 'instructor', 'resident'] },
  { label: 'Portería', path: '/porteria', icon: Users, roles: ['admin', 'portero', 'resident'] },
  { label: 'Noticias', path: '/news', icon: Bell, roles: ['admin', 'resident'] },
  { label: 'Configuración', path: '/settings', icon: Settings, roles: ['superadmin', 'admin'] },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotification();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiChat, setAiChat] = useState<{sender: 'user'|'bot', text: string}[]>([
     {sender: 'bot', text: 'Hola, soy tu Asistente P-Urban. ¿En qué puedo ayudarte hoy con tus pagos, reservas o seguridad?'}
  ]);

  if (!user) return <>{children}</>;

  const filteredNavItems = NAV_ITEMS.filter(item => item.roles.includes(user.role));

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiMessage.trim()) return;
    
    setAiChat(prev => [...prev, {sender: 'user', text: aiMessage}]);
    const userMsg = aiMessage.toLowerCase();
    setAiMessage('');

    // Simulate AI Response with "RAG" context simulation
    setTimeout(() => {
       let response = "No estoy seguro de entender. ¿Podrías reformular?";
       
       if (userMsg.includes('pago') || userMsg.includes('debo') || userMsg.includes('factura')) {
          response = "Consultando base de datos financiera... Tienes una factura pendiente de $150.000 COP que vence el 5 de Octubre.";
       } else if (userMsg.includes('reserva') || userMsg.includes('piscina') || userMsg.includes('bbq')) {
          response = "La zona BBQ está disponible este sábado. ¿Deseas que te lleve a la página de reservas?";
       } else if (userMsg.includes('paquete') || userMsg.includes('correspondencia')) {
          response = "No tienes paquetes pendientes por recoger en este momento.";
       } else if (userMsg.includes('seguridad') || userMsg.includes('emergencia')) {
          response = "Si tienes una emergencia, por favor usa el botón de pánico en la sección de Seguridad o llama al 123.";
       } else if (userMsg.includes('hola')) {
          response = `¡Hola ${user.displayName}! ¿Cómo puedo ayudarte hoy en tu conjunto?`;
       }
       
       setAiChat(prev => [...prev, {sender: 'bot', text: response}]);
    }, 1000);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-xl relative overflow-hidden">
          <span className="relative z-10">P</span>
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-700 to-cyan-500 opacity-50"></div>
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">P-Urban</h1>
          <p className="text-xs text-slate-400">Gestión Inteligente</p>
        </div>
      </div>

      <div className="px-4 mb-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Menú Principal</p>
      </div>

      <nav className="flex-1 px-3 space-y-1 py-2 overflow-y-auto custom-scrollbar">
        {filteredNavItems.map((item) => (
          <a
            key={item.path}
            href={`#${item.path}`}
            className="flex items-center gap-3 px-3 py-2.5 text-slate-300 hover:bg-slate-800 hover:text-white rounded-lg transition-all group"
            onClick={() => setSidebarOpen(false)}
          >
            <item.icon size={20} className="group-hover:text-blue-400 transition-colors" />
            <span className="font-medium text-sm">{item.label}</span>
          </a>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 bg-slate-900/50">
        <a href="#/profile" className="flex items-center gap-3 px-2 py-2 mb-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors group cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-xs font-bold shadow-md">
            {user.displayName?.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate text-white group-hover:text-blue-200">{user.displayName}</p>
            <p className="text-xs text-slate-400 truncate capitalize">{user.role}</p>
          </div>
        </a>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-colors border border-red-500/20 hover:border-red-500/50"
        >
          <LogOut size={14} />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 transform transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 h-16 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 rounded-md hover:bg-gray-100 lg:hidden text-slate-600"
          >
            <Menu size={24} />
          </button>
          
          <div className="flex items-center gap-4 ml-auto">
            
            {/* Notifications Bell */}
            <div className="relative">
              <button 
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="p-2 text-slate-500 hover:bg-gray-100 rounded-full relative"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                )}
              </button>
              
              {isNotifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                   <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <span className="font-bold text-sm text-gray-700">Notificaciones</span>
                      <span className="text-xs text-blue-600 cursor-pointer">Marcar leídas</span>
                   </div>
                   <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-gray-400 text-sm">Sin notificaciones</div>
                      ) : notifications.map(n => (
                        <div key={n.id} onClick={() => markAsRead(n.id)} className={`p-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${n.read ? 'opacity-60' : 'bg-blue-50/30'}`}>
                           <p className="font-bold text-xs text-gray-800 mb-1">{n.title}</p>
                           <p className="text-xs text-gray-600">{n.message}</p>
                           <p className="text-[10px] text-gray-400 mt-1">{n.createdAt.toLocaleTimeString()}</p>
                        </div>
                      ))}
                   </div>
                </div>
              )}
            </div>

            <div className="hidden sm:block text-right">
                <p className="text-sm font-semibold text-slate-900">{user.displayName}</p>
                <p className="text-xs text-slate-500 capitalize">{user.role}</p>
             </div>
             
             {/* AI Assistant FAB */}
             <button 
                onClick={() => setIsAIOpen(true)}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-lg hover:shadow-blue-500/30 transition-all hover:scale-105" 
                title="Asistente Virtual IA"
             >
                <Bot size={20} />
             </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* AI Assistant Modal */}
      {isAIOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
           <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2">
                 <Bot size={20} />
                 <span className="font-bold">Asistente P-Urban</span>
              </div>
              <button onClick={() => setIsAIOpen(false)} className="hover:bg-white/20 p-1 rounded"><X size={16}/></button>
           </div>
           <div className="h-80 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {aiChat.map((msg, i) => (
                 <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.sender === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-700 rounded-tl-none'}`}>
                       {msg.text}
                    </div>
                 </div>
              ))}
           </div>
           <form onSubmit={handleAiSubmit} className="p-3 bg-white border-t border-gray-100 flex gap-2">
              <input 
                 value={aiMessage}
                 onChange={e => setAiMessage(e.target.value)}
                 className="flex-1 px-3 py-2 bg-gray-100 rounded-lg text-sm outline-none focus:ring-1 focus:ring-blue-500"
                 placeholder="Pregunta sobre pagos, reservas..."
              />
              <button type="submit" className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"><MessageSquare size={16}/></button>
           </form>
        </div>
      )}
    </div>
  );
};
