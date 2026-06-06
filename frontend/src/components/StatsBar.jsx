import { FaExclamationTriangle, FaCheckCircle, FaClock, FaServer } from 'react-icons/fa'

export default function StatsBar({ hazards, backendOnline }) {
  const high   = hazards.filter(h => h.severity === 'HIGH').length
  const medium = hazards.filter(h => h.severity === 'MEDIUM').length
  const low    = hazards.filter(h => h.severity === 'LOW').length

  return (
    <div style={styles.bar}>
      <StatCard label="CRITICAL"  value={high}           color="#ef4444" icon={<FaExclamationTriangle />} />
      <StatCard label="MODERATE"  value={medium}         color="#f59e0b" icon={<FaClock />} />
      <StatCard label="LOW RISK"  value={low}            color="#22c55e" icon={<FaCheckCircle />} />
      <div style={{ ...styles.card, borderTop: `3px solid ${backendOnline ? '#22c55e' : '#64748b'}`, flex: 0.8 }}>
        <span style={{ color: backendOnline ? '#22c55e' : '#64748b', fontSize: 18 }}>
          <FaServer />
        </span>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: backendOnline ? '#22c55e' : '#64748b' }}>
            {backendOnline ? 'CONNECTED' : 'OFFLINE'}
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: 1 }}>API STATUS</div>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, color, icon }) {
  return (
    <div style={{ ...styles.card, borderTop: `3px solid ${color}` }}>
      <span style={{ color, fontSize: 18 }}>{icon}</span>
      <div>
        <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
        <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: 1 }}>{label}</div>
      </div>
    </div>
  )
}

const styles = {
  bar: {
    display: 'flex', gap: 1, background: '#0f172a',
    borderBottom: '1px solid #334155',
  },
  card: {
    flex: 1, display: 'flex', alignItems: 'center', gap: 12,
    padding: '8px 20px', background: '#1e293b',
  },
}