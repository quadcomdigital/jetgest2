import { create } from 'zustand'

export interface Toast {
    id: string
    type: 'success' | 'error' | 'warning' | 'info'
    message: string
    duration?: number
}

interface ToastState {
    toasts: Toast[]
    addToast: (toast: Omit<Toast, 'id'>) => void
    removeToast: (id: string) => void
    success: (message: string) => void
    error: (message: string) => void
    warning: (message: string) => void
    info: (message: string) => void
}

export const useToastStore = create<ToastState>((set, get) => ({
    toasts: [],

    addToast: (toast) => {
        const id = Date.now().toString()
        const duration = toast.duration ?? 3000

        set((state) => ({
            toasts: [...state.toasts, { ...toast, id }]
        }))

        // Auto-remove after duration
        if (duration > 0) {
            setTimeout(() => {
                get().removeToast(id)
            }, duration)
        }
    },

    removeToast: (id) => {
        set((state) => ({
            toasts: state.toasts.filter(t => t.id !== id)
        }))
    },

    success: (message) => get().addToast({ type: 'success', message }),
    error: (message) => get().addToast({ type: 'error', message }),
    warning: (message) => get().addToast({ type: 'warning', message }),
    info: (message) => get().addToast({ type: 'info', message })
}))
