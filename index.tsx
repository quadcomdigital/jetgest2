import React from 'react'
import ReactDOM from 'react-dom/client'
import { AppRouter } from './src/router'
import './index.css'
import { registerSW } from 'virtual:pwa-register'

// Register Service Worker
registerSW({
  onNeedRefresh() {
    if (confirm('New update available. Reload now?')) {
      window.location.reload()
    }
  },
  onOfflineReady() {
    console.log('App ready for offline use.')
  },
})

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error("Could not find root element to mount to")
}

const root = ReactDOM.createRoot(rootElement)
root.render(
  <React.StrictMode>
    <AppRouter />
  </React.StrictMode>
)
