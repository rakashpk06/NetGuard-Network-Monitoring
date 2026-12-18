const express = require('express')
const cors = require('cors')

const deviceRoutes = require('./routes/devices')
const incidentRoutes = require('./routes/incidents')
const monitoringRoutes = require('./routes/monitoring')
const topologyRoutes = require('./routes/topology')

const { startMonitoring } = require('./services/monitoringScheduler')

const app = express()
const PORT = Number(process.env.PORT) || 5000

app.use(cors({
  origin: 'http://localhost:5173'
}))

app.use(express.json({ limit: '20kb' }))

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'NetGuard API is running',
    timestamp: new Date().toISOString()
  })
})

app.use('/api/auth', require('./routes/auth'))
app.use('/api', require('./middleware/auth').authenticate)
app.use('/api/diagnostics', require('./routes/diagnostics'))
app.use('/api/security', require('./routes/security'))
app.use('/api/devices', deviceRoutes)
app.use('/api/incidents', incidentRoutes)
app.use('/api/monitoring', monitoringRoutes)
app.use('/api/topology', topologyRoutes)

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  })
})

app.use((error, req, res, next) => {
  console.error('[API ERROR]', error)
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  })
})

app.listen(PORT, () => {
  console.log('================================')
  console.log('       NETGUARD SERVER')
  console.log('================================')
  console.log(`API running: http://localhost:${PORT}`)
  console.log(`Health: http://localhost:${PORT}/api/health`)
  console.log('Monitoring: Automatic checks every 30 seconds')
  console.log('Topology: Persistent backend storage enabled')
  if (!process.env.NETGUARD_AUTH_SECRET) {
    console.warn('[SECURITY] NETGUARD_AUTH_SECRET is not set. The development fallback secret is being used. Set a strong secret before deployment.')
  }
  console.log('================================')

  startMonitoring()
})
