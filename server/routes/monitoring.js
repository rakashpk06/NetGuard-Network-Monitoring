
const express = require('express')
const { readData, writeData } = require('../services/storage')
const { pingDevice } = require('../services/pingService')

const router = express.Router()

router.post('/:id/ping', async (req, res, next) => {
  try {
    const devices = await readData('devices.json')

    const device = devices.find(
      item => item.id === req.params.id
    )

    if (!device) {
      return res.status(404).json({
        message: 'Device not found.'
      })
    }

    const result = await pingDevice(device.ip)

    device.status = result.status
    device.latency = result.latency
    device.lastChecked = new Date().toISOString()

    await writeData('devices.json', devices)

    res.json({
      device: device.name,
      ip: device.ip,
      ...result,
      lastChecked: device.lastChecked
    })
  } catch (error) {
    next(error)
  }
})

router.post('/check-all', async (req, res, next) => {
  try {
    const devices = await readData('devices.json')

    const results = await Promise.all(
      devices.map(async device => {
        const result = await pingDevice(device.ip)

        device.status = result.status
        device.latency = result.latency
        device.lastChecked = new Date().toISOString()

        return {
          device: device.name,
          ip: device.ip,
          ...result
        }
      })
    )

    await writeData('devices.json', devices)

    res.json(results)
  } catch (error) {
    next(error)
  }
})

module.exports = router
