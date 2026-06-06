import { useState, useRef } from 'react'
import axios from 'axios'
import { FaUpload, FaSpinner, FaCheckCircle, FaExclamationTriangle, FaTimes } from 'react-icons/fa'

const BASE = 'http://localhost:5000/api'
const SEV_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#22c55e' }

export default function DetectionPanel() {
  const [dragging, setDragging]   = useState(false)
  const [preview,  setPreview]    = useState(null)
  const [file,     setFile]       = useState(null)
  const [loading,  setLoading]    = useState(false)
  const [result,   setResult]     = useState(null)
  const [error,    setError]      = useState(null)
  const fileRef = useRef()

  function handleFile(f) {
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
    setError(null)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  async function runDetection() {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await axios.post(`${BASE}/predict`, fd)
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Backend not reachable')
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setPreview(null)
    setFile(null)
    setResult(null)
    setError(null)
  }

  return (
    <div style={s.root}>
      <div style={s.sectionTitle}>
        <FaUpload style={{ marginRight: 8, color: '#60a5fa' }} />
        Upload & Detect
      </div>

      {/* Drop zone */}
      {!preview ? (
        <div
          style={{ ...s.dropzone, borderColor: dragging ? '#60a5fa' : '#334155',
            background: dragging ? 'rgba(96,165,250,0.08)' : '#0f172a' }}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current.click()}
        >
          <FaUpload style={{ fontSize: 24, color: '#475569', marginBottom: 8 }} />
          <span style={s.dropText}>Drag & drop image here</span>
          <span style={s.dropSub}>or click to browse · JPG / PNG / WEBP</span>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
        </div>
      ) : (
        <div style={s.previewBox}>
          <img src={preview} alt="preview" style={s.previewImg} />
          <button style={s.clearBtn} onClick={reset}><FaTimes /></button>
        </div>
      )}

      {/* Analyse button */}
      {file && !result && (
        <button style={{ ...s.analyseBtn, opacity: loading ? 0.7 : 1 }}
          onClick={runDetection} disabled={loading}>
          {loading
            ? <><FaSpinner style={s.spin} /> Analysing…</>
            : '▶ Run YOLOv8 Detection'}
        </button>
      )}

      {/* Error */}
      {error && (
        <div style={s.errorBox}>
          <FaExclamationTriangle style={{ marginRight: 6 }} /> {error}
        </div>
      )}

      {/* Result card */}
      {result && (
        <div style={s.resultCard}>
          {result.count === 0 ? (
            <div style={s.noDetection}>
              <FaCheckCircle style={{ color: '#22c55e', fontSize: 20, marginBottom: 6 }} />
              <span>No hazard detected</span>
            </div>
          ) : (
            <>
              <div style={{ ...s.severityBanner,
                background: (SEV_COLOR[result.severity] || '#60a5fa') + '22',
                borderLeft: `4px solid ${SEV_COLOR[result.severity] || '#60a5fa'}` }}>
                <span style={{ color: SEV_COLOR[result.severity], fontWeight: 700, fontSize: 13 }}>
                  {result.severity} SEVERITY
                </span>
                <span style={s.className}>
                  {result.class_name === 'Pothole' ? '🕳️ Pothole' : '🗑️ Waste'}
                </span>
              </div>

              {/* Confidence bar */}
              <div style={s.confRow}>
                <span style={s.confLabel}>Confidence</span>
                <div style={s.confBarBg}>
                  <div style={{
                    ...s.confBarFill,
                    width: `${(result.confidence * 100).toFixed(0)}%`,
                    background: SEV_COLOR[result.severity] || '#60a5fa',
                  }} />
                </div>
                <span style={s.confPct}>{(result.confidence * 100).toFixed(1)}%</span>
              </div>

              {/* Detections count */}
              <div style={s.detRow}>
                <span style={s.label}>Objects found</span>
                <span style={s.val}>{result.count}</span>
              </div>

              {/* All detections */}
              {result.detections?.map((d, i) => (
                <div key={i} style={s.detRow}>
                  <span style={s.label}>{d.class_name}</span>
                  <span style={{ ...s.val, color: '#94a3b8' }}>
                    {(d.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              ))}

              {/* Action */}
              <div style={s.actionBox}>
                <span style={s.actionLabel}>Recommended Action</span>
                <p style={s.actionText}>{result.action}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const s = {
  root: { padding: '0 0 12px' },
  sectionTitle: {
    padding: '14px 16px',
    fontSize: 13, fontWeight: 700, color: '#94a3b8',
    letterSpacing: 1, textTransform: 'uppercase',
    borderBottom: '1px solid #334155',
    display: 'flex', alignItems: 'center',
  },
  dropzone: {
    margin: '14px 12px 0',
    border: '2px dashed',
    borderRadius: 10,
    padding: '28px 16px',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', cursor: 'pointer',
    transition: 'all 0.2s',
  },
  dropText:  { fontSize: 13, fontWeight: 600, color: '#e2e8f0', marginBottom: 4 },
  dropSub:   { fontSize: 11, color: '#475569' },
  previewBox: { position: 'relative', margin: '14px 12px 0' },
  previewImg: { width: '100%', borderRadius: 8, display: 'block',
    border: '1px solid #334155', maxHeight: 180, objectFit: 'cover' },
  clearBtn: {
    position: 'absolute', top: 6, right: 6,
    background: 'rgba(15,23,42,0.8)', border: 'none',
    color: '#94a3b8', borderRadius: 4, cursor: 'pointer',
    padding: '4px 7px', fontSize: 12,
  },
  analyseBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    margin: '10px 12px 0', width: 'calc(100% - 24px)',
    padding: '10px 0', background: '#1d4ed8',
    color: '#fff', border: 'none', borderRadius: 7,
    fontSize: 13, fontWeight: 700, cursor: 'pointer',
  },
  spin: { animation: 'spin 1s linear infinite' },
  errorBox: {
    margin: '10px 12px 0', padding: '10px 12px',
    background: '#7f1d1d22', border: '1px solid #ef4444',
    borderRadius: 7, color: '#ef4444', fontSize: 12,
    display: 'flex', alignItems: 'center',
  },
  resultCard: {
    margin: '12px 12px 0',
    background: '#0f172a', borderRadius: 8,
    border: '1px solid #334155', overflow: 'hidden',
  },
  noDetection: {
    padding: 20, display: 'flex', flexDirection: 'column',
    alignItems: 'center', color: '#64748b', fontSize: 13,
  },
  severityBanner: {
    padding: '10px 14px', display: 'flex',
    justifyContent: 'space-between', alignItems: 'center',
  },
  className: { fontSize: 13, color: '#e2e8f0', fontWeight: 600 },
  confRow: {
    padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8,
    borderTop: '1px solid #1e293b',
  },
  confLabel: { fontSize: 11, color: '#64748b', width: 70 },
  confBarBg: { flex: 1, height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' },
  confBarFill: { height: '100%', borderRadius: 3, transition: 'width 0.6s ease' },
  confPct: { fontSize: 11, color: '#94a3b8', width: 36, textAlign: 'right' },
  detRow: {
    padding: '6px 14px', display: 'flex',
    justifyContent: 'space-between', borderTop: '1px solid #1e293b',
  },
  label: { fontSize: 11, color: '#64748b' },
  val:   { fontSize: 12, color: '#e2e8f0', fontWeight: 500 },
  actionBox: {
    padding: '10px 14px', borderTop: '1px solid #1e293b',
    background: '#1e293b',
  },
  actionLabel: { fontSize: 10, color: '#475569', fontWeight: 700,
    letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 4 },
  actionText: { fontSize: 12, color: '#94a3b8', margin: 0, lineHeight: 1.5 },
}
