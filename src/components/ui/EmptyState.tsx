import React from 'react'

interface EmptyStateProps {
    icon?: string
    title: string
    description?: string
    action?: {
        label: string
        onClick: () => void
    }
    variant?: 'default' | 'subtle'
}

export function EmptyState({
    icon = 'fa-inbox',
    title,
    description,
    action,
    variant = 'default'
}: EmptyStateProps) {
    return (
        <div className={`flex flex-col items-center justify-center py-12 px-6 text-center ${variant === 'subtle' ? 'opacity-60' : ''
            }`}>
            {/* Icon with gradient background */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-6">
                <i className={`fa-solid ${icon} text-2xl text-gray-400`}></i>
            </div>

            {/* Title */}
            <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>

            {/* Description */}
            {description && (
                <p className="text-sm text-gray-500 max-w-xs mb-6">{description}</p>
            )}

            {/* Action Button */}
            {action && (
                <button
                    onClick={action.onClick}
                    className="px-6 py-3 bg-blue-600 text-white rounded-2xl text-sm font-bold uppercase tracking-wide hover:bg-blue-700 active:scale-95 transition-all"
                >
                    {action.label}
                </button>
            )}
        </div>
    )
}

/**
 * Empty state for cart/order
 */
export function EmptyCart({
    onResumeTakeaway,
    takeawayOrdersCount
}: {
    onResumeTakeaway?: () => void,
    takeawayOrdersCount?: number
}) {
    return (
        <div className="flex flex-col items-center justify-center py-12 px-6">
            <EmptyState
                icon="fa-basket-shopping"
                title="Carrello vuoto"
                description="Seleziona prodotti dal menu per iniziare un ordine"
                variant="subtle"
            />
            {takeawayOrdersCount ? takeawayOrdersCount > 0 && onResumeTakeaway && (
                <button
                    onClick={onResumeTakeaway}
                    className="mt-2 px-6 py-3 bg-orange-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-orange-200 transition-all active:scale-95 animate-fade-in"
                >
                    <i className="fa-solid fa-clock-rotate-left"></i>
                    Riprendi Asporto ({takeawayOrdersCount})
                </button>
            ) : null}
        </div>
    )
}

/**
 * Empty state for tables with no orders
 */
export function EmptyOrders() {
    return (
        <EmptyState
            icon="fa-receipt"
            title="Nessun ordine"
            description="Non ci sono ordini attivi al momento"
        />
    )
}

/**
 * Empty state for search results
 */
export function EmptySearch({ query }: { query: string }) {
    return (
        <EmptyState
            icon="fa-magnifying-glass"
            title="Nessun risultato"
            description={`Nessun prodotto trovato per "${query}"`}
        />
    )
}

export default EmptyState
