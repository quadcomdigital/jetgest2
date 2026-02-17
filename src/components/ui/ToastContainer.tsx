import React from 'react'
import { useToastStore, Toast } from '../../stores/useToastStore'

const iconMap = {
    success: 'fa-check-circle',
    error: 'fa-times-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
}

const colorMap = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    warning: 'bg-amber-500',
    info: 'bg-blue-500'
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: () => void }) {
    return (
        <div
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-white shadow-lg animate-slide-in ${colorMap[toast.type]}`}
            onClick={onRemove}
        >
            <i className={`fa-solid ${iconMap[toast.type]} text-lg`}></i>
            <span className="text-sm font-medium flex-1">{toast.message}</span>
            <button className="opacity-70 hover:opacity-100">
                <i className="fa-solid fa-xmark"></i>
            </button>
        </div>
    )
}

export function ToastContainer() {
    const { toasts, removeToast } = useToastStore()

    if (toasts.length === 0) return null

    return (
        <div className="fixed bottom-24 lg:bottom-6 left-4 right-4 lg:left-auto lg:right-6 z-[200] flex flex-col gap-2 lg:w-80">
            {toasts.map(toast => (
                <ToastItem
                    key={toast.id}
                    toast={toast}
                    onRemove={() => removeToast(toast.id)}
                />
            ))}

            <style>{`
        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
        </div>
    )
}

export default ToastContainer
