import React, { useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { Upload, FileText, CheckCircle2, AlertCircle, Download } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'
import useStore from '../store/useStore'
import { uploadCSV } from '../api'

export default function UploadPage() {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [dragging, setDragging] = useState(false)
  const { loading, setLoading } = useStore()
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f) return
    if (!f.name.endsWith('.csv')) { toast.error('Please upload a CSV file'); return }
    setFile(f)
    setResult(null)
  }

  const handleUpload = async () => {
    if (!file) return
    setLoading('upload', true)
    const toastId = toast.loading('📂 Uploading and processing CSV...')
    try {
      const res = await uploadCSV(file)
      setResult(res.data)
      toast.success(`✅ ${res.data.inserted} expenses imported!`, { id: toastId, duration: 4000 })
    } catch (e) {
      toast.error(e.message, { id: toastId })
    } finally {
      setLoading('upload', false)
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>Upload Expense Data</h1>
        <p className="text-slate-400 mt-1 text-sm">Import transactions via CSV for AI analysis. Supports bulk upload up to 10 MB.</p>
      </div>

      {/* Drop zone */}
      <div
        className="glass-card p-12 text-center cursor-pointer transition-all duration-200"
        style={{
          border: dragging
            ? '2px dashed #6366f1'
            : file
              ? '2px dashed rgba(16,185,129,0.5)'
              : '2px dashed rgba(99,102,241,0.2)',
          boxShadow: dragging ? '0 0 30px rgba(99,102,241,0.15)' : 'none',
        }}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }}
      >
        <input
          ref={inputRef} type="file" accept=".csv" className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        {file ? (
          <div className="space-y-3">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
              style={{ background: 'rgba(16,185,129,0.15)' }}>
              <FileText size={26} className="text-emerald-400" />
            </div>
            <p className="text-slate-200 font-semibold">{file.name}</p>
            <p className="text-slate-500 text-sm">{(file.size / 1024).toFixed(1)} KB — Click to change</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center animate-pulse-glow"
              style={{ background: 'rgba(99,102,241,0.12)' }}>
              <Upload size={26} className="text-indigo-400" />
            </div>
            <div>
              <p className="text-slate-300 font-semibold">Drag & drop your CSV file here</p>
              <p className="text-slate-500 text-sm mt-1">or click to browse — max 10 MB</p>
            </div>
          </div>
        )}
      </div>

      {/* CSV Format hint */}
      <div className="glass-card p-5">
        <p className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wide">Expected CSV Format</p>
        <div className="overflow-auto">
          <pre className="text-xs text-emerald-400 leading-loose" style={{ background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px' }}>
{`amount,category,vendor,date,description
85000,cloud,AWS EC2,2024-01-05,Production servers
12000,saas,Slack,2024-01-07,Team communication
45000,marketing,Google Ads,2024-01-08,Q1 campaign`}
          </pre>
        </div>
        <p className="text-xs text-slate-500 mt-3">
          Valid categories: <span className="text-indigo-400">cloud, saas, payroll, travel, marketing, operations, hardware, other</span>
        </p>
      </div>

      {/* Upload button */}
      {file && (
        <button
          onClick={handleUpload}
          disabled={loading.upload}
          className="btn-primary w-full justify-center py-4 text-base"
        >
          {loading.upload ? <LoadingSpinner size="sm" /> : <Upload size={18} />}
          {loading.upload ? 'Processing...' : `Upload & Process ${file.name}`}
        </button>
      )}

      {/* Result */}
      {result && (
        <div className="glass-card p-6 animate-fade-in-up">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            Import Results
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 rounded-xl" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <p className="text-2xl font-bold text-emerald-400">{result.inserted}</p>
              <p className="text-xs text-slate-400 mt-1">Inserted</p>
            </div>
            <div className="text-center p-4 rounded-xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <p className="text-2xl font-bold text-amber-400">{result.skipped}</p>
              <p className="text-xs text-slate-400 mt-1">Skipped</p>
            </div>
            <div className="text-center p-4 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-2xl font-bold text-red-400">{result.errors?.length || 0}</p>
              <p className="text-xs text-slate-400 mt-1">Errors</p>
            </div>
          </div>
          {result.errors?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-red-400 mb-2 flex items-center gap-1"><AlertCircle size={12} /> Row errors:</p>
              <ul className="text-xs text-slate-500 space-y-1 max-h-28 overflow-y-auto">
                {result.errors.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-emerald-400 mt-4">
            ✅ Go to Dashboard → Run AI Analysis to detect anomalies
          </p>

          {/* Download sample */}
          <a
            href="/api/expenses"
            className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
          >
            <Download size={12} /> View all imported expenses
          </a>
        </div>
      )}
    </div>
  )
}
