import React from 'react'
import { hapticPress } from '../../utils/haptic'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    loading?: boolean
    icon?: string
    haptic?: boolean
}

const variantClasses = {
    primary: 'bg-[#2563eb] text-white shadow-lg shadow-blue-200 hover:bg-blue-700 active:bg-blue-800',
    secondary: 'bg-gray-800 text-white hover:bg-gray-900 active:bg-black',
    danger: 'bg-red-500 text-white hover:bg-red-600 active:bg-red-700',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100 active:bg-gray-200'
}

const sizeClasses = {
    sm: 'h-10 px-4 text-xs',
    md: 'h-12 px-6 text-sm',
    lg: 'h-14 px-8 text-base'
}

export function Button({
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    haptic = true,
    className = '',
    disabled,
    onClick,
    children,
    ...props
}: ButtonProps) {
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (haptic && !disabled) {
            hapticPress()
        }
        onClick?.(e)
    }

    return (
        <button
            className={`
        inline-flex items-center justify-center gap-2
        font-bold uppercase tracking-widest
        rounded-2xl
        transition-all duration-150
        active:scale-[0.97]
        disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${className}
      `}
            disabled={disabled || loading}
            onClick={handleClick}
            {...props}
        >
            {loading ? (
                <i className="fa-solid fa-spinner fa-spin"></i>
            ) : icon ? (
                <i className={`fa-solid ${icon}`}></i>
            ) : null}
            {children && <span>{children}</span>}
        </button>
    )
}

export default Button
