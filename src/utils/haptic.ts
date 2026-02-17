/**
 * Haptic Feedback Utility
 * Provides tactile feedback for touch interactions
 */

type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'error'

const patterns: Record<HapticType, number | number[]> = {
    light: 10,
    medium: 25,
    heavy: 50,
    success: [10, 50, 10],
    error: [50, 30, 50]
}

export function haptic(type: HapticType = 'light'): void {
    if (!navigator.vibrate) return

    try {
        navigator.vibrate(patterns[type])
    } catch {
        // Silently fail if vibration not supported
    }
}

/**
 * Play haptic feedback on button press
 */
export function hapticPress(): void {
    haptic('light')
}

/**
 * Play haptic feedback on successful action
 */
export function hapticSuccess(): void {
    haptic('success')
}

/**
 * Play haptic feedback on error
 */
export function hapticError(): void {
    haptic('error')
}
