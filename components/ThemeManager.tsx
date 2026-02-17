import React, { useEffect } from 'react';
import { useSettingsStore } from '../src/stores/useSettingsStore';
import { useAuthStore } from '../src/stores/useAuthStore';
import { applyTheme } from '../src/utils/theme';

export const ThemeManager: React.FC = () => {
    const { settings, fetchSettings } = useSettingsStore();
    const { user } = useAuthStore();

    console.log('[ThemeManager] === COMPONENT RENDERED ===');
    console.log('[ThemeManager] Current settings:', settings);
    console.log('[ThemeManager] Primary color:', settings?.primaryColor);

    // Fetch settings on mount only if user is authenticated
    useEffect(() => {
        console.log('[ThemeManager] Mount useEffect running');
        if (!settings && user) {
            console.log('[ThemeManager] No settings found, fetching...');
            fetchSettings();
        } else if (!user) {
            console.log('[ThemeManager] User not authenticated, skipping settings fetch');
        } else {
            console.log('[ThemeManager] Settings already loaded:', settings);
        }
    }, [fetchSettings, settings, user]);

    // Apply theme whenever settings change
    useEffect(() => {
        console.log('[ThemeManager] === Settings useEffect triggered ===');
        console.log('[ThemeManager] Settings object:', settings);
        console.log('[ThemeManager] Primary color value:', settings?.primaryColor);

        if (settings?.primaryColor) {
            console.log('[ThemeManager] ✓ Applying theme with color:', settings.primaryColor);
            applyTheme(settings.primaryColor);
            console.log('[ThemeManager] ✓ Theme applied successfully');
        } else {
            console.warn('[ThemeManager] ✗ No primaryColor in settings, skipping theme application');
            console.log('[ThemeManager] Settings structure:', JSON.stringify(settings, null, 2));
        }
    }, [settings]);

    console.log('[ThemeManager] === Render complete ===');
    return null;
};
