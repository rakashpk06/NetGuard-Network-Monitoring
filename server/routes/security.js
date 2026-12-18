const express = require('express')
const { randomUUID } = require('node:crypto')
const { readData, writeData } = require('../services/storage')

const router = express.Router()
const ALERTS_FILE = 'security-alerts.json'
const HISTORY_FILE = 'monitoring-history.json'
const DEVICES_FILE = 'devices.json'

async function getAlerts() {
  try {
    const alerts = await readData(ALERTS_FILE)
    return Array.isArray(alerts) ? alerts : []
  } catch {
    await writeData(ALERTS_FILE, [])
    return []
  }
}

router.get('/alerts', async (req, res, next) => {
  try {
    res.json(await getAlerts())
  } catch (error) { next(error) }
})

router.post('/scan', async (req, res, next) => {
  try {
    const history = await readData(HISTORY_FILE)
    const devices = await readData(DEVICES_FILE)
    const alerts = await getAlerts()
    const deviceList = Array.isArray(devices) ? devices : []
    const records = Array.isArray(history) ? history : []
    const now = new Date().toISOString()

    for (const device of deviceList) {
      const checks = records
        .filter(record => record.deviceId === device.id)
        .sort((a, b) => new Date(b.checkedAt || b.timestamp || 0) - new Date(a.checkedAt || a.timestamp || 0))
        .slice(0, 3)

      const repeatedFailure = checks.length >= 3 && checks.every(record =>
        String(record.status || '').toLowerCase() === 'offline'
      )

      const existing = alerts.find(alert =>
        alert.deviceId === device.id && alert.rule === 'REPEATED_CONNECTIVITY_FAILURE' && alert.status !== 'Resolved'
      )

      if (repeatedFailure && !existing) {
        alerts.unshift({
          id: randomUUID(),
          rule: 'REPEATED_CONNECTIVITY_FAILURE',
          title: 'Repeated connectivity failures',
          description: `The last three recorded monitoring checks failed for ${device.name}. Review device availability and network path.`,
          deviceId: device.id,
          deviceName: device.name,
          ip: device.ip,
          severity: 'Medium',
          status: 'Open',
          createdAt: now,
          acknowledgedAt: null,
        })
      }

      if (!repeatedFailure && existing && String(checks[0]?.status || '').toLowerCase() === 'online') {
        existing.status = 'Resolved'
        existing.resolvedAt = now
      }
    }

    const trimmed = alerts.slice(0, 500)
    await writeData(ALERTS_FILE, trimmed)
    res.json({ success: true, scannedDevices: deviceList.length, alerts: trimmed })
  } catch (error) { next(error) }
})

router.patch('/alerts/:id/acknowledge', async (req, res, next) => {
  try {
    const alerts = await getAlerts()
    const alert = alerts.find(item => item.id === req.params.id)
    if (!alert) return res.status(404).json({ message: 'Security alert not found.' })
    if (alert.status === 'Open') {
      alert.status = 'Acknowledged'
      alert.acknowledgedAt = new Date().toISOString()
      await writeData(ALERTS_FILE, alerts)
    }
    res.json(alert)
  } catch (error) { next(error) }
})

module.exports = router
