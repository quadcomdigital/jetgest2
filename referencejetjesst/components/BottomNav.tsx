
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
    // Base items for Waiters
    const items = [
      { type: ViewType.TAVOLI, icon: 'fa-table-cells-large', label: 'Tavoli' },
      { type: ViewType.ORDINI, icon: 'fa-receipt', label: 'Ordini' },
      { type: ViewType.ASPORTI, icon: 'fa-bag-shopping', label: 'Asporto' },
      { type: ViewType.CLIENTI, icon: 'fa-address-book', label: 'Clienti' }, // New
    ];

    if (role === UserRole.SUPER_ADMIN || role === UserRole.SHOP_MANAGER) {
      // items.push({ type: ViewType.MENU_BUILDER, icon: 'fa-utensils', label: 'Menu' }); 
      // Removed Menu to make space or we can scroll
      items.push({ type: ViewType.INVENTARIO, icon: 'fa-box-open', label: 'Inv' });
    }

    return items;
  };

  const menuItems = getMenuItems();

  return (
    <nav className="h-20 bg-white border-t border-gray-100 flex items-center justify-around px-2 pb-safe shadow-lg z-40 overflow-x-auto no-scrollbar">
      {menuItems.map((item) => (
        <button
          key={item.type}
          onClick={() => onViewChange(item.type)}
          className={`flex flex-col items-center justify-center min-w-[50px] h-14 rounded-2xl transition-all shrink-0 ${
            activeView === item.type
              ? 'text-[#2563eb]'
              : 'text-gray-400'
          }`}
        >
          <i className={`fa-solid ${item.icon} text-lg mb-1`}></i>
          <span className="text-[9px] font-bold uppercase tracking-widest">{item.label}</span>
          {activeView === item.type && (
            <div className="w-1 h-1 bg-[#2563eb] rounded-full mt-1"></div>
          )}
        </button>
      ))}
    </nav>
  );
};

export default BottomNav;
