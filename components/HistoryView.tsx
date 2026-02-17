
import React, { useState } from 'react';
import { Order } from '../types';
import { usePrintService } from '../src/stores/usePrintService';
import { useToastStore } from '../src/stores/useToastStore';

interface HistoryViewProps {
  orders: Order[];
}

const HistoryView: React.FC<HistoryViewProps> = ({ orders }) => {
  const { printKitchenTicket, printReceipt } = usePrintService();
  const { success, error } = useToastStore();
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter for completed orders
  const historyOrders = orders
    .filter(o => o.status === 'COMPLETED' || o.status === 'REFUNDED')
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const handleReprint = async (type: 'KITCHEN' | 'RECEIPT', orderId: string) => {
    setPrintingId(orderId);
    try {
      if (type === 'KITCHEN') {
        await printKitchenTicket(orderId);
        success('Comanda ristampata!');
      } else {
        await printReceipt(orderId);
        success('Ricevuta ristampata!');
      }
    } catch (e) {
      error('Errore durante la stampa');
    } finally {
      setPrintingId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="flex-1 overflow-y-auto p-2 md:p-6 lg:p-8 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="mb-4 md:mb-6">
          <h1 className="text-3xl font-black text-gray-900">Storico Ordini</h1>
          <p className="text-gray-500 font-medium">Archivio ordini chiusi e pagamenti.</p>
        </header>

        <div className="space-y-3">
          {historyOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center text-gray-400 font-bold uppercase text-xs border border-gray-100">
              Nessun ordine nello storico
            </div>
          ) : (
            historyOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {/* Order Header */}
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                      <i className={`fa-solid ${expandedId === order.id ? 'fa-chevron-down' : 'fa-chevron-right'} text-gray-400 text-xs`}></i>
                    </div>
                    <div>
                      <p className="font-black text-gray-900">#{order.id.slice(-4)}</p>
                      <p className="text-xs text-gray-400">
                        {order.createdAt.toLocaleDateString()} {order.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold text-gray-800">{order.customerName}</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${order.isTakeaway ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                          {order.isTakeaway ? 'Asporto' : 'Sala'}
                        </span>
                        <span className="text-xs font-bold text-gray-400">
                          {order.paymentMethod === 'CASH' ? 'Contanti' : 'Carta'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right min-w-[80px]">
                      <p className="text-xl font-black text-gray-900">€{order.total.toFixed(2)}</p>
                      <p className="text-[10px] text-gray-400">{order.items?.length || 0} articoli</p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleReprint('RECEIPT', order.id); }}
                        disabled={printingId === order.id}
                        className="w-8 h-8 flex items-center justify-center bg-gray-50 text-gray-500 rounded-lg hover:bg-green-50 hover:text-green-600 transition-colors"
                        title="Ristampa Ricevuta"
                      >
                        <i className="fa-solid fa-receipt text-xs"></i>
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleReprint('KITCHEN', order.id); }}
                        disabled={printingId === order.id}
                        className="w-8 h-8 flex items-center justify-center bg-gray-50 text-gray-500 rounded-lg hover:bg-purple-50 hover:text-purple-600 transition-colors"
                        title="Ristampa Comanda"
                      >
                        <i className="fa-solid fa-utensils text-xs"></i>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Collapsible Items */}
                {expandedId === order.id && order.items && order.items.length > 0 && (
                  <div className="border-t border-gray-100 bg-gray-50 p-4">
                    <div className="grid gap-2">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white rounded-xl px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-black">
                              {item.quantity}
                            </span>
                            <div>
                              <p className="font-bold text-gray-900">{item.product?.name || 'Prodotto'}</p>
                              {item.variationName && (
                                <span className="text-[10px] text-gray-400">{item.variationName}</span>
                              )}
                              {item.notes && (
                                <p className="text-[10px] text-amber-500 mt-0.5">{item.notes}</p>
                              )}
                            </div>
                          </div>
                          <span className="font-bold text-gray-700">
                            €{((item.variationPrice || item.product?.price || 0) * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoryView;

