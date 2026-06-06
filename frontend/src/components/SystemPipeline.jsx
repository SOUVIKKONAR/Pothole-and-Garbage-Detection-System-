import { useState, useEffect } from 'react'

// Architecture layers from the diagram
const LAYERS = [
  {
    id: 1,
    label: 'Field Hardware',
    color: '#60a5fa',
    nodes: [
      { icon: '📷', name: 'ESP32-CAM' },
      { icon: '📡', name: 'Ultrasonic (HC-SR04)' },
      { icon: '📍', name: 'GPS (NEO-6M)' },
      { icon: '🔔', name: 'Buzzer' },
    ],
  },
  {
    id: 2,
    label: 'MQTT Broker',
    color: '#a78bfa',
    nodes: [{ icon: '📶', name: 'Mosquitto' }],
  },
  {
    id: 3,
    label: 'AI Processing',
    color: '#f59e0b',
    nodes: [
      { icon: '🧠', name: 'YOLOv8 Model' },
      { icon: '🖼️', name: 'Image Processing' },
      { icon: '🔀', name: 'Sensor Fusion' },
    ],
  },
  {
    id: 4,
    label: 'Event Engine',
    color: '#fb7185',
    nodes: [
      { icon: '🎯', name: 'Severity Classifier' },
      { icon: '🔀', name: 'Event Router' },
      { icon: '🚨', name: 'Alert Generator' },
    ],
  },
  {
    id: 5,
    label: 'Application',
    color: '#34d399',
    nodes: [
      { icon: '🗺️', name: 'Web Dashboard' },
      { icon: '📱', name: 'SMS Alerts' },
      { icon: '📧', name: 'Email Alerts' },
    ],
  },
]

export default function SystemPipeline({ backendOnline }) {
  const [active, setActive] = useState(null)
  const [pulse,  setPulse]  = useState(3) // highlight AI layer index

  // cycle pulsing layer to simulate data flow
  useEffect(() => {
    if (!backendOnline) return
    const t = setInterval(() => {
      setPulse(p => (p + 1) % LAYERS.length)
    }, 1200)
    return () => clearInterval(t)
  }, [backendOnline])

  return (
    <div style={s.root}>
      <div style={s.header}>
        System Pipeline
        <span style={{ ...s.dot, background: backendOnline ? '#22c55e' : '#ef4444' }} />
        <span style={{ fontSize: 10, color: backendOnline ? '#22c55e' : '#ef4444' }}>
          {backendOnline ? 'LIVE' : 'OFFLINE'}
        </span>
      </div>

      <div style={s.layers}>
        {LAYERS.map((layer, i) => {
          const isPulsing = backendOnline && pulse === i
          return (
            <div key={layer.id}>
              {/* Arrow between layers */}
              {i > 0 && (
                <div style={{ ...s.arrow, color: isPulsing ? LAYERS[i-1].color : '#334155' }}>
                  {isPulsing ? '▶' : '›'}
                </div>
              )}
              <div
                style={{
                  ...s.layer,
                  borderColor: active === i ? layer.color : (isPulsing ? layer.color + '88' : '#334155'),
                  boxShadow: isPulsing ? `0 0 10px ${layer.color}44` : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                }}
                onClick={() => setActive(active === i ? null : i)}
              >
                <div style={{ ...s.layerNum, background: layer.color + '22', color: layer.color }}>
                  {layer.id}
                </div>
                <div style={s.layerLabel}>{layer.label}</div>
              </div>

              {/* Expanded nodes */}
              {active === i && (
                <div style={s.nodeList}>
                  {layer.nodes.map(n => (
                    <div key={n.name} style={{ ...s.nodeRow, borderLeft: `2px solid ${layer.color}` }}>
                      <span style={s.nodeIcon}>{n.icon}</span>
                      <span style={s.nodeName}>{n.name}</span>
                      {backendOnline && layer.id >= 3 && (
                        <span style={{ ...s.nodeStatus, color: '#22c55e' }}>● active</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const s = {
  root: { paddingBottom: 12 },
  header: {
    padding: '14px 16px',
    fontSize: 13, fontWeight: 700, color: '#94a3b8',
    letterSpacing: 1, textTransform: 'uppercase',
    borderBottom: '1px solid #334155',
    display: 'flex', alignItems: 'center', gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: '50%', display: 'inline-block' },
  layers: { padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: 2 },
  arrow: { textAlign: 'center', fontSize: 16, lineHeight: '14px', transition: 'color 0.3s' },
  layer: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 10px', borderRadius: 7,
    border: '1px solid',
    background: '#0f172a',
  },
  layerNum: {
    width: 22, height: 22, borderRadius: 4,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 11, fontWeight: 700, flexShrink: 0,
  },
  layerLabel: { fontSize: 12, color: '#e2e8f0', fontWeight: 600 },
  nodeList: { marginLeft: 14, marginTop: 2, display: 'flex', flexDirection: 'column', gap: 2 },
  nodeRow: {
    padding: '5px 10px', background: '#1e293b', borderRadius: '0 6px 6px 0',
    display: 'flex', alignItems: 'center', gap: 8,
    marginBottom: 1,
  },
  nodeIcon: { fontSize: 12 },
  nodeName: { fontSize: 11, color: '#94a3b8', flex: 1 },
  nodeStatus: { fontSize: 9, fontWeight: 700 },
}
