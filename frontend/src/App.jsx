import { useState, useEffect } from 'react'
import Bootsplash from './components/Bootsplash'
import MapView from './components/MapView'
import HazardFeed from './components/HazardFeed'
import HazardDetail from './components/HazardDetail'
import PoleHealth from './components/PoleHealth'
import StatsBar from './components/StatsBar'
import DetectionPanel from './components/DetectionPanel'
import SystemPipeline from './components/SystemPipeline'
import AlertToast from './components/AlertToast'
import { useSocket } from './hooks/useSocket'
import { fetchHazards } from './api/hazards'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [hazards, setHazards]       = useState([])
  const [selected, setSelected]     = useState(null)
  const [showDetail, setShowDetail] = useState(false)
  const [activeTab, setActiveTab]   = useState('FEED')
  const [backendOnline, setBackendOnline] = useState(false)

  // Initial load
  useEffect(() => {
    fetchHazards()
      .then(data => {
        setHazards(data)
        setBackendOnline(true)
      })
      .catch(() => {
        setBackendOnline(false)
      })
  }, [])

  // Socket for live updates
  useSocket({
    onNewHazard: (hazard) => {
      setHazards(prev => [hazard, ...prev])
    },
    onHazardResolved: (id) => {
      setHazards(prev => prev.filter(h => h.id !== id))
      if (selected?.id === id) setShowDetail(false)
    },
    onConnect: () => setBackendOnline(true),
    onDisconnect: () => setBackendOnline(false),
  })

  function handleMarkerClick(hazard) {
    setSelected(hazard)
    setShowDetail(true)
  }

  function handleResolve(id) {
    setHazards(prev => prev.filter(h => h.id !== id))
    setShowDetail(false)
  }

  return (
    <>
      {showSplash && <Bootsplash onFinish={() => setShowSplash(false)} />}
      <div style={{ ...styles.app, opacity: showSplash ? 0 : 1, transition: 'opacity 0.6s ease' }}>
        <AlertToast hazards={hazards} />

        {/* ── Header ── */}
        <header style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={{ ...styles.dot, background: backendOnline ? '#22c55e' : '#ef4444',
                          boxShadow: backendOnline ? '0 0 8px #22c55e' : '0 0 8px #ef4444' }} />
            <span style={styles.headerTitle}>
              Smart Urban Infrastructure Monitoring System
            </span>
          </div>
          <div style={styles.headerRight}>
            <span style={styles.badge}>DASHBOARD V2</span>
            <span style={styles.headerSub}>SRM IST · Kattankulathur</span>
          </div>
        </header>

        {/* ── Stats Bar ── */}
        <StatsBar hazards={hazards} backendOnline={backendOnline} />

        {/* ── Main Layout ── */}
        <div style={styles.main}>

          {/* Left: Interactive Sidebar */}
          <div style={styles.leftPanel}>
            {/* Tabs */}
            <div style={styles.tabs}>
              <button
                style={{ ...styles.tab, borderBottom: activeTab === 'FEED' ? '2px solid #60a5fa' : '2px solid transparent',
                         color: activeTab === 'FEED' ? '#f1f5f9' : '#64748b' }}
                onClick={() => setActiveTab('FEED')}
              >
                Live Feed
              </button>
              <button
                style={{ ...styles.tab, borderBottom: activeTab === 'DETECT' ? '2px solid #60a5fa' : '2px solid transparent',
                         color: activeTab === 'DETECT' ? '#f1f5f9' : '#64748b' }}
                onClick={() => setActiveTab('DETECT')}
              >
                Manual Detect
              </button>
            </div>

            <div style={styles.tabContent}>
              {activeTab === 'FEED' ? (
                <HazardFeed hazards={hazards} onSelect={handleMarkerClick} selected={selected} />
              ) : (
                <DetectionPanel />
              )}
            </div>
          </div>

          {/* Center: Map */}
          <div style={styles.centerPanel}>
            <MapView hazards={hazards} onMarkerClick={handleMarkerClick} />
            {showDetail && selected && (
              <HazardDetail hazard={selected} onClose={() => setShowDetail(false)} onResolve={handleResolve} />
            )}
          </div>

          {/* Right: Architecture & Hardware */}
          <div style={styles.rightPanel}>
            <SystemPipeline backendOnline={backendOnline} />
            <PoleHealth />
          </div>

        </div>
      </div>
    </>
  )
}

const styles = {
  app: {
    display: 'flex', flexDirection: 'column',
    height: '100vh', overflow: 'hidden',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '12px 24px', background: '#1e293b', borderBottom: '1px solid #334155',
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 10 },
  dot: {
    width: 10, height: 10, borderRadius: '50%',
    display: 'inline-block', transition: 'all 0.3s',
  },
  headerTitle: { fontSize: 16, fontWeight: 700, color: '#f1f5f9' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 14 },
  badge: {
    background: '#3b82f6', color: '#fff', fontSize: 11, fontWeight: 700,
    padding: '3px 8px', borderRadius: 4, letterSpacing: 1,
  },
  headerSub: { fontSize: 13, color: '#94a3b8' },
  main: { display: 'flex', flex: 1, overflow: 'hidden' },
  leftPanel: {
    width: 320, background: '#1e293b', borderRight: '1px solid #334155',
    display: 'flex', flexDirection: 'column', flexShrink: 0,
  },
  tabs: {
    display: 'flex', borderBottom: '1px solid #334155', background: '#0f172a',
  },
  tab: {
    flex: 1, padding: '12px 0', background: 'transparent',
    fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
    borderTop: 'none', borderLeft: 'none', borderRight: 'none', outline: 'none'
  },
  tabContent: { flex: 1, overflowY: 'auto' },
  centerPanel: { flex: 1, position: 'relative', background: '#0f172a' },
  rightPanel: {
    width: 280, background: '#1e293b', borderLeft: '1px solid #334155',
    overflowY: 'auto', flexShrink: 0,
  },
}