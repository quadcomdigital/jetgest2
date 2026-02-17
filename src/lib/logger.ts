/**
 * Development logger - removes console.log in production
 * Usage: import { log } from '@/lib/logger'
 */

// @ts-ignore - Vite specific import.meta.env
const isDev = import.meta.env?.DEV ?? false

export const log = {
  /**
   * General logging
   */
  info: (...args: any[]) => {
    if (isDev) console.log(...args)
  },

  /**
   * Warning messages
   */
  warn: (...args: any[]) => {
    if (isDev) console.warn(...args)
  },

  /**
   * Error messages (always shown)
   */
  error: (...args: any[]) => {
    console.error(...args)
  },

  /**
   * Network/sync specific logs
   */
  sync: (...args: any[]) => {
    if (isDev) console.log('🔄', ...args)
  },

  /**
   * Network status logs
   */
  network: (...args: any[]) => {
    if (isDev) console.log('🌐', ...args)
  },

  /**
   * Database operations
   */
  db: (...args: any[]) => {
    if (isDev) console.log('💾', ...args)
  },

  /**
   * WebSocket logs
   */
  ws: (...args: any[]) => {
    if (isDev) console.log('🔌', ...args)
  },

  /**
   * Success messages
   */
  success: (...args: any[]) => {
    if (isDev) console.log('✅', ...args)
  },

  /**
   * Offline operations
   */
  offline: (...args: any[]) => {
    if (isDev) console.log('📴', ...args)
  },
}

// Export individual loggers for convenience
export const { info, warn, error, sync: logSync, network: logNetwork, db: logDb, ws: logWs, success: logSuccess, offline: logOffline } = log

export default log
