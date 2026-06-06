import { useState, useEffect } from 'react'
import { FaTimes, FaExclamationTriangle, FaTrash, FaMapMarkerAlt } from 'react-icons/fa'

const SEV_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#22c55e' }
const SEV_BG    = { HIGH: '#7f1d1d22', MEDIUM: '#78350f22', LOW: '#14532d22' }

export default function AlertToast({ hazards }) {
  const [toasts, setToasts]   = useState([])
  const [prevIds, setPrevIds] = useState(new Set())

  // Detect genuinely new hazards (not on first load)
  useEffect(() => {
    if (prevIds.size === 0 && hazards.length > 0) {
      setPrevIds(new Set(hazards.map(h => h.id)))
      return
    }
    const newOnes = hazards.filter(h => !prevIds.has(h.id))
    if (newOnes.length === 0) return
    setPrevIds(new Set(hazards.map(h => h.id)))

    newOnes.forEach(h => {
      const toast = { ...h, toastId: Math.random().toString(36).slice(2) }
      setToasts(prev => [toast, ...prev].slice(0, 5))
      // Auto-dismiss after 6s
      setTimeout(() => dismiss(toast.toastId), 6000)
    })
  }, [hazards])

  function dismiss(tid) {
    setToasts(prev => prev.filter(t => t.toastId !== tid))
  }

  if (toasts.length === 0) return null

  return (
    <div style={s.container}>
      {toasts.map(t => (
        <div
          key={t.toastId}
          style={{
            ...s.toast,
            background: SEV_BG[t.severity] || '#1e293b',
            borderLeft: `4px solid ${SEV_COLOR[t.severity] || '#60a5fa'}`,
          }}
        >
          <div style={s.row}>
            <FaExclamationTriangle style={{ color: SEV_COLOR[t.severity], fontSize: 14 }} />
            <span style={s.title}>
              {t.type === 'pothole' ? '🕳️ Pothole' : '🗑️ Waste'} Detected
            </span>
            <span style={{ ...s.badge, background: SEV_COLOR[t.severity] }}>
              {t.severity}
            </span>
            <FaTimes style={s.close} onClick={() => dismiss(t.toastId)} />
          </div>
          <div style={s.meta}>
            <FaMapMarkerAlt style={{ marginRight: 4, opacity: 0.5 }} />
            {t.poleId}  ·  {(t.confidence * 100).toFixed(0)}% confidence
          </div>
          {/* Progress bar auto-dismiss indicator */}
          <div style={s.progress}>
            <div style={{ ...s.progressFill, background: SEV_COLOR[t.severity] }} />
          </div>
        </div>
      ))}
    </div>
  )
}

const s = {
  container: {
    position: 'fixed', bottom: 24, right: 16,
    zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8,
    width: 300,
  },
  toast: {
    borderRadius: 10, padding: '12px 14px',
    border: '1px solid #334155',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    animation: 'slideIn 0.3s ease',
    overflow: 'hidden',
    position: 'relative',
  },
  row: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 },
  title: { flex: 1, fontSize: 13, fontWeight: 700, color: '#f1f5f9' },
  badge: {
    fontSize: 9, fontWeight: 800, padding: '2px 6px',
    borderRadius: 3, color: '#fff', letterSpacing: 0.8,
  },
  close: { color: '#64748b', cursor: 'pointer', fontSize: 12 },
  meta: { fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center' },
  progress: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 3, background: '#1e293b',
  },
  progressFill: {
    height: '100%', animation: 'shrink 6s linear forwards', borderRadius: 2,
  },
}
