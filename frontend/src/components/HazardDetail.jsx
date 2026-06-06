import { resolveHazard } from '../api/hazards'
import { FaTimes, FaMapMarkerAlt, FaCheck } from 'react-icons/fa'

const SEVERITY_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#22c55e' }

export default function HazardDetail({ hazard, onClose, onResolve }) {
  const mapsLink = `https://maps.google.com/?q=${hazard.lat},${hazard.lon}`

  async function handleResolve() {
    try {
      await resolveHazard(hazard.id)
    } catch {
      // backend not connected yet — still update UI
    }
    onResolve(hazard.id)
  }

  return (
    <div style={styles.overlay}>
      <div style={styles.panel}>

        {/* Header */}
        <div style={styles.header}>
          <span style={styles.title}>Hazard Detail</span>
          <FaTimes style={styles.close} onClick={onClose} />
        </div>

        {/* Severity badge */}
        <div style={{ ...styles.severityRow, background: SEVERITY_COLOR[hazard.severity] + '22',
          borderLeft: `4px solid ${SEVERITY_COLOR[hazard.severity]}` }}>
          <span style={{ color: SEVERITY_COLOR[hazard.severity], fontWeight: 700, fontSize: 14 }}>
            {hazard.severity} SEVERITY
          </span>
        </div>

        {/* Details */}
        <div style={styles.body}>
          <Row label="Hazard Type"  value={hazard.type === 'pothole' ? '🕳️ Pothole' : '🗑️ Waste'} />
          <Row label="Pole ID"      value={hazard.poleId} />
          <Row label="Confidence"   value={`${(hazard.confidence * 100).toFixed(1)}%`} />
          {hazard.depthCm && <Row label="Depth" value={`${hazard.depthCm} cm`} />}
          <Row label="Detected"     value={new Date(hazard.timestamp).toLocaleString()} />
          <Row label="Coordinates"  value={`${hazard.lat?.toFixed(5)}, ${hazard.lon?.toFixed(5)}`} />
        </div>

        {/* Actions */}
        <div style={styles.actions}>
          <a href={mapsLink} target="_blank" rel="noreferrer" style={styles.mapsBtn}>
            <FaMapMarkerAlt /> &nbsp;Open in Maps
          </a>
          <button style={styles.resolveBtn} onClick={handleResolve}>
            <FaCheck /> &nbsp;Mark Resolved
          </button>
        </div>

      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between',
      padding: '8px 0', borderBottom: '1px solid #334155' }}>
      <span style={{ fontSize: 12, color: '#64748b' }}>{label}</span>
      <span style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>{value}</span>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 100,
  },
  panel: {
    width: 320,
    background: '#1e293b',
    borderRadius: 10,
    border: '1px solid #334155',
    overflow: 'hidden',
    boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 16px',
    borderBottom: '1px solid #334155',
  },
  title: {
    fontWeight: 700,
    fontSize: 14,
    color: '#f1f5f9',
  },
  close: {
    cursor: 'pointer',
    color: '#64748b',
    fontSize: 16,
  },
  severityRow: {
    padding: '10px 16px',
    margin: '12px 16px',
    borderRadius: 6,
  },
  body: {
    padding: '0 16px 12px',
  },
  actions: {
    display: 'flex',
    gap: 8,
    padding: '12px 16px',
    borderTop: '1px solid #334155',
  },
  mapsBtn: {
    flex: 1,
    padding: '9px 0',
    background: '#1d4ed8',
    color: '#fff',
    borderRadius: 6,
    textDecoration: 'none',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resolveBtn: {
    flex: 1,
    padding: '9px 0',
    background: '#15803d',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
}