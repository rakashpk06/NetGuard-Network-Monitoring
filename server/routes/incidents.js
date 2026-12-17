
const express = require('express')
const { randomUUID } = require('node:crypto')
const { readData, writeData } = require('../services/storage')

const router = express.Router()

router.get('/', async (req, res, next) => {
  try {
    res.json(await readData('incidents.json'))
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const { title, device, priority } = req.body

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 150 ||
      typeof device !== 'string' ||
      device.length > 100 ||
      !['Low', 'Medium', 'High', 'Critical'].includes(priority)
    ) {
      return res.status(400).json({
        message: 'Invalid incident details.'
      })
    }

    const incidents = await readData('incidents.json')

    const incident = {
      id: randomUUID(),
      title: title.trim(),
      device,
      priority,
      status: 'Open',
      createdAt: new Date().toISOString()
    }

    incidents.unshift(incident)
    await writeData('incidents.json', incidents)

    res.status(201).json(incident)
  } catch (error) {
    next(error)
  }
})

router.patch('/:id/resolve', async (req, res, next) => {
  try {
    const incidents = await readData('incidents.json')
    const incident = incidents.find(
      item => item.id === req.params.id
    )

    if (!incident) {
      return res.status(404).json({
        message: 'Incident not found.'
      })
    }

    incident.status = 'Resolved'
    incident.resolvedAt = new Date().toISOString()

    await writeData('incidents.json', incidents)
    res.json(incident)
  } catch (error) {
    next(error)
  }
})

module.exports = router
