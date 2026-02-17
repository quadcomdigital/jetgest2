import React, { useEffect, useState } from 'react'
import { useSettingsStore } from '../stores/useSettingsStore'
import SettingsView from '../../components/SettingsView'
import { Settings } from '../types'

export default function SettingsPage() {
    const { settings, fetchSettings, updateSettings } = useSettingsStore()

    useEffect(() => {
        fetchSettings()
    }, [fetchSettings])

    const handleSave = async (config: Settings) => {
        await updateSettings(config)
    }

    // Transform to match original component interface
    const configForComponent = settings ? {
        printerName: settings.printerName,
        ipAddress: settings.printerIp,
        paperWidth: settings.paperWidth,
        headerText: settings.headerText,
        footerText: settings.footerText,
        autoPrintKitchen: settings.autoPrintKitchen
    } : {
        printerName: '',
        ipAddress: '',
        paperWidth: '80mm',
        headerText: '',
        footerText: '',
        autoPrintKitchen: true
    }

    return <SettingsView config={configForComponent} onSave={handleSave} />
}
