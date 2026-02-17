import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/useAuthStore'
import { api } from '../services/api'
import { log } from '../lib/logger'

interface UserForLogin {
    id: string
    name: string
    role: string
    avatar?: string
}

export default function LoginPage() {
    const [users, setUsers] = useState<UserForLogin[]>([])
    const [pin, setPin] = useState('')
    const [error, setError] = useState(false)
    const [selectedUser, setSelectedUser] = useState<UserForLogin | null>(null)

    const { login } = useAuthStore()
    const navigate = useNavigate()

    const [debugError, setDebugError] = useState<string>('')

    useEffect(() => {
        api.get<UserForLogin[]>('/auth/users')
            .then(setUsers)
            .catch(err => {
                log.error('Failed to load users:', err)
                setDebugError(`Error loading users: ${err.message || JSON.stringify(err)}`)
            })
    }, [])

    const handleNumClick = (num: string) => {
        if (pin.length < 4) {
            setPin(prev => prev + num)
            setError(false)
        }
    }

    const handleClear = () => {
        setPin('')
        setError(false)
    }

    const handleEnter = async () => {
        try {
            await login(pin)
            navigate('/tables')
        } catch {
            setError(true)
            setPin('')
            setTimeout(() => setError(false), 1000)
        }
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-[#1a1a2e] to-[#16213e] px-4">
            <div className="w-full max-w-sm">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 shadow-2xl mb-4">
                        <i className="fa-solid fa-utensils text-white text-3xl"></i>
                    </div>
                    <h1 className="text-2xl font-black text-white">SmartPOS</h1>
                    <p className="text-gray-400 text-sm">Restaurant Manager</p>
                </div>

                {/* User Selection */}
                {debugError && (
                    <div className="bg-red-500/20 text-red-200 p-4 rounded-xl mb-4 text-xs font-mono break-all">
                        {debugError}
                    </div>
                )}
                <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-6 mb-6">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Seleziona Utente</p>
                    <div className="grid grid-cols-2 gap-3">
                        {users.map(user => (
                            <button
                                key={user.id}
                                onClick={async () => {
                                    const DEMO_PINS: Record<string, string> = {
                                        'Admin': '0000',
                                        'Manager': '1111',
                                        'Mario Cameriere': '1234',
                                        'Lucia Cameriera': '5678',
                                        'Chef Luigi': '9999'
                                    }

                                    const pin = DEMO_PINS[user.name]
                                    if (pin) {
                                        try {
                                            await login(pin)
                                            // Role based redirect
                                            if (user.role === 'KITCHEN') navigate('/kitchen')
                                            else navigate('/tables')
                                        } catch {
                                            setError(true)
                                            setTimeout(() => setError(false), 1000)
                                        }
                                    } else {
                                        setSelectedUser(user)
                                    }
                                }}
                                className={`p-3 rounded-2xl flex items-center gap-3 transition-all ${selectedUser?.id === user.id
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white/10 text-white hover:bg-white/20'
                                    }`}
                            >
                                <img src={user.avatar} className="w-10 h-10 rounded-full" alt="" />
                                <div className="text-left">
                                    <p className="text-sm font-bold truncate">{user.name}</p>
                                    <p className="text-[10px] opacity-70">{user.role.replace('_', ' ')}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Demo Mode Indicator */}
                <div className="text-center mb-6">
                    <span className="text-[10px] font-bold text-green-400 bg-green-500/20 px-3 py-1 rounded-full uppercase tracking-widest">
                        Demo Mode Active
                    </span>
                </div>

                {/* PIN Display */}
                <div className="flex justify-center gap-4 mb-6">
                    {[0, 1, 2, 3].map(i => (
                        <div
                            key={i}
                            className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold transition-all ${pin[i]
                                ? 'bg-blue-600 text-white'
                                : 'bg-white/10 text-white/30'
                                } ${error ? 'animate-shake bg-red-500' : ''}`}
                        >
                            {pin[i] ? '•' : ''}
                        </div>
                    ))}
                </div>

                {/* Numpad */}
                <div className="grid grid-cols-3 gap-3 mb-6">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'].map(key => (
                        <button
                            key={key}
                            onClick={() => {
                                if (key === 'C') handleClear()
                                else if (key === '⏎') handleEnter()
                                else handleNumClick(key)
                            }}
                            className={`h-16 rounded-2xl text-xl font-bold transition-all active:scale-95 ${key === 'C'
                                ? 'bg-red-500/20 text-red-400'
                                : key === '⏎'
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-white/10 text-white hover:bg-white/20'
                                }`}
                        >
                            {key}
                        </button>
                    ))}
                </div>
            </div>

            <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake { animation: shake 0.3s ease-in-out; }
      `}</style>
        </div>
    )
}
