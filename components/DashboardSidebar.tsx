
import React from 'react';
import { ViewType, UserRole, User } from '../types';

interface DashboardSidebarProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  currentUser: User | null;
  onLogout: () => void;
}

const DashboardSidebar: React.FC<DashboardSidebarProps> = ({ activeView, onViewChange, currentUser, onLogout }) => {

  const getMenuItems = () => {
    const role = currentUser?.role;
    const items = [];

    // KITCHEN role: limited menu
    if (role === UserRole.KITCHEN) {
      return [
        { type: ViewType.CUCINA, icon: 'fa-fire-burner', label: 'Cucina' },
        { type: ViewType.INVENTARIO, icon: 'fa-puzzle-piece', label: 'BOM' },
      ];
    }

    // Dashboard: Admin & Manager
    if (role === UserRole.SUPER_ADMIN || role === UserRole.SHOP_MANAGER) {
      items.push({ type: ViewType.DASHBOARD, icon: 'fa-chart-pie', label: 'Dashboard' });
    }

    // Tables & Orders: Everyone (except KITCHEN)
    items.push({ type: ViewType.TAVOLI, icon: 'fa-table-cells-large', label: 'Tavoli' });
    items.push({ type: ViewType.ORDINI, icon: 'fa-receipt', label: 'Ordini' });
    items.push({ type: ViewType.STORICO, icon: 'fa-clock-rotate-left', label: 'Storico' });
    items.push({ type: ViewType.ASPORTI, icon: 'fa-bag-shopping', label: 'Asporto' });
    items.push({ type: ViewType.CUCINA, icon: 'fa-fire-burner', label: 'Cucina' }); // Kitchen view for all
    items.push({ type: ViewType.CLIENTI, icon: 'fa-address-book', label: 'Clienti' });

    // Menu Builder & Inventory: Admin & Manager
    if (role === UserRole.SUPER_ADMIN || role === UserRole.SHOP_MANAGER) {
      items.push({ type: ViewType.MENU_BUILDER, icon: 'fa-utensils', label: 'Menu Builder' });
      items.push({ type: ViewType.INVENTARIO, icon: 'fa-box-open', label: 'Inventario' });
    }

    // User Management: Super Admin Only
    if (role === UserRole.SUPER_ADMIN) {
      items.push({ type: ViewType.USER_MANAGEMENT, icon: 'fa-users-gear', label: 'Staff' });
    }

    // Settings: Admin & Manager
    if (role === UserRole.SUPER_ADMIN || role === UserRole.SHOP_MANAGER) {
      items.push({ type: ViewType.CASSA, icon: 'fa-cash-register', label: 'Cassa' });
      items.push({ type: ViewType.IMPOSTAZIONI, icon: 'fa-sliders', label: 'Setup' });
    }

    return items;
  };

  const menuItems = getMenuItems();

  return (
    <nav className="w-24 bg-white border-r border-gray-100 flex flex-col items-center py-8 shrink-0">
      <div className="mb-12">
        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
          <i className="fa-solid fa-shop text-xl"></i>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-6 overflow-y-auto no-scrollbar w-full items-center">
        {menuItems.map((item) => (
          <button
            key={item.type}
            onClick={() => onViewChange(item.type)}
            className={`group relative w-12 h-12 rounded-2xl flex items-center justify-center transition-all shrink-0 ${activeView === item.type
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'
              }`}
          >
            <i className={`fa-solid ${item.icon} text-lg`}></i>
            <span className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
              {item.label}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-auto flex flex-col gap-4 items-center pt-4">
        {currentUser && (
          <div className="w-10 h-10 rounded-full bg-gray-100 p-0.5 border border-gray-200" title={currentUser.name}>
            <img src={currentUser.avatar} alt="User" className="w-full h-full rounded-full" />
          </div>
        )}
        <button
          onClick={onLogout}
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors hover:bg-red-50"
        >
          <i className="fa-solid fa-power-off text-lg"></i>
        </button>
      </div>
    </nav>
  );
};

export default DashboardSidebar;
