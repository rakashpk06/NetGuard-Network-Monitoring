const express = require('express')
const net = require('node:net')
const { randomUUID } = require('node:crypto')
const { readData, writeData } = require('../services/storage')

const router = express.Router()

const validTypes = [
  'Router',
  'Switch',
  'Server',
  'Computer',
  'Access Point'
]

router.get('/', async (req, res, next) => {
  try {
    res.json(await readData('devices.json'))
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const { name, ip, type, location } = req.body

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      typeof ip !== 'string' ||
      net.isIP(ip) !== 4 ||
      !validTypes.includes(type) ||
      (location !== undefined &&
        (typeof location !== 'string' || location.length > 100))
    ) {
      return res.status(400).json({
        message: 'Please provide a valid device name, IPv4 address, type and location.'
      })
    }

    const devices = await readData('devices.json')

    if (devices.some(device => device.ip === ip)) {
      return res.status(409).json({
        message: 'A device with this IP address already exists.'
      })
    }

    const device = {
      id: randomUUID(),
      name: name.trim(),
      ip,
      type,
      location: location?.trim() || 'Not specified',
      status: 'Unknown',
      latency: null
    }

    devices.push(device)
    await writeData('devices.json', devices)

    res.status(201).json(device)
  } catch (error) {
    next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const devices = await readData('devices.json')
    const updatedDevices = devices.filter(
      device => String(device.id) !== req.params.id
    )

    if (updatedDevices.length === devices.length) {
      return res.status(404).json({
        message: 'Device not found.'
      })
    }

    // Remove any topology connections involving the deleted device.
    const links = await readData('topology.json')
    const updatedLinks = links.filter(link =>
      link.sourceId !== req.params.id &&
      link.targetId !== req.params.id
    )

    await writeData('devices.json', updatedDevices)
    await writeData('topology.json', updatedLinks)

    res.json({
      message: 'Device and its topology connections deleted successfully.'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
