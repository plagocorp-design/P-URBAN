import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileText, Download, Folder, Search, File } from 'lucide-react';
import { ComplexDocument } from '../types';

export const DocumentsPage = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Mock Documents
  const documents: ComplexDocument[] = [
     { id: '1', complexId: 'c1', title: 'Reglamento de Propiedad Horizontal', category: 'regulation', url: '#', createdAt: new Date('2023-01-15'), size: '2.4 MB' },
     { id: '2', complexId: 'c1', title: 'Acta Asamblea General 2023', category: 'meeting', url: '#', createdAt: new Date('2023-03-20'), size: '1.1 MB' },
     { id: '3', complexId: 'c1', title: 'Manual de Convivencia', category: 'manual', url: '#', createdAt: new Date('2022-11-05'), size: '3.5 MB' },
     { id: '4', complexId: 'c1', title: 'Presupuesto Aprobado 2024', category: 'financial', url: '#', createdAt: new Date('2023-12-10'), size: '0.8 MB' },
     { id: '5', complexId: 'c1', title: 'Política de Tratamiento de Datos', category: 'regulation', url: '#', createdAt: new Date('2022-06-01'), size: '0.5 MB' },
  ];

  const filteredDocs = documents.filter(doc => doc.title.toLowerCase().includes(searchTerm.toLowerCase()));

  const getIcon = (category: string) => {
     switch(category) {
        case 'financial': return <FileText className="text-green-500" />;
        case 'regulation': return <Folder className="text-blue-500" />;
        default: return <File className="text-gray-500" />;
     }
  };

  const getCategoryName = (cat: string) => {
     switch(cat) {
        case 'regulation': return 'Reglamentos';
        case 'meeting': return 'Actas';
        case 'manual': return 'Manuales';
        case 'financial': return 'Financiero';
        default: return 'General';
     }
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
             <h2 className="text-2xl font-bold text-slate-900">Biblioteca de Documentos</h2>
             <p className="text-slate-500">Repositorio oficial del conjunto</p>
          </div>
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
             <input 
               value={searchTerm}
               onChange={e => setSearchTerm(e.target.value)}
               className="pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none w-64"
               placeholder="Buscar documento..."
             />
          </div>
       </div>

       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
             <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-500">
                   <tr>
                      <th className="px-6 py-4">Nombre del Documento</th>
                      <th className="px-6 py-4">Categoría</th>
                      <th className="px-6 py-4">Fecha</th>
                      <th className="px-6 py-4">Tamaño</th>
                      <th className="px-6 py-4 text-right">Acción</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                   {filteredDocs.map(doc => (
                      <tr key={doc.id} className="hover:bg-gray-50">
                         <td className="px-6 py-4 flex items-center gap-3">
                            <div className="p-2 bg-gray-50 rounded-lg">
                               {getIcon(doc.category)}
                            </div>
                            <span className="font-medium text-slate-900">{doc.title}</span>
                         </td>
                         <td className="px-6 py-4">
                            <span className="px-2 py-1 rounded bg-gray-100 text-xs font-bold text-gray-600 uppercase">
                               {getCategoryName(doc.category)}
                            </span>
                         </td>
                         <td className="px-6 py-4">{doc.createdAt.toLocaleDateString()}</td>
                         <td className="px-6 py-4 font-mono text-xs">{doc.size}</td>
                         <td className="px-6 py-4 text-right">
                            <button className="text-blue-600 hover:text-blue-800 font-medium flex items-center justify-end gap-1 ml-auto">
                               <Download size={16} /> Descargar
                            </button>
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
