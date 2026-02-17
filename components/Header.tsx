
import React, { useState } from 'react';
import { User } from '../types';
import { NotificationBell } from '../src/components/ui/NotificationBell';
import { useNetworkStore } from '../src/stores/useNetworkStore';
import { syncManager } from '../src/services/syncManager';

interface HeaderProps {
  currentUser: User | null;
  onLogout: () => void;
}

import { useSettingsStore } from '../src/stores/useSettingsStore';

// ...

const Header: React.FC<HeaderProps> = ({ currentUser, onLogout }) => {
  const { settings } = useSettingsStore();
  const { isOnline, syncStatus, pendingCount, isSyncing } = useNetworkStore();
  const [showSyncModal, setShowSyncModal] = useState(false);
  const logoUrl = settings?.appLogoUrl || "https://api.dicebear.com/7.x/shapes/svg?seed=restaurant";

  // Determine badge color based on state
  const getBadgeColor = () => {
    if (!isOnline && pendingCount > 0) return 'bg-red-500'; // Offline with pending
    if (isSyncing) return 'bg-yellow-500 animate-pulse'; // Syncing
    if (pendingCount > 0) return 'bg-orange-500'; // Online but has pending
    return 'bg-green-500'; // All synced
  };

  const getBadgeIcon = () => {
    if (!isOnline) return 'fa-wifi-slash';
    if (isSyncing) return 'fa-rotate fa-spin';
    if (pendingCount > 0) return 'fa-clock';
    return 'fa-check';
  };

  const getBadgeText = () => {
    if (!isOnline && pendingCount > 0) return `${pendingCount} offline`;
    if (isSyncing) return 'Syncing...';
    if (pendingCount > 0) return `${pendingCount} pending`;
    return 'Synced';
  };

  const handleSyncClick = () => {
    if (pendingCount > 0 && isOnline && !isSyncing) {
      syncManager.processSyncQueue();
    } else {
      setShowSyncModal(!showSyncModal);
    }
  };

  return (
    <header className="bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 shrink-0 relative pt-safe h-16 md:h-20">
      <div className="flex items-center gap-4 invisible">
        <div className="w-8 md:w-20"></div>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
          <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-6">
        {/* Sync Status Badge */}
        <button
          onClick={handleSyncClick}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-white text-xs font-medium hover:opacity-90 transition-opacity ${getBadgeColor()}`}
          title={`${isOnline ? 'Online' : 'Offline'} - ${getBadgeText()}`}
        >
          <i className={`fa-solid ${getBadgeIcon()} text-xs`}></i>
          <span className="hidden md:inline">{getBadgeText()}</span>
          {pendingCount > 0 && (
            <span className="md:hidden bg-white text-gray-900 rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold">
              {pendingCount}
            </span>
          )}
        </button>

        {/* Notification Bell */}
        <NotificationBell />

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

      {/* Sync Details Modal */}
      {showSyncModal && (
        <div className="absolute top-full right-4 mt-2 bg-white shadow-lg rounded-lg p-4 w-72 border border-gray-200 z-50">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">Sync Status</h3>
            <button onClick={() => setShowSyncModal(false)} className="text-gray-400 hover:text-gray-600">
              <i className="fa-solid fa-times"></i>
            </button>
          </div>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Network:</span>
              <span className={isOnline ? 'text-green-600' : 'text-red-600'}>
                {isOnline ? '🟢 Online' : '🔴 Offline'}
              </span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-600">Pending Items:</span>
              <span className="font-medium">{pendingCount}</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className="capitalize">{syncStatus}</span>
            </div>
          </div>

          {pendingCount > 0 && isOnline && (
            <button
              onClick={() => {
                syncManager.processSyncQueue();
                setShowSyncModal(false);
              }}
              disabled={isSyncing}
              className="mt-3 w-full bg-blue-500 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSyncing ? 'Syncing...' : 'Sync Now'}
            </button>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
