import { useEffect } from 'react'
import { io } from 'socket.io-client'

let socket = null

export function useSocket({ onNewHazard, onHazardResolved }) {
  useEffect(() => {
    socket = io('http://localhost:5000', {
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      console.log('✅ Connected to backend')
    })

    socket.on('new_hazard', (hazard) => {
      console.log('🚨 New hazard:', hazard)
      onNewHazard(hazard)
    })

    socket.on('hazard_resolved', ({ id }) => {
      onHazardResolved(id)
    })

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from backend')
    })

    return () => {
      socket.disconnect()
    }
  }, [])
}