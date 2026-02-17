import React from 'react'

interface SkeletonProps {
    className?: string
    variant?: 'text' | 'circular' | 'rectangular' | 'rounded'
    width?: string | number
    height?: string | number
    animate?: boolean
}

export function Skeleton({
    className = '',
    variant = 'rectangular',
    width,
    height,
    animate = true
}: SkeletonProps) {
    const baseClass = 'bg-gray-200'
    const animateClass = animate ? 'animate-shimmer' : ''

    const variantClass = {
        text: 'rounded h-4',
        circular: 'rounded-full',
        rectangular: '',
        rounded: 'rounded-2xl'
    }[variant]

    const style: React.CSSProperties = {}
    if (width) style.width = typeof width === 'number' ? `${width}px` : width
    if (height) style.height = typeof height === 'number' ? `${height}px` : height

    return (
        <>
            <div
                className={`${baseClass} ${animateClass} ${variantClass} ${className}`}
                style={style}
            />
            <style>{`
        @keyframes shimmer {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
        .animate-shimmer {
          animation: shimmer 1.5s ease-in-out infinite;
        }
      `}</style>
        </>
    )
}

/**
 * Skeleton for product cards in menu grid
 */
export function ProductCardSkeleton() {
    return (
        <div className="bg-white rounded-[24px] md:rounded-[32px] overflow-hidden shadow-sm">
            <Skeleton variant="rectangular" className="h-32 sm:h-40 md:h-48" />
            <div className="p-3 md:p-5">
                <Skeleton variant="text" className="w-3/4 mb-2" />
                <Skeleton variant="text" className="w-1/2 h-6" />
            </div>
        </div>
    )
}

/**
 * Skeleton for table cards in floor plan
 */
export function TableCardSkeleton() {
    return (
        <div className="aspect-square rounded-[2rem] p-6">
            <Skeleton variant="rounded" className="w-full h-full" />
        </div>
    )
}

/**
 * Skeleton for cart items
 */
export function CartItemSkeleton() {
    return (
        <div className="flex items-center gap-3 p-3 bg-white rounded-xl">
            <Skeleton variant="circular" width={24} height={24} />
            <div className="flex-1">
                <Skeleton variant="text" className="w-2/3 mb-1" />
                <Skeleton variant="text" className="w-1/3 h-3" />
            </div>
            <Skeleton variant="text" className="w-12" />
        </div>
    )
}

export default Skeleton
