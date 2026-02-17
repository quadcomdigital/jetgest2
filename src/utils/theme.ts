import { log } from '../lib/logger'

export const hexToRgb = (hex: string): { r: number, g: number, b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

// Lighten/Darken color by percent (positive puts white, negative puts black)
export const adjustBrightness = (hex: string, percent: number): string => {
    let r = parseInt(hex.substring(1, 3), 16);
    let g = parseInt(hex.substring(3, 5), 16);
    let b = parseInt(hex.substring(5, 7), 16);

    // If percent > 0, mix with white (tint) -> Actually simple brightness adjustment:
    // New = Old + (255 - Old) * percent

    // If percent < 0, mix with black (shade) 
    // New = Old * (1 + percent)

    if (percent > 0) {
        r = Math.round(r + (255 - r) * percent);
        g = Math.round(g + (255 - g) * percent);
        b = Math.round(b + (255 - b) * percent);
    } else {
        r = Math.round(r * (1 + percent));
        g = Math.round(g * (1 + percent));
        b = Math.round(b * (1 + percent));
    }

    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));

    const rr = (r.toString(16).length === 1) ? "0" + r.toString(16) : r.toString(16);
    const gg = (g.toString(16).length === 1) ? "0" + g.toString(16) : g.toString(16);
    const bb = (b.toString(16).length === 1) ? "0" + b.toString(16) : b.toString(16);

    return "#" + rr + gg + bb;
}

export const applyTheme = (primaryColor: string) => {
    log.db('applyTheme called with color:', primaryColor)

    if (!primaryColor) {
        log.warn('applyTheme: No primaryColor provided, returning early')
        return
    }

    const root = document.documentElement;

    // Set CSS variables
    root.style.setProperty('--color-primary', primaryColor);
    root.style.setProperty('--color-primary-light', adjustBrightness(primaryColor, 0.2));
    root.style.setProperty('--color-primary-dark', adjustBrightness(primaryColor, -0.2));
    root.style.setProperty('--color-primary-50', adjustBrightness(primaryColor, 0.9));
    root.style.setProperty('--color-primary-100', adjustBrightness(primaryColor, 0.8));
    root.style.setProperty('--color-info', primaryColor);

    log.db('applyTheme: CSS variables set on :root')

    const rgb = hexToRgb(primaryColor);
    if (rgb) {
        root.style.setProperty('--shadow-primary', `0 4px 14px 0 rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.3)`);
    }

    // CRITICAL: Inject a dynamic stylesheet to override Tailwind classes
    // This ensures the theme actually applies regardless of Tailwind CDN behavior
    const styleId = 'dynamic-theme-override';
    let styleElement = document.getElementById(styleId) as HTMLStyleElement;

    if (!styleElement) {
        log.db('applyTheme: Creating new style element')
        styleElement = document.createElement('style');
        styleElement.id = styleId;
        document.head.appendChild(styleElement);
    } else {
        log.db('applyTheme: Updating existing style element')
    }

    // Generate CSS that overrides all blue-* utilities with the primary color
    const primaryDark = adjustBrightness(primaryColor, -0.2);
    const primaryLight = adjustBrightness(primaryColor, 0.2);
    const primary50 = adjustBrightness(primaryColor, 0.9);
    const primary100 = adjustBrightness(primaryColor, 0.8);

    const cssContent = `
        /* Dynamic Theme Override - DO NOT EDIT MANUALLY */
        /* Generated at: ${new Date().toISOString()} */
        /* Primary Color: ${primaryColor} */
        
        .bg-blue-600 { background-color: ${primaryColor} !important; }
        .bg-blue-700 { background-color: ${primaryDark} !important; }
        .bg-blue-500 { background-color: ${primaryColor} !important; }
        .bg-blue-50 { background-color: #f8fafc !important; }
        .bg-blue-100 { background-color: #f1f5f9 !important; }
        
        .text-blue-600 { color: ${primaryColor} !important; }
        .text-blue-700 { color: ${primaryDark} !important; }
        .text-blue-500 { color: ${primaryColor} !important; }
        
        .border-blue-500 { border-color: ${primaryColor} !important; }
        .border-blue-600 { border-color: ${primaryColor} !important; }
        .border-blue-200 { border-color: ${primary100} !important; }
        
        .hover\\:bg-blue-700:hover { background-color: ${primaryDark} !important; }
        .hover\\:bg-blue-600:hover { background-color: ${primaryColor} !important; }
        .hover\\:bg-blue-100:hover { background-color: #f1f5f9 !important; }
        .hover\\:bg-blue-50:hover { background-color: #f8fafc !important; }
        
        .hover\\:text-blue-600:hover { color: ${primaryColor} !important; }
        .hover\\:text-blue-700:hover { color: ${primaryDark} !important; }
        
        .focus\\:ring-blue-600\\/20:focus { --tw-ring-color: ${primaryColor}33 !important; }
        .focus\\:ring-blue-100:focus { --tw-ring-color: ${primary100} !important; }
        
        .shadow-blue-200 { --tw-shadow-color: ${primary100} !important; }
        .shadow-blue-500\\/20 { --tw-shadow-color: ${primaryColor}33 !important; }
        
        .from-blue-600 { --tw-gradient-from: ${primaryColor} !important; }
        .to-blue-700 { --tw-gradient-to: ${primaryDark} !important; }
        
        .group-focus-within\\:text-blue-600 .group:focus-within { color: ${primaryColor} !important; }
        
        /* Active states */
        .active\\:bg-blue-50:active { background-color: ${primary50} !important; }
        .active\\:text-blue-600:active { color: ${primaryColor} !important; }
    `;

    styleElement.textContent = cssContent;
    log.db('applyTheme: Style element updated with', cssContent.split('\n').length, 'lines of CSS')
    log.success('Theme application complete!')
}
