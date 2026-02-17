const API_BASE = '/api'

class ApiService {
    async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        })

        if (!res.ok) {
            const error = await res.json().catch(() => ({ message: 'API Error' }))
            throw new Error(error.message || error.error || 'API Error')
        }

        return res.json()
    }

    get<T>(endpoint: string): Promise<T> {
        return this.request<T>(endpoint)
    }

    post<T>(endpoint: string, data?: unknown): Promise<T> {
        return this.request<T>(endpoint, {
            method: 'POST',
            body: data ? JSON.stringify(data) : undefined
        })
    }

    patch<T>(endpoint: string, data: unknown): Promise<T> {
        return this.request<T>(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        })
    }

    delete<T>(endpoint: string): Promise<T> {
        return this.request<T>(endpoint, { method: 'DELETE' })
    }
}

export const api = new ApiService()
