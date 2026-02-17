import React from 'react'
import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from './stores/useAuthStore'
import { ToastContainer } from './components/ui/ToastContainer'
import { ThemeManager } from '../components/ThemeManager'

// Pages
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import TablesPage from './pages/TablesPage'
import OrdersPage from './pages/OrdersPage'
import InventoryPage from './pages/InventoryPage'
import CustomersPage from './pages/CustomersPage'
import SettingsPage from './pages/SettingsPage'
import HistoryPage from './pages/HistoryPage'
import MenuBuilderPage from './pages/MenuBuilderPage'
import UsersPage from './pages/UsersPage'
import TakeawayPage from './pages/TakeawayPage'
import KitchenPage from './pages/KitchenPage'
import CashRegisterPage from './pages/CashRegisterPage'

// Layouts
import MainLayout from './layouts/MainLayout'

type UserRole = 'SUPER_ADMIN' | 'SHOP_MANAGER' | 'WAITER' | 'KITCHEN'

interface ProtectedRouteProps {
    allowedRoles?: UserRole[]
}

/**
 * ProtectedRoute component that checks authentication and role-based access
 */
function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
    const { user } = useAuthStore()

    // Not logged in -> redirect to login
    if (!user) {
        return <Navigate to="/login" replace />
    }

    // Role check (if roles specified)
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // KITCHEN goes to kitchen, Waiters to tables, others to dashboard
        let fallback = '/dashboard'
        if (user.role === 'KITCHEN') fallback = '/kitchen'
        else if (user.role === 'WAITER') fallback = '/tables'
        return <Navigate to={fallback} replace />
    }

    return <Outlet />
}

/**
 * Public route - redirects authenticated users away from login
 */
function PublicRoute() {
    const { user } = useAuthStore()

    if (user) {
        // Redirect based on role
        let destination = '/dashboard'
        if (user.role === 'KITCHEN') destination = '/kitchen'
        else if (user.role === 'WAITER') destination = '/tables'
        return <Navigate to={destination} replace />
    }

    return <Outlet />
}

/**
 * Router configuration
 */
const router = createBrowserRouter([
    // Public routes
    {
        element: <PublicRoute />,
        children: [
            { path: '/login', element: <LoginPage /> },
        ]
    },

    // Protected routes with MainLayout
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <MainLayout />,
                children: [
                    // Dashboard - Admin/Manager only
                    {
                        path: '/dashboard',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER']} />,
                        children: [
                            { index: true, element: <DashboardPage /> }
                        ]
                    },

                    // Tables - All roles
                    { path: '/tables', element: <TablesPage /> },
                    { path: '/tavoli', element: <Navigate to="/tables" replace /> }, // Deprecated

                    // Orders with table slug
                    { path: '/orders', element: <OrdersPage /> },
                    { path: '/orders/:tableId', element: <OrdersPage /> },
                    { path: '/ordini', element: <Navigate to="/orders" replace /> }, // Deprecated
                    { path: '/ordini/:tableId', element: <Navigate to="/orders/$1" replace /> }, // Deprecated

                    // Inventory - Admin/Manager/Kitchen
                    {
                        path: '/inventory',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER', 'KITCHEN']} />,
                        children: [
                            { index: true, element: <InventoryPage /> }
                        ]
                    },
                    { path: '/inventario', element: <Navigate to="/inventory" replace /> }, // Deprecated

                    // Menu Builder - Admin/Manager only  
                    {
                        path: '/menu-builder',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER']} />,
                        children: [
                            { index: true, element: <MenuBuilderPage /> }
                        ]
                    },

                    // Customers - Admin/Manager only
                    {
                        path: '/customers',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER']} />,
                        children: [
                            { index: true, element: <CustomersPage /> }
                        ]
                    },
                    { path: '/clienti', element: <Navigate to="/customers" replace /> }, // Deprecated

                    // History - All roles
                    { path: '/history', element: <HistoryPage /> },
                    { path: '/storico', element: <Navigate to="/history" replace /> }, // Deprecated

                    // Takeaway - All roles
                    { path: '/takeaway', element: <TakeawayPage /> },
                    { path: '/asporti', element: <Navigate to="/takeaway" replace /> }, // Deprecated

                    // Kitchen - Kitchen role + Admin/Manager
                    {
                        path: '/kitchen',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER', 'KITCHEN']} />,
                        children: [
                            { index: true, element: <KitchenPage /> }
                        ]
                    },
                    { path: '/cucina', element: <Navigate to="/kitchen" replace /> }, // Deprecated

                    // Users - Admin only
                    {
                        path: '/users',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN']} />,
                        children: [
                            { index: true, element: <UsersPage /> }
                        ]
                    },
                    { path: '/utenti', element: <Navigate to="/users" replace /> }, // Deprecated

                    // Settings - Admin/Manager only
                    {
                        path: '/settings',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER']} />,
                        children: [
                            { index: true, element: <SettingsPage /> }
                        ]
                    },
                    { path: '/impostazioni', element: <Navigate to="/settings" replace /> }, // Deprecated

                    // Cash Register - Admin/Manager only
                    {
                        path: '/cash-register',
                        element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SHOP_MANAGER']} />,
                        children: [
                            { index: true, element: <CashRegisterPage /> }
                        ]
                    },
                    { path: '/cassa', element: <Navigate to="/cash-register" replace /> }, // Deprecated
                ]
            }
        ]
    },

    // Default redirect
    { path: '/', element: <Navigate to="/login" replace /> },
    { path: '*', element: <Navigate to="/login" replace /> }
])

export function AppRouter() {
    return (
        <>
            <ThemeManager />
            <RouterProvider router={router} />
            <ToastContainer />
        </>
    )
}

export default AppRouter
