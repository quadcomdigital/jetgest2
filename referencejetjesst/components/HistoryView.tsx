
import React, { useState } from 'react';
import { Order } from '../types';

interface HistoryViewProps {
  orders: Order[];
}

const HistoryView: React.FC<HistoryViewProps> = ({ orders }) => {
  // Filter for completed orders
  const historyOrders = orders
    .filter(o => o.status === 'COMPLETED' || o.status === 'REFUNDED')
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-black text-gray-900">Storico Ordini</h1>
          <p className="text-gray-500 font-medium">Archivio ordini chiusi e pagamenti.</p>
        </header>

        <div className="bg-white rounded-[40px] shadow-sm overflow-hidden border border-gray-50">
          <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-50 bg-gray-50/50">
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">ID / Data</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cliente / Tavolo</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Metodo</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Totale</th>
                <th className="px-8 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Dettagli</th>
              </tr>
            </thead>
            <tbody>
              {historyOrders.length === 0 ? (
                 <tr>
                    <td colSpan={5} className="px-8 py-10 text-center text-gray-400 font-bold uppercase text-xs">
                        Nessun ordine nello storico
                    </td>
                 </tr>
              ) : (
                historyOrders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-8 py-5">
                       <div>
                          <p className="font-black text-gray-900">#{order.id.slice(-4)}</p>
                          <p className="text-xs text-gray-400">{order.createdAt.toLocaleDateString()} {order.createdAt.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                       </div>
                    </td>
                    <td className="px-8 py-5">
                       <p className="font-bold text-gray-800">{order.customerName}</p>
                       <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${order.isTakeaway ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                          {order.isTakeaway ? 'Asporto' : 'Sala'}
                       </span>
                    </td>
                    <td className="px-8 py-5 text-center">
                       <span className="text-xs font-bold text-gray-600 border border-gray-100 px-3 py-1 rounded-lg bg-white">
                          {order.paymentMethod === 'CASH' ? 'Contanti' : 'Carta'}
                       </span>
                    </td>
                    <td className="px-8 py-5 text-right font-black text-gray-900">
                        €{order.total.toFixed(2)}
                    </td>
                    <td className="px-8 py-5 text-right">
                       <button className="text-blue-600 font-bold text-xs hover:underline">Vedi</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryView;
