import React from 'react';
import { useSettingsStore } from '../src/stores/useSettingsStore';
import { applyTheme } from '../src/utils/theme';

export const ThemeDebugPanel: React.FC = () => {
    const { settings } = useSettingsStore();
    const [testColor, setTestColor] = React.useState('#ff0000');

    return (
        <div className="fixed bottom-4 right-4 bg-white shadow-2xl rounded-2xl p-6 border-4 border-purple-500 z-[9999] max-w-sm">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-gray-900">🔧 Theme Debug</h3>
                <button
                    onClick={() => {
                        const panel = document.querySelector('[data-debug-panel]');
                        if (panel) panel.remove();
                    }}
                    className="w-6 h-6 rounded bg-red-500 text-white text-xs font-bold"
                >
                    ✕
                </button>
            </div>

            <div className="space-y-3 text-xs">
                <div>
                    <strong>Settings loaded:</strong>{' '}
                    <span className={settings ? 'text-green-600' : 'text-red-600'}>
                        {settings ? '✓ Yes' : '✗ No'}
                    </span>
                </div>

                <div>
                    <strong>Primary Color:</strong>{' '}
                    <code className="bg-gray-100 px-2 py-1 rounded">
                        {settings?.primaryColor || 'undefined'}
                    </code>
                    {settings?.primaryColor && (
                        <div
                            className="inline-block ml-2 w-6 h-6 rounded border-2 border-gray-300"
                            style={{ backgroundColor: settings.primaryColor }}
                        />
                    )}
                </div>

                <div>
                    <strong>Style Element:</strong>{' '}
                    <span className={document.getElementById('dynamic-theme-override') ? 'text-green-600' : 'text-red-600'}>
                        {document.getElementById('dynamic-theme-override') ? '✓ Injected' : '✗ Missing'}
                    </span>
                </div>

                <div className="pt-3 border-t border-gray-200">
                    <strong>Test Color:</strong>
                    <div className="flex gap-2 mt-2">
                        <input
                            type="color"
                            value={testColor}
                            onChange={(e) => setTestColor(e.target.value)}
                            className="w-12 h-8 rounded cursor-pointer"
                        />
                        <button
                            onClick={() => {
                                console.log('[Debug Panel] Manually applying color:', testColor);
                                applyTheme(testColor);
                            }}
                            className="flex-1 bg-purple-600 text-white px-3 py-1 rounded font-bold text-xs"
                        >
                            Apply Test Color
                        </button>
                    </div>
                </div>

                <div className="pt-3 border-t border-gray-200">
                    <strong>Check Console:</strong>
                    <p className="text-gray-500 mt-1">
                        Open DevTools (F12) and check console for [ThemeManager] and [applyTheme] logs
                    </p>
                </div>

                <div className="pt-3 border-t border-gray-200">
                    <strong>Sample Elements:</strong>
                    <div className="space-y-2 mt-2">
                        <div className="bg-blue-600 text-white px-3 py-2 rounded text-center font-bold">
                            bg-blue-600
                        </div>
                        <div className="text-blue-600 text-center font-bold">
                            text-blue-600
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
