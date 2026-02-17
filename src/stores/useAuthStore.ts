import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api } from '../services/api'

interface User {
    id: string
    name: string
    role: 'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER' | 'KITCHEN'
    avatar?: string
}

interface AuthState {
    user: User | null
    isLoading: boolean
    error: string | null
    login: (pin: string) => Promise<void>
    logout: () => Promise<void>
    checkSession: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            isLoading: false,
            error: null,

            login: async (pin: string) => {
                set({ isLoading: true, error: null })
                try {
                    const response = await api.post<{ user: User }>('/auth/login', { pin })
                    set({ user: response.user, isLoading: false })
                } catch (e: unknown) {
                    const error = e instanceof Error ? e.message : 'Login failed'
                    set({ error, isLoading: false })
                    throw e
                }
            },

            logout: async () => {
                await api.post('/auth/logout')
                set({ user: null })
            },

            checkSession: async () => {
                try {
                    const response = await api.get<{ user: User | null }>('/auth/session')
                    set({ user: response.user })
                } catch {
                    set({ user: null })
                }
            }
        }),
        { name: 'jetgest2-auth' }
    )
)
