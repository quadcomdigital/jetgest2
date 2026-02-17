import { useEffect, useRef, useState } from 'react'

// Get WebSocket URL with protocol support for both dev and production
const getWebSocketUrl = (): string => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    // Support environment variable for custom WS host, otherwise use current host with adjusted port
    const host = import.meta.env.VITE_WS_HOST || window.location.host.replace(':5173', ':3020')
    return `${protocol}//${host}/ws`
}

// Get session token from auth cookie
const getSessionToken = (): string | null => {
    const cookies = document.cookie.split(';')
    const authCookie = cookies.find(c => c.trim().startsWith('auth_session='))
    if (authCookie) {
        const value = authCookie.split('=')[1]
        return value ? decodeURIComponent(value) : null
    }
    return null
}

interface UseKitchenSoundOptions {
    enabled: boolean
    onNewOrder?: () => void
}

export function useKitchenSound({ enabled, onNewOrder }: UseKitchenSoundOptions) {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const wsRef = useRef<WebSocket | null>(null)
    const [isConnected, setIsConnected] = useState(false)
    const reconnectAttemptsRef = useRef(0)

    const MAX_RECONNECT_DELAY = 30000 // 30 seconds
    const BASE_RECONNECT_DELAY = 3000 // 3 seconds

    // Initialize audio
    useEffect(() => {
        // Create audio element with fallback
        audioRef.current = new Audio()
        audioRef.current.volume = 0.6

        // Try to load kitchen bell sound, fallback to beep
        const sounds = [
            '/sounds/kitchen-bell.mp3',
            'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2eleT84LFqz3tyuaC0dSonP4KxnJBVKqePjpGcrGjWP1OGmdScSPZHW4ql0MxAogc7eoHUvDCJ/0N+ldTIPG3bK3qF3MQoVa8beoXgxCRBjwd2geTIMCl2836B6MgoHWLzeoXszCQVSt96iezMIAky136J8NAcBR7HeoX00BgBDrd6hfjQGAD+q3aJ/NAYAPKbdon80BgA4o92igDUGADWg3aKBNQUAMp3dooI1BQAwmt2igjUFAC6X3aKDNQUAK5TdooM1BQAoke2ig='
        ]

        audioRef.current.src = sounds[0]
        audioRef.current.onerror = () => {
            if (audioRef.current) {
                audioRef.current.src = sounds[1]
            }
        }

        return () => {
            if (audioRef.current) {
                audioRef.current.pause()
                audioRef.current = null
            }
        }
    }, [])

    // WebSocket connection
    useEffect(() => {
        if (!enabled) {
            if (wsRef.current) {
                wsRef.current.close()
                wsRef.current = null
            }
            return
        }

        const connect = () => {
            // Check for session token before attempting connection
            const token = getSessionToken()
            if (!token) {
                console.warn('🔌 No auth token available - Kitchen sound WebSocket connection deferred until login')
                return
            }

            try {
                const wsUrl = getWebSocketUrl()
                const wsUrlWithToken = `${wsUrl}?token=${token}`

                wsRef.current = new WebSocket(wsUrlWithToken)

                wsRef.current.onopen = () => {
                    setIsConnected(true)
                    console.log('🔌 Kitchen WebSocket connected')
                    reconnectAttemptsRef.current = 0 // Reset attempts on successful connection
                }

                wsRef.current.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data)

                        // Play sound on new orders
                        if (
                            data.type === 'NEW_TABLE_ORDER' ||
                            data.type === 'NEW_TAKEAWAY_ORDER' ||
                            data.type === 'KITCHEN_ORDER'
                        ) {
                            playSound()
                            onNewOrder?.()
                        }
                    } catch (e) {
                        console.error('Error parsing WS message:', e)
                    }
                }

                wsRef.current.onclose = () => {
                    setIsConnected(false)
                    reconnectAttemptsRef.current++
                    // Exponential backoff: 3s, 6s, 12s, 24s, max 30s
                    const delay = Math.min(
                        BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttemptsRef.current - 1),
                        MAX_RECONNECT_DELAY
                    )
                    console.log(`🔌 Kitchen WebSocket disconnected, reconnecting in ${delay / 1000}s... (attempt ${reconnectAttemptsRef.current})`)
                    setTimeout(connect, delay)
                }

                wsRef.current.onerror = () => {
                    setIsConnected(false)
                }
            } catch (e) {
                console.error('WebSocket connection error:', e)
                reconnectAttemptsRef.current++
                const delay = Math.min(
                    BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttemptsRef.current - 1),
                    MAX_RECONNECT_DELAY
                )
                setTimeout(connect, delay)
            }
        }

        connect()

        return () => {
            if (wsRef.current) {
                wsRef.current.close()
                wsRef.current = null
            }
        }
    }, [enabled, onNewOrder])

    const playSound = () => {
        if (enabled && audioRef.current) {
            audioRef.current.currentTime = 0
            audioRef.current.play().catch((e) => {
                console.warn('Could not play sound:', e)
            })
        }
    }

    return {
        playSound,
        isConnected
    }
}
