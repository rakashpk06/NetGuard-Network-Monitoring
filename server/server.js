
const express = require('express')
const cors = require('cors')
const { readData } = require('./services/storage')

const deviceRoutes = require('./routes/devices')
const incidentRoutes = require('./routes/incidents')
const monitoringRoutes = require('./routes/monitoring')

const app = express()
const PORT = 5000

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

app.use('/api/devices', deviceRoutes)
app.use('/api/incidents', incidentRoutes)
app.use('/api/monitoring', monitoringRoutes)

app.use((error, req, res, next) => {
  console.error(error)

  res.status(500).json({
    message: 'Internal server error'
  })
})

app.listen(PORT, () => {
  console.log(`NetGuard API running at http://localhost:${PORT}`)
})
