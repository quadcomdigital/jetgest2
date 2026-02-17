// Production-safe development logger for JetGest2 Backend
// Only logs in development environment

const isDev = process.env.NODE_ENV === 'development'

export const log = {
    info: (message: string, ...args: any[]) => {
        if (isDev) {
            console.log(`[INFO] ${message}`, ...args)
        }
    },

    error: (message: string, ...args: any[]) => {
        // Always log errors, even in production
        console.error(`[ERROR] ${message}`, ...args)
    },

    warn: (message: string, ...args: any[]) => {
        if (isDev) {
            console.warn(`[WARN] ${message}`, ...args)
        }
    },

    debug: (message: string, ...args: any[]) => {
        if (isDev) {
            console.debug(`[DEBUG] ${message}`, ...args)
        }
    }
}

export default log