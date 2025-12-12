import React, { useState } from 'react';
import { FileBarChart, Download, Filter, Calendar } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

export const ReportsPage = () => {
  const { addNotification } = useNotification();
  const [reportType, setReportType] = useState('financial');
  
  const generateReport = (name: string) => {
     addNotification('Generando Reporte', `Preparando descarga de: ${name}...`, 'info');
     setTimeout(() => {
        addNotification('Descarga Lista', 'El reporte se ha descargado correctamente.', 'success');
     }, 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Reportes y Estadísticas</h2>
          <p className="text-slate-500">Inteligencia de negocios y auditoría</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-lg">
           <button onClick={() => setReportType('financial')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${reportType === 'financial' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Financieros</button>
           <button onClick={() => setReportType('operational')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${reportType === 'operational' ? 'bg-white shadow text-blue-700' : 'text-gray-500'}`}>Operativos</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
         {reportType === 'financial' ? (
            <>
               <ReportCard 
                 title="Balance General" 
                 desc="Estado de situación financiera detallado."
                 color="emerald"
                 onClick={() => generateReport("Balance General 2023")} 
               />
               <ReportCard 
                 title="Cartera Morosa" 
                 desc="Reporte de envejecimiento de cartera por unidad."
                 color="red"
                 onClick={() => generateReport("Cartera Morosa")} 
               />
               <ReportCard 
                 title="Flujo de Caja" 
                 desc="Ingresos y egresos proyectados."
                 color="blue"
                 onClick={() => generateReport("Flujo de Caja")} 
               />
               <ReportCard 
                 title="Libro Diario" 
                 desc="Movimientos contables día a día."
                 color="gray"
                 onClick={() => generateReport("Libro Diario")} 
               />
            </>
         ) : (
            <>
               <ReportCard 
                 title="Trazabilidad PQRS" 
                 desc="Tiempos de respuesta y satisfacción."
                 color="purple"
                 onClick={() => generateReport("KPIs PQRS")} 
               />
               <ReportCard 
                 title="Historial de Rondas" 
                 desc="Cumplimiento de rondas de vigilancia."
                 color="orange"
                 onClick={() => generateReport("Auditoría Seguridad")} 
               />
               <ReportCard 
                 title="Uso Áreas Comunes" 
                 desc="Estadísticas de ocupación de zonas."
                 color="indigo"
                 onClick={() => generateReport("Ocupación Zonas")} 
               />
            </>
         )}
      </div>
      
      <div className="bg-white p-6 rounded-xl border border-gray-200 mt-8">
         <h3 className="font-bold text-lg mb-4">Exportación Personalizada</h3>
         <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Datos</label>
               <select className="w-full border rounded-lg px-3 py-2 bg-white">
                  <option>Usuarios</option>
                  <option>Pagos</option>
                  <option>Incidentes</option>
               </select>
            </div>
            <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Desde</label>
               <input type="date" className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div>
               <label className="block text-sm font-medium text-gray-700 mb-1">Hasta</label>
               <input type="date" className="w-full border rounded-lg px-3 py-2" />
            </div>
            <button onClick={() => generateReport("Exportación Personalizada")} className="bg-slate-800 text-white font-bold py-2 rounded-lg hover:bg-slate-900 flex items-center justify-center gap-2">
               <Download size={18} /> Exportar CSV
            </button>
         </div>
      </div>
    </div>
  );
};

const ReportCard = ({ title, desc, color, onClick }: any) => (
   <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer group" onClick={onClick}>
      <div className={`w-12 h-12 rounded-lg bg-${color}-50 text-${color}-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
         <FileBarChart size={24} />
      </div>
      <h3 className="font-bold text-lg text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 mb-4">{desc}</p>
      <div className="flex items-center gap-2 text-sm text-blue-600 font-medium">
         <Download size={16} /> Descargar PDF
      </div>
   </div>
);
