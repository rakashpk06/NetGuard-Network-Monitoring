const API_URL = 'http://localhost:5000/api'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('netguard_token')
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'API request failed')
  }

  return data
}

export const api = {
  health: () => request('/health'),
  register: (user) => request('/auth/register', { method: 'POST', body: JSON.stringify(user) }),
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),

  // Devices
  getDevices: () => request('/devices'),

  addDevice: (device) =>
    request('/devices', {
      method: 'POST',
      body: JSON.stringify(device),
    }),

  deleteDevice: (id) =>
    request(`/devices/${id}`, {
      method: 'DELETE',
    }),

  // Monitoring
  pingDevice: (id) =>
    request(`/monitoring/${id}/ping`, {
      method: 'POST',
    }),

  checkAllDevices: () =>
    request('/monitoring/check-all', {
      method: 'POST',
    }),

  getMonitoringHistory: () =>
    request('/monitoring/history'),

  // Incidents
  getIncidents: () => request('/incidents'),

  addIncident: (incident) =>
    request('/incidents', {
      method: 'POST',
      body: JSON.stringify(incident),
    }),

  resolveIncident: (id) =>
    request(`/incidents/${id}/resolve`, {
      method: 'PATCH',
    }),

  // Network diagnostics
  runDiagnostic: (type, target) =>
    request(`/diagnostics/${type}`, {
      method: 'POST',
      body: JSON.stringify({ target }),
    }),

  // Security monitoring
  getSecurityAlerts: () => request('/security/alerts'),

  scanSecurity: () =>
    request('/security/scan', { method: 'POST' }),

  acknowledgeSecurityAlert: (id) =>
    request(`/security/alerts/${id}/acknowledge`, { method: 'PATCH' }),

  // Topology
  getTopology: () =>
    request('/topology'),

  addTopologyConnection: (connection) =>
    request('/topology', {
      method: 'POST',
      body: JSON.stringify(connection),
    }),

  deleteTopologyConnection: (id) =>
    request(`/topology/${id}`, {
      method: 'DELETE',
    }),
}
