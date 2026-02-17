import { useEffect, useState } from 'react'
import { api } from '../services/api'

interface User {
    id: string
    name: string
    role: 'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER'
    avatar?: string
}

export function useUsers() {
    const [users, setUsers] = useState<User[]>([])
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        const fetchUsers = async () => {
            setIsLoading(true)
            try {
                const data = await api.get<User[]>('/auth/users')
                setUsers(data)
            } finally {
                setIsLoading(false)
            }
        }
        fetchUsers()
    }, [])

    return { users, isLoading }
}
