import axios from 'axios'

const BASE = 'http://localhost:5000/api'

export async function fetchHazards() {
  try {
    const res = await axios.get(`${BASE}/hazards`)
    return res.data
  } catch {
    // Return mock data when backend isn't connected yet
    return MOCK_HAZARDS
  }
}

export async function resolveHazard(id) {
  const res = await axios.post(`${BASE}/hazards/${id}/resolve`)
  return res.data
}

// ── Mock data for frontend development without backend ──────────────────
export const MOCK_HAZARDS = [
  {
    id: 'H001',
    type: 'pothole',
    severity: 'HIGH',
    poleId: 'pole_001',
    lat: 12.8230,
    lon: 80.0444,
    depthCm: 12,
    confidence: 0.91,
    timestamp: new Date().toISOString(),
    imageData: null,
  },
  {
    id: 'H002',
    type: 'waste',
    severity: 'MEDIUM',
    poleId: 'pole_002',
    lat: 12.8195,
    lon: 80.0398,
    depthCm: null,
    confidence: 0.76,
    timestamp: new Date(Date.now() - 300000).toISOString(),
    imageData: null,
  },
  {
    id: 'H003',
    type: 'pothole',
    severity: 'LOW',
    poleId: 'pole_001',
    lat: 12.8210,
    lon: 80.0421,
    depthCm: 4,
    confidence: 0.61,
    timestamp: new Date(Date.now() - 900000).toISOString(),
    imageData: null,
  },
]