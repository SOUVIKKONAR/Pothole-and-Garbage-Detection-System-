import { useState, useEffect } from 'react'
import { FaWifi, FaBatteryThreeQuarters, FaCircle, FaCamera, FaRulerVertical, FaBell } from 'react-icons/fa'

const MOCK_POLES = [
  { id: 'pole_001', status: 'ONLINE',  battery: 82, firmware: 'v1.2', lastSeen: new Date(),
    sensors: { cam: 'OK', depth: '15cm', buzzer: 'READY' } },
  { id: 'pole_002', status: 'ONLINE',  battery: 67, firmware: 'v1.2', lastSeen: new Date(),
    sensors: { cam: 'OK', depth: '---', buzzer: 'READY' } },
  { id: 'pole_003', status: 'OFFLINE', battery: 12, firmware: 'v1.1', lastSeen: new Date(Date.now() - 3600000),
    sensors: { cam: 'FAIL', depth: 'FAIL', buzzer: 'FAIL' } },
]

export default function PoleHealth() {
  const [poles, setPoles] = useState(MOCK_POLES)
  const [activePole, setActivePole] = useState('pole_001')

  useEffect(() => {
    // Fake battery drain and time update
    const interval = setInterval(() => {
      setPoles(prev => prev.map(p => ({ ...p,
        lastSeen: p.status === 'ONLINE' ? new Date() : p.lastSeen
      })))
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div>
      <div style={styles.header}>
        Field Hardware Modules
      </div>

      {poles.map(pole => (
        <div key={pole.id}>
          <div
            style={{
              ...styles.card,
              background: activePole === pole.id ? '#334155' : 'transparent',
              borderBottom: activePole === pole.id ? 'none' : '1px solid #334155',
            }}
            onClick={() => setActivePole(activePole === pole.id ? null : pole.id)}
          >
            <div style={styles.cardHeader}>
              <FaCircle style={{ fontSize: 10, color: pole.status === 'ONLINE' ? '#22c55e' : '#ef4444' }} />
              <span style={styles.poleId}>{pole.id}</span>
              <span style={{
                ...styles.statusBadge,
                background: pole.status === 'ONLINE' ? '#15803d22' : '#dc262622',
                color: pole.status === 'ONLINE' ? '#22c55e' : '#ef4444',
              }}>
                {pole.status}
              </span>
            </div>

            <div style={styles.row}>
              <FaBatteryThreeQuarters style={{ color: batteryColor(pole.battery) }} />
              <div style={styles.batteryBar}>
                <div style={{ ...styles.batteryFill, width: `${pole.battery}%`, background: batteryColor(pole.battery) }} />
              </div>
              <span style={styles.batteryText}>{pole.battery}%</span>
            </div>

            {/* If NOT active, just show meta. If active, show sensors. */}
            {activePole !== pole.id && (
              <div style={styles.meta}>
                <span>FW: {pole.firmware}</span>
                <span>{pole.status === 'ONLINE' ? 'Active now' : `Last: ${formatTime(pole.lastSeen)}`}</span>
              </div>
            )}
          </div>

          {/* Expanded view: Sensor data from architecture diagram */}
          {activePole === pole.id && (
            <div style={styles.sensorBox}>
              <div style={styles.sensorRow}>
                <span><FaCamera style={styles.sIcon} /> ESP32-CAM</span>
                <span style={{ color: pole.sensors.cam === 'OK' ? '#34d399' : '#ef4444' }}>{pole.sensors.cam}</span>
              </div>
              <div style={styles.sensorRow}>
                <span><FaRulerVertical style={styles.sIcon} /> HC-SR04 Depth</span>
                <span style={{ color: '#e2e8f0' }}>{pole.sensors.depth}</span>
              </div>
              <div style={styles.sensorRow}>
                <span><FaBell style={styles.sIcon} /> Buzzer</span>
                <span style={{ color: pole.sensors.buzzer === 'READY' ? '#34d399' : '#ef4444' }}>{pole.sensors.buzzer}</span>
              </div>
              <div style={styles.metaExpanded}>
                <span>FW: {pole.firmware}</span>
                <span>{pole.status === 'ONLINE' ? 'Active now' : `Last: ${formatTime(pole.lastSeen)}`}</span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function batteryColor(pct) {
  if (pct > 50) return '#22c55e'
  if (pct > 20) return '#f59e0b'
  return '#ef4444'
}

function formatTime(ts) {
  const diff = Math.floor((Date.now() - new Date(ts)) / 60000)
  if (diff < 60) return `${diff}m ago`
  return `${Math.floor(diff/60)}h ago`
}

const styles = {
  header: {
    padding: '14px 16px', fontSize: 13, fontWeight: 700, color: '#94a3b8',
    letterSpacing: 1, textTransform: 'uppercase', borderBottom: '1px solid #334155',
  },
  card: { padding: '12px 14px', cursor: 'pointer', transition: 'background 0.2s' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 },
  poleId: { flex: 1, fontSize: 13, fontWeight: 600, color: '#e2e8f0' },
  statusBadge: { fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 3, letterSpacing: 0.5 },
  row: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 },
  batteryBar: { flex: 1, height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' },
  batteryFill: { height: '100%', borderRadius: 3, transition: 'width 0.3s' },
  batteryText: { fontSize: 11, color: '#94a3b8', width: 32, textAlign: 'right' },
  meta: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#475569' },
  sensorBox: {
    padding: '10px 14px 12px', background: '#0f172a',
    borderBottom: '1px solid #334155', display: 'flex', flexDirection: 'column', gap: 6,
  },
  sensorRow: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8' },
  sIcon: { marginRight: 6, color: '#475569' },
  metaExpanded: { display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#475569', marginTop: 6, paddingTop: 6, borderTop: '1px dotted #334155' },
}