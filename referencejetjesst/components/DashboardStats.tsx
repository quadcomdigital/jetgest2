
import React from 'react';

const DashboardStats: React.FC = () => {
  const stats = [
    { label: 'Oggi', value: '€2.4k', change: '+12%', icon: 'fa-euro-sign', color: 'bg-blue-500' },
    { label: 'Ordini', value: '142', change: '+5%', icon: 'fa-shopping-basket', color: 'bg-indigo-500' },
    { label: 'Media', value: '€17', change: '-2%', icon: 'fa-receipt', color: 'bg-purple-500' },
    { label: 'Nuovi', value: '24', change: '+18%', icon: 'fa-users', color: 'bg-cyan-500' },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6 md:mb-10">
          <h1 className="text-2xl md:text-3xl font-black text-gray-900">Dashboard</h1>
          <p className="text-xs md:text-sm text-gray-500 font-medium">Performance in tempo reale.</p>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-8 mb-8 md:mb-12">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-4 md:p-8 rounded-[24px] md:rounded-[32px] shadow-sm">
              <div className="flex items-center justify-between mb-2 md:mb-4">
                <div className={`${stat.color} w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center text-white text-xs md:text-base`}>
                  <i className={`fa-solid ${stat.icon}`}></i>
                </div>
                <span className={`text-[9px] md:text-xs font-bold px-2 py-1 rounded-full ${stat.change.startsWith('+') ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'}`}>
                  {stat.change}
                </span>
              </div>
              <h3 className="text-[9px] md:text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{stat.label}</h3>
              <p className="text-xl md:text-3xl font-black text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 mb-20 md:mb-0">
          <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm">
            <div className="flex items-center justify-between mb-6 md:mb-8">
              <h2 className="text-base md:text-xl font-black">Performance</h2>
              <select className="bg-gray-50 border-none rounded-xl text-[10px] font-bold p-2 outline-none">
                <option>Oggi</option>
              </select>
            </div>
            <div className="h-48 md:h-64 w-full flex items-end gap-2 md:gap-3 px-1 md:px-4">
              {[40, 60, 45, 90, 100, 80, 55, 70, 85, 95].map((h, i) => (
                <div key={i} className="flex-1 bg-blue-100 rounded-t-lg md:rounded-t-xl" style={{ height: `${h}%` }}></div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm">
            <h2 className="text-base md:text-xl font-black mb-6 md:mb-8">Top Prodotti</h2>
            <div className="space-y-4 md:space-y-6">
              {[
                { name: 'Pomodori Cil.', sales: 84 },
                { name: 'Papaya BIO', sales: 62 },
                { name: 'Limoni BIO', sales: 45 },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 md:gap-4">
                    <span className="text-[10px] font-black text-gray-400 w-4">#{i+1}</span>
                    <span className="text-xs md:text-sm font-bold text-gray-800">{item.name}</span>
                  </div>
                  <span className="text-[10px] md:text-sm font-black text-[#2563eb]">{item.sales}v</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;
