import React, { useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/useAuthStore'
import { useOrdersStore } from '../stores/useOrdersStore'
import DashboardSidebar from '../../components/DashboardSidebar'
import Header from '../../components/Header'
import BottomNav from '../../components/BottomNav'

// Map routes to ViewType enum values used by original components
const routeToViewType: Record<string, string> = {
    '/dashboard': 'DASHBOARD',
    '/tables': 'TAVOLI',
    '/orders': 'ORDINI',
    '/inventory': 'INVENTARIO',
    '/menu-builder': 'MENU_BUILDER',
    '/customers': 'CLIENTI',
    '/history': 'STORICO',
    '/users': 'USER_MANAGEMENT',
    '/settings': 'IMPOSTAZIONI',
    '/takeaway': 'ASPORTI',
    '/kitchen': 'CUCINA',
    '/cash-register': 'CASSA'
}

export default function MainLayout() {
    const { user, logout } = useAuthStore()
    const navigate = useNavigate()
    const location = useLocation()

    const currentPath = location.pathname.split('/')[1] || 'tables'
    const currentView = routeToViewType[`/${currentPath}`] || 'TAVOLI'

    const handleViewChange = (viewType: string) => {
        const route = Object.entries(routeToViewType).find(([_, v]) => v === viewType)?.[0]
        if (route) navigate(route)
    }

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    // Transform user for original components
    const userForComponents = user ? {
        id: user.id,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        pin: '' // Not needed for display
    } : null

    return (
        <div className="flex flex-col lg:flex-row h-screen w-screen overflow-hidden bg-[#fafafa] text-gray-900 select-none">
            {/* Desktop Sidebar */}
            <div className="hidden lg:block">
                <DashboardSidebar
                    activeView={currentView}
                    onViewChange={handleViewChange}
                    currentUser={userForComponents as any}
                    onLogout={handleLogout}
                />
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
                <Header currentUser={userForComponents as any} onLogout={handleLogout} />

                <div className="flex-1 overflow-hidden flex flex-col">
                    <Outlet />
                </div>

                {/* Mobile Bottom Nav */}
                <div className="lg:hidden">
                    <BottomNav
                        activeView={currentView}
                        onViewChange={handleViewChange}
                        currentUser={userForComponents as any}
                    />
                </div>
            </div>
        </div>
    )
}
