import { useEffect, useState } from 'react'
import type { NavigatorWithConnection } from '../types'

export interface NetworkStatus {
  isOnline: boolean
  downlink?: number // Mbps
  effectiveType?: '2g' | '3g' | '4g' | 'slow-2g'
  rtt?: number // Round trip time in ms
}

/**
 * Hook to detect network status changes
 * Monitors online/offline events and Network Information API
 */
export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true
  })

  useEffect(() => {
    const updateNetworkStatus = () => {
      const nav = navigator as NavigatorWithConnection
      const connection = nav.connection || nav.mozConnection || nav.webkitConnection
      
      setStatus({
        isOnline: navigator.onLine,
        downlink: connection?.downlink,
        effectiveType: connection?.effectiveType,
        rtt: connection?.rtt
      })
    }

    // Initial check
    updateNetworkStatus()

    // Listen to online/offline events
    window.addEventListener('online', updateNetworkStatus)
    window.addEventListener('offline', updateNetworkStatus)

    // Listen to connection changes (if supported)
    const nav = navigator as NavigatorWithConnection
    const connection = nav.connection || nav.mozConnection || nav.webkitConnection
    
    if (connection && connection.addEventListener) {
      connection.addEventListener('change', updateNetworkStatus)
    }

    return () => {
      window.removeEventListener('online', updateNetworkStatus)
      window.removeEventListener('offline', updateNetworkStatus)
      if (connection && connection.removeEventListener) {
        connection.removeEventListener('change', updateNetworkStatus)
      }
    }
  }, [])

  return status
}
