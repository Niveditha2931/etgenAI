import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import AnomaliesPage from './pages/AnomaliesPage'
import RecommendationsPage from './pages/RecommendationsPage'
import ExecutionLogsPage from './pages/ExecutionLogsPage'
import AuditTrailPage from './pages/AuditTrailPage'
import UploadPage from './pages/UploadPage'

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden" style={{ background: '#0a0a0f' }}>
        <Navbar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/"                index element={<Dashboard />} />
            <Route path="/anomalies"       element={<AnomaliesPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />
            <Route path="/execution"       element={<ExecutionLogsPage />} />
            <Route path="/audit"           element={<AuditTrailPage />} />
            <Route path="/upload"          element={<UploadPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
