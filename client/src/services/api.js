
const API_URL = 'http://localhost:5000/api'

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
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
}
