import React from 'react'
import { useUsers } from '../hooks/useUsers'
import UserManagementView from '../../components/UserManagementView'
import { useAuthStore } from '../stores/useAuthStore'
import { User } from '../types'

export default function UsersPage() {
    const { users } = useUsers()
    const { user: currentUser } = useAuthStore()

    const handleAddUser = async (user: User) => {
        try {
            // API call would be implemented here
            log.success('User added successfully')
        } catch (error) {
            log.error('Failed to add user:', error)
        }
    }

    const handleUpdateUser = async (user: User) => {
        try {
            // API call would be implemented here
            log.success('User updated successfully')
        } catch (error) {
            log.error('Failed to update user:', error)
        }
    }

    const handleDeleteUser = async (id: string) => {
        try {
            // API call would be implemented here
            log.success('User deleted successfully')
        } catch (error) {
            log.error('Failed to delete user:', error)
        }
    }

    // Transform users for component
    const usersForComponent = users.map(u => ({
        ...u,
        pin: '****' // Hidden
    }))

    return (
        <UserManagementView
            users={usersForComponent}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            currentUserId={currentUser?.id || ''}
        />
    )
}
