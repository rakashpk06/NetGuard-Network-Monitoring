
const express = require('express')

const { readData, writeData } = require('../services/storage')
const { pingDevice } = require('../services/pingService')

const {
  recordMonitoringResult,
  getMonitoringHistory
} = require('../services/monitoringHistory')

const router = express.Router()

// Check and save one device result
async function checkAndSave(device) {
  const result = await pingDevice(device.ip)

  device.status = result.status
  device.latency = result.latency
  device.lastChecked = new Date().toISOString()

  await recordMonitoringResult(device, result)

  return {
    device: device.name,
    ip: device.ip,
    ...result,
    lastChecked: device.lastChecked
  }
}

// Get monitoring history
router.get('/history', async (req, res, next) => {
  try {
    const history = await getMonitoringHistory()
    res.json(history)
  } catch (error) {
    next(error)
  }
})

// Check one device
router.post('/:id/ping', async (req, res, next) => {
  try {
    const devices = await readData('devices.json')

    const device = devices.find(
      item => String(item.id) === req.params.id
    )

    if (!device) {
      return res.status(404).json({
        message: 'Device not found'
      })
    }

    const result = await checkAndSave(device)

    await writeData('devices.json', devices)

    res.json(result)
  } catch (error) {
    next(error)
  }
})

// Check all devices
router.post('/check-all', async (req, res, next) => {
  try {
    const devices = await readData('devices.json')

    const results = await Promise.all(
      devices.map(device => checkAndSave(device))
    )

    await writeData('devices.json', devices)

    res.json(results)
  } catch (error) {
    next(error)
  }
})

module.exports = router
