import { create } from 'zustand'
import { api } from '../services/api'
import { log } from '../lib/logger'

interface Settings {
    id: string
    printerName: string
    printerIp: string
    paperWidth: string
    headerText: string
    footerText: string
    autoPrintKitchen: boolean
    // Printing
    receiptTemplate?: 'standard' | 'compact' | 'detailed' | 'custom'
    customReceiptTemplate?: string
    receiptFontSize?: 'small' | 'normal' | 'large'
    showSubtotals?: boolean
    showItemNotes?: boolean
    // UX
    appLogoUrl?: string
    primaryColor?: string
}

interface SettingsState {
    settings: Settings | null
    isLoading: boolean
    error: string | null
    fetchSettings: () => Promise<void>
    updateSettings: (data: Partial<Settings>) => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set) => ({
    settings: null,
    isLoading: false,
    error: null,

    fetchSettings: async () => {
        log.db('fetchSettings called')
        set({ isLoading: true, error: null })
        try {
            const settings = await api.get<Settings>('/settings')
            log.db('Settings fetched:', settings)
            set({ settings, isLoading: false })
        } catch (e: any) {
            // 401 is expected when user is not authenticated - don't log as error
            if (e.message?.includes('Unauthorized')) {
                log.db('Settings fetch skipped - user not authenticated')
            } else {
                log.error('Failed to fetch settings:', e)
            }
            set({ error: e.message, isLoading: false })
        }
    },

    updateSettings: async (data) => {
        log.db('updateSettings called with:', data)
        try {
            const settings = await api.put('/settings', data)
            log.db('Settings updated, response:', settings)
            set({ settings })
        } catch (e: any) {
            log.error('Failed to update settings:', e)
            throw e
        }
    }
}))
