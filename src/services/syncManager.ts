import { db, SyncQueueItem, SyncQueueItemType } from '../lib/db'
import { useNetworkStore } from '../stores/useNetworkStore'
import { useToastStore } from '../stores/useToastStore'
import { api } from './api'
import { log } from '../lib/logger'
import { t } from '../lib/i18n'
import type { SyncPayload } from '../types'

const MAX_RETRIES = 5
const INITIAL_RETRY_DELAY = 1000 // 1 second
const MAX_RETRY_DELAY = 30000 // 30 seconds

class SyncManager {
  private isSyncing = false
  private syncTimeout: number | null = null

  /**
   * Add an item to the sync queue
   */
  async addToQueue(
    type: SyncQueueItemType,
    entityId: string,
    payload: SyncPayload,
    updatedAt: number = Date.now()
  ): Promise<void> {
    const item: SyncQueueItem = {
      type,
      entityId,
      payload,
      timestamp: Date.now(),
      retries: 0,
      updatedAt
    }

    await db.syncQueue.add(item)
    
    // Update pending count
    const count = await db.syncQueue.count()
    useNetworkStore.getState().setPendingCount(count)

    log.sync('Added to sync queue:', type, entityId, item)
  }

  /**
   * Process the entire sync queue
   */
  async processSyncQueue(): Promise<void> {
    const networkState = useNetworkStore.getState()
    
    if (!networkState.isOnline) {
      log.warn('Offline - skipping sync')
      return
    }

    if (this.isSyncing) {
      log.warn('Sync already in progress')
      return
    }

    this.isSyncing = true
    networkState.startSync()

    try {
      const queue = await db.syncQueue.orderBy('timestamp').toArray()
      
      if (queue.length === 0) {
        log.success('Sync queue is empty')
        networkState.endSync(true)
        this.isSyncing = false
        return
      }

      log.sync(t('sync.processing', { count: queue.length }))

      let successCount = 0
      let failCount = 0

      for (const item of queue) {
        try {
          const success = await this.syncItem(item)
          
          if (success) {
            // Remove from queue
            await db.syncQueue.delete(item.id!)
            successCount++
          } else {
            // Update retry count
            await db.syncQueue.update(item.id!, {
              retries: item.retries + 1
            })
            failCount++

            // Remove if max retries reached
            if (item.retries >= MAX_RETRIES) {
              log.error(t('sync.maxRetriesReached', { retries: MAX_RETRIES }), item.type, item.entityId)
              
              networkState.addSyncError({
                type: item.type,
                message: t('sync.maxRetriesReached', { retries: MAX_RETRIES.toString() }) + ': ' + (item.lastError || 'Unknown error'),
                retries: item.retries
              })

              await db.syncQueue.delete(item.id!)
              
              useToastStore.getState().addToast({
                type: 'error',
                message: t('sync.error', { type: item.type }),
                duration: 5000
              })
            }
          }
        } catch (error: unknown) {
          const err = error as Error
          log.error('Error syncing', item.type, err)
          
          await db.syncQueue.update(item.id!, {
            retries: item.retries + 1,
            lastError: err.message
          })
          
          failCount++
        }
      }

      // Update pending count
      const remainingCount = await db.syncQueue.count()
      networkState.setPendingCount(remainingCount)

      log.sync(`Sync completed: ${successCount} success, ${failCount} failed, ${remainingCount} remaining`)

      if (failCount > 0 && remainingCount > 0) {
        // Schedule retry with exponential backoff
        const delay = Math.min(INITIAL_RETRY_DELAY * Math.pow(2, failCount - 1), MAX_RETRY_DELAY)
        log.sync(`Scheduling retry in ${delay}ms`)
        
        this.syncTimeout = window.setTimeout(() => {
          this.processSyncQueue()
        }, delay)
      }

      networkState.endSync(failCount === 0)
    } catch (error) {
      console.error('❌ Sync queue processing error:', error)
      networkState.endSync(false)
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * Sync a single item with conflict resolution
   */
  private async syncItem(item: SyncQueueItem): Promise<boolean> {
    log.sync(`Syncing ${item.type} ${item.entityId}...`)

    try {
      switch (item.type) {
        case 'CREATE_ORDER':
          return await this.syncCreateOrder(item)
        
        case 'UPDATE_ORDER':
          return await this.syncUpdateOrder(item)
        
        case 'UPDATE_TABLE':
          return await this.syncUpdateTable(item)
        
        case 'CREATE_CUSTOMER':
          return await this.syncCreateCustomer(item)
        
        case 'UPDATE_CUSTOMER':
          return await this.syncUpdateCustomer(item)
        
        case 'DELETE_ORDER':
          return await this.syncDeleteOrder(item)
        
        default:
          log.warn(`Unknown sync type: ${item.type}`)
          return false
      }
    } catch (error: unknown) {
      const err = error as Error
      log.error(`Error in syncItem for ${item.type}:`, err)
      
      // Update error message
      await db.syncQueue.update(item.id!, {
        lastError: err.message || 'Unknown error'
      })
      
      return false
    }
  }

  /**
   * Sync create order
   */
  private async syncCreateOrder(item: SyncQueueItem): Promise<boolean> {
    try {
      // Remove temp ID prefix if exists
      const cleanPayload = {
        ...item.payload,
        id: item.payload.id?.startsWith('temp-') ? undefined : item.payload.id
      }

      const response = await api.post('/orders', cleanPayload) as any
      
      // Update local order with server ID and mark as synced
      const localOrder = await db.orders.get(item.entityId)
      if (localOrder) {
        await db.orders.update(item.entityId, {
          id: response.id,
          synced: true,
          updatedAt: new Date(response.updatedAt || response.createdAt).getTime()
        })
      }

      log.success(`Created order ${response.id}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('409') || err.message?.includes('conflict')) {
        // Conflict - server has newer version, mark as synced
        log.warn(`Conflict detected for order ${item.entityId}, server version is newer`)
        return true
      }
      throw error
    }
  }

  /**
   * Sync update order with LWW conflict resolution
   */
  private async syncUpdateOrder(item: SyncQueueItem): Promise<boolean> {
    try {
      // Include client timestamp for conflict detection
      const payload = {
        ...item.payload,
        updatedAt: item.updatedAt
      }

      const response = await api.patch(`/orders/${item.entityId}`, payload) as any
      
      // Update local with server response
      await db.orders.update(item.entityId, {
        synced: true,
        updatedAt: new Date(response.updatedAt || response.createdAt).getTime()
      })

      log.success(`Updated order ${item.entityId}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('409') || err.message?.includes('Conflict')) {
        // Server rejected due to newer version - fetch and overwrite local
        log.warn(`Conflict: Server has newer version of order ${item.entityId}`)
        
        const serverOrder = await api.get(`/orders/${item.entityId}`)
        await db.orders.put({
          ...(serverOrder || {}),
          synced: true,
          updatedAt: new Date(serverOrder?.updatedAt || serverOrder?.createdAt || Date.now()).getTime()
        } as any)
        
        return true // Successfully resolved
      }
      throw error
    }
  }

  /**
   * Sync update table
   */
  private async syncUpdateTable(item: SyncQueueItem): Promise<boolean> {
    try {
      const payload = {
        ...item.payload,
        updatedAt: item.updatedAt
      }

      const response = await api.patch(`/tables/${item.entityId}`, payload) as any
      
      await db.tables.update(item.entityId, {
        updatedAt: new Date(response.updatedAt || response.createdAt).getTime()
      })

      log.success(`Updated table ${item.entityId}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('409')) {
        const serverTable = await api.get(`/tables/${item.entityId}`)
        await db.tables.put({
          ...(serverTable || {}),
          updatedAt: new Date((serverTable as any)?.updatedAt || Date.now()).getTime()
        })
        return true
      }
      throw error
    }
  }

  /**
   * Sync create customer
   */
  private async syncCreateCustomer(item: SyncQueueItem): Promise<boolean> {
    try {
      const response = await api.post('/customers', item.payload) as any
      
      await db.customers.update(item.entityId, {
        id: response.id,
        updatedAt: new Date(response.updatedAt || response.createdAt).getTime()
      })

      log.success(`Created customer ${response.id}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('409')) {
        return true
      }
      throw error
    }
  }

  /**
   * Sync update customer
   */
  private async syncUpdateCustomer(item: SyncQueueItem): Promise<boolean> {
    try {
      const payload = {
        ...item.payload,
        updatedAt: item.updatedAt
      }

      const response = await api.patch(`/customers/${item.entityId}`, payload) as any
      
      await db.customers.update(item.entityId, {
        updatedAt: new Date(response.updatedAt || response.createdAt).getTime()
      })

      log.success(`Updated customer ${item.entityId}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('409')) {
        const serverCustomer = await api.get(`/customers/${item.entityId}`)
        await db.customers.put({
          ...(serverCustomer || {}),
          updatedAt: new Date(serverCustomer?.updatedAt || Date.now()).getTime()
        } as any)
        return true
      }
      throw error
    }
  }

  /**
   * Sync delete order
   */
  private async syncDeleteOrder(item: SyncQueueItem): Promise<boolean> {
    try {
      await api.delete(`/orders/${item.entityId}`)
      await db.orders.delete(item.entityId)
      
      log.success(`Deleted order ${item.entityId}`)
      return true
    } catch (error: unknown) {
      const err = error as Error
      if (err.message?.includes('404')) {
        // Already deleted on server
        await db.orders.delete(item.entityId)
        return true
      }
      throw error
    }
  }

  /**
   * Cancel pending sync
   */
  cancelSync(): void {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout)
      this.syncTimeout = null
    }
  }

  /**
   * Clear all sync queue (use with caution!)
   */
  async clearQueue(): Promise<void> {
    await db.syncQueue.clear()
    useNetworkStore.getState().setPendingCount(0)
    log.sync('Sync queue cleared')
  }

  /**
   * Get queue status
   */
  async getQueueStatus(): Promise<{
    total: number
    byType: Record<string, number>
    oldestItem: SyncQueueItem | null
  }> {
    const items = await db.syncQueue.toArray()
    
    const byType: Record<string, number> = {}
    items.forEach(item => {
      byType[item.type] = (byType[item.type] || 0) + 1
    })

    const oldestItem = items.length > 0 
      ? items.reduce((oldest, item) => item.timestamp < oldest.timestamp ? item : oldest)
      : null

    return {
      total: items.length,
      byType,
      oldestItem
    }
  }
}

// Singleton instance
export const syncManager = new SyncManager()

// Auto-sync when coming online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    log.network('Network online - triggering sync')
    syncManager.processSyncQueue()
  })
}
