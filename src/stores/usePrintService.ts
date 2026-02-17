import { create } from 'zustand'
import { api } from '../services/api'

interface PrintService {
    // Print kitchen ticket for order
    printKitchenTicket: (orderId: string) => Promise<{ success: boolean; printJobs: any[] }>

    // Print full receipt
    printReceipt: (orderId: string) => Promise<{ success: boolean; content: string }>

    // Print split receipt (selected items)
    printSplitReceipt: (orderId: string, itemIds: string[], splitIndex?: number, totalSplits?: number) => Promise<{ success: boolean; content: string }>

    // Get print preview HTML
    getPreview: (type: 'receipt' | 'kitchen', orderId: string) => Promise<{ html: string }>

    // Reprint from log
    reprint: (logId: string) => Promise<{ success: boolean; content: string }>

    // Get print logs for order
    getPrintLogs: (orderId: string) => Promise<any[]>
}

export const usePrintService = create<PrintService>(() => ({
    printKitchenTicket: async (orderId) => {
        return await api.post('/print/kitchen-ticket', { orderId })
    },

    printReceipt: async (orderId) => {
        return await api.post('/print/receipt', { orderId })
    },

    printSplitReceipt: async (orderId, itemIds, splitIndex = 1, totalSplits = 1) => {
        return await api.post('/print/receipt-split', { orderId, itemIds, splitIndex, totalSplits })
    },

    getPreview: async (type, orderId) => {
        return await api.get(`/print/preview/${type}/${orderId}`)
    },

    reprint: async (logId) => {
        return await api.post(`/print/reprint/${logId}`, {})
    },

    getPrintLogs: async (orderId) => {
        return await api.get(`/print/logs/${orderId}`)
    }
}))
