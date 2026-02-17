
import React from 'react';
import { ViewType, UserRole, User } from '../types';

interface BottomNavProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  currentUser: User | null;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeView, onViewChange, currentUser }) => {

  const getMenuItems = () => {
    const role = currentUser?.role;

    // KITCHEN role: limited menu
    if (role === UserRole.KITCHEN) {
      return [
        { type: ViewType.CUCINA, icon: 'fa-fire-burner', label: 'Cucina' },
        { type: ViewType.INVENTARIO, icon: 'fa-puzzle-piece', label: 'BOM' },
      ];
    }

    // Base items for Waiters
    const items = [
      { type: ViewType.TAVOLI, icon: 'fa-table-cells-large', label: 'Tavoli' },
      { type: ViewType.ORDINI, icon: 'fa-receipt', label: 'Ordini' },
      { type: ViewType.ASPORTI, icon: 'fa-bag-shopping', label: 'Asporto' },
      { type: ViewType.CUCINA, icon: 'fa-fire-burner', label: 'Cucina' },
    ];

    if (role === UserRole.SUPER_ADMIN || role === UserRole.SHOP_MANAGER) {
      items.push({ type: ViewType.INVENTARIO, icon: 'fa-box-open', label: 'Inv' });
    }

    return items;
  };

  const menuItems = getMenuItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 lg:hidden z-50 px-2 pb-safe">
      <div className="mx-auto max-w-md mb-2 bg-white/80 backdrop-blur-xl border border-gray-200/50 rounded-[2rem] shadow-2xl shadow-black/10 flex items-center justify-around px-3 py-2">
        {menuItems.map((item) => (
          <button
            key={item.type}
            onClick={() => onViewChange(item.type)}
            className={`relative flex flex-col items-center justify-center min-w-[60px] h-14 rounded-2xl transition-all duration-300 ease-out ${activeView === item.type
                ? 'scale-110'
                : 'scale-100 hover:scale-105'
              }`}
          >
            {/* Active background blob */}
            {activeView === item.type && (
              <div className="absolute inset-0 bg-blue-500/10 rounded-2xl animate-pulse-slow" />
            )}

            {/* Icon */}
            <div className={`relative transition-all duration-300 ${activeView === item.type
                ? 'text-blue-600 -translate-y-0.5'
                : 'text-gray-400'
              }`}>
              <i className={`fa-solid ${item.icon} text-xl mb-1`}></i>
            </div>

            {/* Label */}
            <span className={`relative text-[9px] font-bold uppercase tracking-widest transition-all duration-300 ${activeView === item.type
                ? 'text-blue-600 opacity-100'
                : 'text-gray-400 opacity-70'
              }`}>
              {item.label}
            </span>

            {/* Active indicator dot */}
            {activeView === item.type && (
              <div className="absolute -bottom-1 w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce-subtle" />
            )}
          </button>
        ))}
      </div>

      <style>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.1; }
          50% { opacity: 0.15; }
        }
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s ease-in-out infinite;
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 1s ease-in-out infinite;
        }
      `}</style>
    </nav>
  );
};

export default BottomNav;
