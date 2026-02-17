
import React from 'react';
import { User } from '../types';

interface HeaderProps {
  currentUser: User | null;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentUser, onLogout }) => {
  return (
    <header className="h-16 md:h-20 bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 shrink-0 relative">
      <div className="flex items-center gap-4 invisible">
        <div className="w-8 md:w-20"></div>
      </div>

      <div className="absolute left-1/2 -translate-x-1/2">
        <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
           <img src="https://api.dicebear.com/7.x/shapes/svg?seed=restaurant" alt="Logo" className="w-6 md:w-8 h-6 md:h-8 opacity-70" />
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-6">
        <div className="text-right hidden sm:block">
          <span className="text-[8px] md:text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-none">
            {currentUser?.role.replace('_', ' ')}
          </span>
          <p className="text-xs md:text-sm font-bold text-gray-800">{currentUser?.name}</p>
        </div>
        <button 
          onClick={onLogout}
          className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-50 transition-colors border border-gray-100"
        >
          <i className="fa-solid fa-arrow-right-from-bracket text-sm"></i>
        </button>
      </div>
    </header>
  );
};

export default Header;
