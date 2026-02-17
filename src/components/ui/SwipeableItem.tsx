import React, { useRef, useState } from 'react'
import { hapticPress } from '../../utils/haptic'

interface SwipeableItemProps {
    children: React.ReactNode
    onSwipeLeft?: () => void   // Delete action
    onSwipeRight?: () => void  // Note action
    leftContent?: React.ReactNode
    rightContent?: React.ReactNode
    disabled?: boolean
}

const SWIPE_THRESHOLD = 80

export function SwipeableItem({
    children,
    onSwipeLeft,
    onSwipeRight,
    leftContent,
    rightContent,
    disabled = false
}: SwipeableItemProps) {
    const [offset, setOffset] = useState(0)
    const [isDragging, setIsDragging] = useState(false)
    const startX = useRef(0)
    const currentX = useRef(0)

    const handleTouchStart = (e: React.TouchEvent) => {
        if (disabled) return
        startX.current = e.touches[0].clientX
        currentX.current = startX.current
        setIsDragging(true)
    }

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging || disabled) return
        currentX.current = e.touches[0].clientX
        const diff = currentX.current - startX.current

        // Limit swipe range
        const clampedDiff = Math.max(-120, Math.min(120, diff))
        setOffset(clampedDiff)
    }

    const handleTouchEnd = () => {
        if (!isDragging || disabled) return
        setIsDragging(false)

        if (offset < -SWIPE_THRESHOLD && onSwipeLeft) {
            hapticPress()
            onSwipeLeft()
        } else if (offset > SWIPE_THRESHOLD && onSwipeRight) {
            hapticPress()
            onSwipeRight()
        }

        // Reset with animation
        setOffset(0)
    }

    const bgColor = offset < 0 ? 'bg-red-500' : offset > 0 ? 'bg-amber-500' : ''

    return (
        <div className="relative overflow-hidden rounded-xl">
            {/* Background actions */}
            <div className={`absolute inset-0 flex items-center justify-between px-4 ${bgColor}`}>
                {/* Left side (swipe right reveals) */}
                <div className={`transition-opacity ${offset > 30 ? 'opacity-100' : 'opacity-0'}`}>
                    {rightContent || (
                        <div className="text-white">
                            <i className="fa-solid fa-pen text-lg"></i>
                        </div>
                    )}
                </div>

                {/* Right side (swipe left reveals) */}
                <div className={`transition-opacity ${offset < -30 ? 'opacity-100' : 'opacity-0'}`}>
                    {leftContent || (
                        <div className="text-white">
                            <i className="fa-solid fa-trash text-lg"></i>
                        </div>
                    )}
                </div>
            </div>

            {/* Main content */}
            <div
                className={`relative bg-white transition-transform ${isDragging ? '' : 'duration-200'}`}
                style={{ transform: `translateX(${offset}px)` }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {children}
            </div>
        </div>
    )
}

export default SwipeableItem
