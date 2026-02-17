
import React from 'react';
import { Order } from '../types';
import { t } from '../src/lib/i18n';

interface TakeawayViewProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: 'READY' | 'COMPLETED') => void;
}

const TakeawayView: React.FC<TakeawayViewProps> = ({ orders, onUpdateStatus }) => {
  const takeawayOrders = orders.filter(o => o.isTakeaway && o.status !== 'COMPLETED').sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="mb-10">
          <h1 className="text-3xl font-black text-gray-900">{t('takeaway.title')}</h1>
          <p className="text-gray-500 font-medium">{t('takeaway.title')} - {t('orders.title')}</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {takeawayOrders.length === 0 && (
             <div className="col-span-full py-20 text-center opacity-30">
               <i className="fa-solid fa-bag-shopping text-6xl mb-4"></i>
               <p className="font-bold uppercase text-xs tracking-widest">{t('takeaway.noOrders')}</p>
             </div>
          )}

          {takeawayOrders.map(order => (
            <div key={order.id} className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-50 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                 <div>
                    <h3 className="text-xl font-black text-gray-900">{order.customerName}</h3>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">
                      #{order.id.slice(-4)} • {order.createdAt.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </p>
                 </div>
                 <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    order.status === 'READY' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'
                 }`}>
                    {order.status === 'PENDING' ? t('takeaway.inPreparation') : t('takeaway.ready')}
                 </div>
              </div>

              <div className="flex-1 border-t border-b border-gray-50 py-4 my-2 space-y-2">
                 {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                       <span className="font-bold text-gray-700">{item.quantity}x {item.name}</span>
                       <span className="font-bold text-gray-900">€{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                 ))}
              </div>

              <div className="flex justify-between items-center mt-4">
                 <span className="text-xl font-black text-gray-900">€{order.total.toFixed(2)}</span>
                 <div className="flex gap-2">
                    {order.status === 'PENDING' && (
                        <button 
                          onClick={() => onUpdateStatus(order.id, 'READY')}
                          className="px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-colors"
                        >
                          {t('kitchen.ready')}
                        </button>
                    )}
                    {order.status === 'READY' && (
                        <button 
                          onClick={() => onUpdateStatus(order.id, 'COMPLETED')}
                          className="px-6 py-3 bg-green-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-green-700 transition-colors"
                        >
                          {t('takeaway.completeOrder')}
                        </button>
                    )}
                 </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TakeawayView;
