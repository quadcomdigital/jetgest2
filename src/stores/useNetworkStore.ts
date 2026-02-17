import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { log } from '../lib/logger'

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'success'

export interface SyncError {
  id: string
  type: string
  message: string
  timestamp: number
  retries: number
}

interface NetworkState {
  // Network status
  isOnline: boolean
  lastOnlineAt: number | null
  lastOfflineAt: number | null

  // Sync status
  syncStatus: SyncStatus
  pendingCount: number
  lastSyncedAt: number | null
  isSyncing: boolean

  // Errors
  syncErrors: SyncError[]

  // Actions
  setOnline: (isOnline: boolean) => void
  setSyncStatus: (status: SyncStatus) => void
  setPendingCount: (count: number) => void
  setLastSyncedAt: (timestamp: number) => void
  addSyncError: (error: Omit<SyncError, 'id' | 'timestamp'>) => void
  clearSyncError: (id: string) => void
  clearAllSyncErrors: () => void
  startSync: () => void
  endSync: (success: boolean) => void
}

export const useNetworkStore = create<NetworkState>()(
  persist(
    (set, get) => ({
      // Initial state
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      lastOnlineAt: null,
      lastOfflineAt: null,
      syncStatus: 'idle',
      pendingCount: 0,
      lastSyncedAt: null,
      isSyncing: false,
      syncErrors: [],

      // Actions
      setOnline: (isOnline) => {
        const now = Date.now()
        const wasOnline = get().isOnline
        
        set({
          isOnline,
          lastOnlineAt: isOnline ? now : get().lastOnlineAt,
          lastOfflineAt: !isOnline ? now : get().lastOfflineAt
        })

        // Auto-trigger sync when coming back online
        if (!wasOnline && isOnline && get().pendingCount > 0) {
          log.network('Back online! Auto-triggering sync...')
          // The sync will be triggered by the SyncManager listening to this store
        }
      },

      setSyncStatus: (status) => set({ syncStatus: status }),

      setPendingCount: (count) => set({ pendingCount: count }),

      setLastSyncedAt: (timestamp) => set({ lastSyncedAt: timestamp }),

      addSyncError: (error) => {
        const newError: SyncError = {
          ...error,
          id: `${error.type}-${Date.now()}`,
          timestamp: Date.now()
        }
        set((state) => ({
          syncErrors: [...state.syncErrors, newError]
        }))
      },

      clearSyncError: (id) => {
        set((state) => ({
          syncErrors: state.syncErrors.filter((e) => e.id !== id)
        }))
      },

      clearAllSyncErrors: () => set({ syncErrors: [] }),

      startSync: () => {
        set({
          isSyncing: true,
          syncStatus: 'syncing'
        })
      },

      endSync: (success) => {
        set({
          isSyncing: false,
          syncStatus: success ? 'success' : 'error',
          lastSyncedAt: success ? Date.now() : get().lastSyncedAt
        })

        // Reset to idle after 3 seconds
        setTimeout(() => {
          if (get().syncStatus !== 'syncing') {
            set({ syncStatus: 'idle' })
          }
        }, 3000)
      }
    }),
    {
      name: 'network-storage',
      partialize: (state) => ({
        lastSyncedAt: state.lastSyncedAt,
        syncErrors: state.syncErrors
      })
    }
  )
)
