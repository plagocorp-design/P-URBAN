import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, updateDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { Invoice } from '../types';
import { FileText, Download, TrendingUp, DollarSign, CreditCard, CheckCircle, AlertCircle, Calendar, Send, Printer } from 'lucide-react';

const AdminAccountingView = ({ invoices, fetchInvoices }: { invoices: Invoice[], fetchInvoices: () => void }) => {
   const { addNotification } = useNotification();
   const [generating, setGenerating] = useState(false);

   const generateMonthlyInvoices = async () => {
      setGenerating(true);
      // Simulate bulk generation logic
      setTimeout(async () => {
         // In a real app, this would iterate over all active units and create invoice docs
         addNotification('Facturación Generada', 'Se han creado 150 facturas para el periodo actual.', 'success');
         setGenerating(false);
         // Mock refresh
         fetchInvoices(); 
      }, 2000);
   };

   const sendWhatsAppReminder = (invoice: Invoice) => {
      const message = `Hola, te recordamos que tu factura de ${invoice.period} por valor de $${invoice.amount.toLocaleString()} presenta mora. Paga aquí: https://p-urban.app/pay/${invoice.id}`;
      const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
   };

   return (
      <div className="space-y-6">
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
               <h3 className="text-gray-500 text-sm font-medium">Recaudo del Mes</h3>
               <p className="text-2xl font-bold text-slate-900 mt-2">$ 45.000.000</p>
               <div className="mt-2 text-green-600 text-sm font-medium flex items-center gap-1"><TrendingUp size={16}/> +12% vs mes anterior</div>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
               <h3 className="text-gray-500 text-sm font-medium">Cartera Vencida</h3>
               <p className="text-2xl font-bold text-red-600 mt-2">$ 8.500.000</p>
               <div className="mt-2 text-red-600 text-sm font-medium flex items-center gap-1"><AlertCircle size={16}/> 15% de morosidad</div>
            </div>
            <div className="bg-blue-600 p-6 rounded-xl shadow-sm text-white flex flex-col justify-between">
               <h3 className="font-bold">Acciones Rápidas</h3>
               <button 
                  onClick={generateMonthlyInvoices} 
                  disabled={generating}
                  className="mt-4 bg-white/20 hover:bg-white/30 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
               >
                  {generating ? 'Procesando...' : <><Printer size={18}/> Generar Facturación</>}
               </button>
            </div>
         </div>

         <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
               <h3 className="font-bold text-slate-800">Control de Facturación</h3>
            </div>
            <div className="overflow-x-auto">
               <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
                     <tr>
                        <th className="px-6 py-4">Unidad / Residente</th>
                        <th className="px-6 py-4">Periodo</th>
                        <th className="px-6 py-4">Valor</th>
                        <th className="px-6 py-4">Estado</th>
                        <th className="px-6 py-4 text-right">Cobranza</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                     {invoices.map(inv => (
                        <tr key={inv.id} className="hover:bg-gray-50">
                           <td className="px-6 py-4">
                              <p className="font-bold text-slate-900">{inv.userUnit || 'Torre A - 101'}</p>
                              <p className="text-xs text-gray-500">{inv.userName || 'Usuario Demo'}</p>
                           </td>
                           <td className="px-6 py-4">{inv.period}</td>
                           <td className="px-6 py-4 font-mono">$ {inv.amount.toLocaleString()}</td>
                           <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${inv.status === 'paid' ? 'bg-green-100 text-green-700' : inv.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                 {inv.status === 'paid' ? 'Pagado' : inv.status === 'overdue' ? 'Mora' : 'Pendiente'}
                              </span>
                           </td>
                           <td className="px-6 py-4 text-right">
                              {inv.status !== 'paid' && (
                                 <button onClick={() => sendWhatsAppReminder(inv)} className="text-green-600 hover:bg-green-50 p-2 rounded-lg flex items-center gap-2 ml-auto text-xs font-bold border border-green-200">
                                    <Send size={14} /> WhatsApp
                                 </button>
                              )}
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>
      </div>
   );
};

export const AccountingPage = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const fetchInvoices = async () => {
    if (!user?.complexId) return;
    setLoading(true);
    try {
       // If admin, fetch all. If resident, fetch own.
       let q;
       if (user.role === 'admin' || user.role === 'superadmin') {
          q = query(collection(db, 'invoices'), where('complexId', '==', user.complexId));
       } else {
          q = query(collection(db, 'invoices'), where('userId', '==', user.uid));
       }
       
       const snap = await getDocs(q);
       if (snap.empty) {
          // Demo data
          const demoData: Invoice[] = [
             { id: 'inv_001', complexId: user.complexId!, userId: user.uid, userName: 'Juan Pérez', userUnit: 'T1-101', period: 'Octubre 2023', amount: 150000, status: 'pending', dueDate: new Date().toISOString(), concept: 'Administración' },
             { id: 'inv_002', complexId: user.complexId!, userId: 'other_uid', userName: 'Maria Gomez', userUnit: 'T1-102', period: 'Septiembre 2023', amount: 150000, status: 'overdue', dueDate: new Date(Date.now() - 30*24*60*60*1000).toISOString(), concept: 'Administración' }
          ];
          setInvoices(user.role === 'admin' ? demoData : [demoData[0]]);
       } else {
          setInvoices(snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice)));
       }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    fetchInvoices();
  }, [user]);

  const handlePay = (invoice: Invoice) => {
     setSelectedInvoice(invoice);
     setIsPayModalOpen(true);
  };

  const confirmPayment = async () => {
     if (!selectedInvoice) return;
     setTimeout(() => {
        setInvoices(prev => prev.map(inv => inv.id === selectedInvoice.id ? { ...inv, status: 'paid' } : inv));
        addNotification('Pago Exitoso', `Has pagado $${selectedInvoice.amount.toLocaleString()} COP`, 'success');
        setIsPayModalOpen(false);
        setSelectedInvoice(null);
     }, 1500);
  };

  if (user?.role === 'admin' || user?.role === 'superadmin') {
     return (
        <div className="space-y-6">
           <div>
             <h2 className="text-2xl font-bold text-slate-900">Gestión Contable</h2>
             <p className="text-slate-500">Administración de cartera y facturación</p>
           </div>
           <AdminAccountingView invoices={invoices} fetchInvoices={fetchInvoices} />
        </div>
     );
  }

  // Resident View
  const pendingAmount = invoices.filter(i => i.status === 'pending' || i.status === 'overdue').reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Mis Finanzas</h2>
          <p className="text-slate-500">Estados de cuenta y pagos</p>
        </div>
        <button className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 flex items-center gap-2">
          <Download size={20} /> Paz y Salvo
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
           <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-red-100 text-red-700 rounded-lg">
                 <AlertCircle size={24} />
              </div>
           </div>
           <p className="text-gray-500 text-sm">Total a Pagar</p>
           <h3 className="text-2xl font-bold text-gray-900">$ {pendingAmount.toLocaleString()}</h3>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-cyan-600 p-6 rounded-xl text-white shadow-lg col-span-2 flex justify-between items-center">
           <div>
              <h3 className="font-bold text-lg mb-1">Pago en línea</h3>
              <p className="text-blue-100 text-sm">Evita la mora. Paga tu administración fácil y seguro con PSE o Tarjeta.</p>
           </div>
           <CreditCard size={48} className="text-blue-400 opacity-50" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
         <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h3 className="font-bold text-slate-800">Historial</h3>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
               <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
                  <tr>
                     <th className="px-6 py-4">Concepto</th>
                     <th className="px-6 py-4">Vencimiento</th>
                     <th className="px-6 py-4">Valor</th>
                     <th className="px-6 py-4">Estado</th>
                     <th className="px-6 py-4 text-right">Acción</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {invoices.map(inv => (
                     <tr key={inv.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                           <p className="font-bold text-slate-900">{inv.concept}</p>
                           <p className="text-xs text-gray-500">{inv.period}</p>
                        </td>
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-2">
                              <Calendar size={14} className="text-gray-400" />
                              {new Date(inv.dueDate).toLocaleDateString()}
                           </div>
                        </td>
                        <td className="px-6 py-4 font-mono font-medium">$ {inv.amount.toLocaleString()}</td>
                        <td className="px-6 py-4">
                           <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${inv.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {inv.status === 'paid' ? 'Pagado' : 'Pendiente'}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           {inv.status !== 'paid' && (
                              <button onClick={() => handlePay(inv)} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-700">PAGAR</button>
                           )}
                           {inv.status === 'paid' && <span className="text-gray-400 text-xs">Completado</span>}
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      </div>

      {isPayModalOpen && selectedInvoice && (
         <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
               <h3 className="text-xl font-bold text-slate-900 mb-4">Pasarela de Pagos</h3>
               <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6">
                  <div className="flex justify-between mb-2">
                     <span className="text-gray-500">Concepto:</span>
                     <span className="font-medium text-right">{selectedInvoice.concept}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-slate-900">
                     <span>Total:</span>
                     <span>$ {selectedInvoice.amount.toLocaleString()}</span>
                  </div>
               </div>
               <div className="space-y-3 mb-6">
                  <button onClick={confirmPayment} className="w-full flex items-center gap-3 p-3 border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group">
                     <div className="w-10 h-6 bg-blue-800 rounded"></div>
                     <span className="font-medium text-gray-700 group-hover:text-blue-700">Tarjeta Crédito / Débito</span>
                  </button>
                  <button onClick={confirmPayment} className="w-full flex items-center gap-3 p-3 border rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group">
                     <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-white text-[10px] font-bold">PSE</div>
                     <span className="font-medium text-gray-700 group-hover:text-blue-700">Transferencia Bancaria (PSE)</span>
                  </button>
               </div>
               <button onClick={() => setIsPayModalOpen(false)} className="w-full text-gray-500 py-2 hover:bg-gray-100 rounded-lg">Cancelar</button>
            </div>
         </div>
      )}
    </div>
  );
};
