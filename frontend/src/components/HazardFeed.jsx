import { FaMapMarkerAlt } from 'react-icons/fa'

const SEVERITY_COLOR = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#22c55e' }

export default function HazardFeed({ hazards, onSelect, selected }) {
  const sorted = [...hazards].sort((a, b) => {
    const order = { HIGH: 0, MEDIUM: 1, LOW: 2 }
    return order[a.severity] - order[b.severity]
  })

  return (
    <div>
      <div style={styles.header}>
        Active Hazards
        <span style={styles.count}>{hazards.length}</span>
      </div>

      {sorted.length === 0 && (
        <div style={styles.empty}>No active hazards</div>
      )}

      {sorted.map(h => (
        <div
          key={h.id}
          style={{
            ...styles.card,
            borderLeft: `4px solid ${SEVERITY_COLOR[h.severity]}`,
            background: selected?.id === h.id ? '#334155' : '#1e293b',
          }}
          onClick={() => onSelect(h)}
        >
          <div style={styles.cardTop}>
            <span style={{ ...styles.severityBadge, background: SEVERITY_COLOR[h.severity] }}>
              {h.severity}
            </span>
            <span style={styles.time}>{formatTime(h.timestamp)}</span>
          </div>
          <div style={styles.cardTitle}>
            {h.type === 'pothole' ? '🕳️ Pothole' : '🗑️ Waste'}
            {h.depthCm ? ` · ${h.depthCm}cm deep` : ''}
          </div>
          <div style={styles.cardSub}>
            <FaMapMarkerAlt style={{ marginRight: 4 }} />
            {h.poleId} · {h.confidence ? `${(h.confidence * 100).toFixed(0)}% conf` : ''}
          </div>
        </div>
      ))}
    </div>
  )
}

function formatTime(ts) {
  if (!ts) return ''
  const diff = Math.floor((Date.now() - new Date(ts)) / 1000)
  if (diff < 60)  return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`
  return `${Math.floor(diff/3600)}h ago`
}

const styles = {
  header: {
    padding: '14px 16px',
    fontSize: 13,
    fontWeight: 700,
    color: '#94a3b8',
    letterSpacing: 1,
    textTransform: 'uppercase',
    borderBottom: '1px solid #334155',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  count: {
    background: '#334155',
    color: '#e2e8f0',
    borderRadius: 10,
    padding: '2px 8px',
    fontSize: 12,
  },
  card: {
    padding: '12px 14px',
    borderBottom: '1px solid #334155',
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  severityBadge: {
    fontSize: 10,
    fontWeight: 700,
    color: '#fff',
    padding: '2px 7px',
    borderRadius: 3,
    letterSpacing: 0.5,
  },
  time: {
    fontSize: 11,
    color: '#64748b',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#f1f5f9',
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 12,
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
  },
  empty: {
    padding: 24,
    textAlign: 'center',
    color: '#475569',
    fontSize: 13,
  },
}