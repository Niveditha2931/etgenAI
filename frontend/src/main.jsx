import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { Toaster } from 'react-hot-toast'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: '#1a1a27',
          color: '#e2e8f0',
          border: '1px solid rgba(99,102,241,0.3)',
          borderRadius: '10px',
        },
        success: { iconTheme: { primary: '#34d399', secondary: '#1a1a27' } },
        error: { iconTheme: { primary: '#f87171', secondary: '#1a1a27' } },
      }}
    />
  </React.StrictMode>
)
