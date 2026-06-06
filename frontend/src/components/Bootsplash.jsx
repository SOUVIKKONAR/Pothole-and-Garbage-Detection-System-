import { useEffect, useState } from 'react'

export default function Bootsplash({ onFinish }) {
  const [fadingOut, setFadingOut] = useState(false)

  useEffect(() => {
    // Start fading out after 2.5 seconds
    const timer1 = setTimeout(() => {
      setFadingOut(true)
    }, 2500)

    // Unmount after fade out completes
    const timer2 = setTimeout(() => {
      onFinish()
    }, 3100)

    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
    }
  }, [onFinish])

  return (
    <div style={{
      ...styles.container,
      opacity: fadingOut ? 0 : 1,
      pointerEvents: fadingOut ? 'none' : 'auto'
    }}>
      <div style={styles.content}>
        <div style={styles.logoRing}>
          <div style={styles.logoCenter}></div>
        </div>
        
        <div style={styles.textStack}>
          <h1 style={styles.title}>SUIMS</h1>
          <p style={styles.subtitle}>Smart Urban Infrastructure Monitoring System</p>
        </div>

        <div style={styles.progressContainer}>
          <div style={styles.progressBar}></div>
        </div>
        <p style={styles.loadingText}>INITIALISING SYSTEM MODULES...</p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    position: 'fixed',
    inset: 0,
    backgroundColor: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    transition: 'opacity 0.6s ease-out',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    maxWidth: '400px',
  },
  logoRing: {
    width: 60,
    height: 60,
    borderRadius: '50%',
    border: '2px solid #334155',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    position: 'relative',
    animation: 'pulseOuter 2s infinite ease-in-out',
  },
  logoCenter: {
    width: 24,
    height: 24,
    borderRadius: '50%',
    backgroundColor: '#3b82f6',
    animation: 'pulseInner 2s infinite ease-in-out',
  },
  textStack: {
    textAlign: 'center',
    marginBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: 800,
    color: '#f1f5f9',
    letterSpacing: 4,
    margin: '0 0 8px 0',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: 500,
    color: '#64748b',
    letterSpacing: 1,
    textTransform: 'uppercase',
    margin: 0,
  },
  progressContainer: {
    width: 200,
    height: 2,
    backgroundColor: '#1e293b',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3b82f6',
    animation: 'loadBar 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards',
  },
  loadingText: {
    fontSize: 9,
    color: '#475569',
    letterSpacing: 2,
    margin: 0,
  }
}
