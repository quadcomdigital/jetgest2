import React, { useEffect, useState } from 'react';
import { useAnalyticsStore } from '@/src/stores/useAnalyticsStore';

const DashboardStats: React.FC = () => {
  const [period, setPeriod] = useState('today');
  const { stats, kitchenStats, fetchStats, fetchKitchenStats, isLoading } = useAnalyticsStore();

  useEffect(() => {
    fetchStats(period);
    fetchKitchenStats();
  }, [period]);

  const cards = [
    {
      label: 'Incasso',
      value: stats ? `€${stats.totalRevenue.toFixed(2)}` : '...',
      icon: 'fa-euro-sign',
      color: 'bg-blue-500'
    },
    {
      label: 'Ticket Medio',
      value: stats ? `€${stats.averageTicket.toFixed(2)}` : '...',
      icon: 'fa-chart-line',
      color: 'bg-emerald-500'
    },
    {
      label: 'Tempo Prep (Avg)',
      value: kitchenStats ? `${Math.round(kitchenStats.avgPrepTime)} min` : '...',
      icon: 'fa-clock',
      color: kitchenStats?.avgPrepTime > 15 ? 'bg-red-500' : kitchenStats?.avgPrepTime > 10 ? 'bg-amber-500' : 'bg-green-500'
    },
    {
      label: 'Top Product',
      value: stats?.topProducts[0]?.quantity || 0,
      icon: 'fa-star',
      color: 'bg-amber-500'
    },
  ];

  // Calculate max value for chart scaling
  const maxChartValue = stats ? Math.max(...stats.chartData.map(d => d.value), 10) : 100;

  if (isLoading && !stats) return <div className="flex-1 flex items-center justify-center">Caricamento...</div>;

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-12 custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6 md:mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900">Dashboard</h1>
            <p className="text-xs md:text-sm text-gray-500 font-medium">Performance in tempo reale.</p>
          </div>

          <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
            {['today', 'week', 'month', 'year'].map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all capitalize ${period === p ? 'bg-blue-500 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                {p === 'today' ? 'Oggi' : p === 'week' ? 'Settimana' : p === 'month' ? 'Mese' : 'Anno'}
              </button>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-8 mb-8 md:mb-12">
          {cards.map((stat, i) => (
            <div key={i} className="bg-white p-4 md:p-8 rounded-[24px] md:rounded-[32px] shadow-sm animate-fade-in">
              <div className="flex items-center justify-between mb-2 md:mb-4">
                <div className={`${stat.color} w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center text-white text-xs md:text-base shadow-lg shadow-blue-500/20`}>
                  <i className={`fa-solid ${stat.icon}`}></i>
                </div>
              </div>
              <h3 className="text-[9px] md:text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{stat.label}</h3>
              <p className="text-xl md:text-3xl font-black text-gray-900 truncate">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Kitchen Performance Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 md:mb-12">
          <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm border border-gray-50">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <i className="fa-solid fa-fire-burner"></i>
              </div>
              <div>
                <h2 className="text-base md:text-xl font-black">Performance per Categoria</h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Tempi medi di preparazione</p>
              </div>
            </div>
            <div className="space-y-4">
              {kitchenStats?.categoryStats.map((cat, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-bold px-1">
                    <span className="text-gray-600">{cat.name}</span>
                    <span className={cat.avgTime > 15 ? 'text-red-500' : cat.avgTime > 10 ? 'text-amber-500' : 'text-green-500'}>
                      {Math.round(cat.avgTime)}m
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ${cat.avgTime > 15 ? 'bg-red-500' : cat.avgTime > 10 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${Math.min((cat.avgTime / 30) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
              {(!kitchenStats || kitchenStats.categoryStats.length === 0) && (
                <div className="text-center text-gray-300 py-4 font-bold">Dati insufficienti</div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm border border-gray-50">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <i className="fa-solid fa-clock"></i>
              </div>
              <div>
                <h2 className="text-base md:text-xl font-black">Picchi in Cucina</h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Fasce orarie più cariche</p>
              </div>
            </div>
            <div className="space-y-4">
              {kitchenStats?.hourlyPeaks.map((peak, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-gray-400 w-4">#{i + 1}</span>
                    <span className="text-sm font-bold text-gray-700">{peak.hour}:00 - {peak.hour + 1}:00</span>
                  </div>
                  <span className="px-3 py-1 bg-white rounded-lg text-[10px] font-black text-blue-600 border border-blue-50 shadow-sm">
                    {peak.count} piatti
                  </span>
                </div>
              ))}
              {(!kitchenStats || kitchenStats.hourlyPeaks.length === 0) && (
                <div className="text-center text-gray-300 py-4 font-bold">In attesa di dati</div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 mb-20 md:mb-0">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm min-h-[300px] flex flex-col">
            <h2 className="text-base md:text-xl font-black mb-6">Andamento Vendite</h2>
            <div className="flex-1 flex items-end gap-2 md:gap-3 px-1 md:px-4 pb-4">
              {stats?.chartData.map((d, i) => {
                const heightPercentage = (d.value / maxChartValue) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col justify-end group">
                    <div className="w-full bg-blue-100 rounded-t-lg md:rounded-t-xl transition-all duration-500 group-hover:bg-blue-500 relative" style={{ height: `${Math.max(heightPercentage, 5)}%` }}>
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                        €{d.value}
                      </div>
                    </div>
                    <div className="text-[10px] text-center text-gray-400 mt-2 font-bold truncate">{d.label}</div>
                  </div>
                );
              })}
              {(!stats || stats.chartData.length === 0) && (
                <div className="w-full h-full flex items-center justify-center text-gray-300 font-bold">Nessun dato</div>
              )}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white p-6 md:p-8 rounded-[32px] md:rounded-[40px] shadow-sm">
            <h2 className="text-base md:text-xl font-black mb-6 md:mb-8">Top Prodotti</h2>
            <div className="space-y-4 md:space-y-6">
              {stats?.topProducts.map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3 md:gap-4">
                    <span className="text-[10px] font-black text-gray-400 w-4">#{i + 1}</span>
                    <span className="text-xs md:text-sm font-bold text-gray-800 truncate max-w-[120px]">{item.name}</span>
                  </div>
                  <span className="text-[10px] md:text-sm font-black text-blue-600">{item.quantity}pz</span>
                </div>
              ))}
              {(!stats || stats.topProducts.length === 0) && (
                <div className="text-center text-gray-300 font-bold py-10">Nessun prodotto venduto</div>
              )}
            </div>
          </div>
        </div>
      </div >
    </div >
  );
};

export default DashboardStats;
