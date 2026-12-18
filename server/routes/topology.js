const express = require('express')
const { randomUUID } = require('node:crypto')
const { readData, writeData } = require('../services/storage')

const router = express.Router()

// Return all saved topology connections.
router.get('/', async (req, res, next) => {
  try {
    const links = await readData('topology.json')
    res.json(links)
  } catch (error) {
    next(error)
  }
})

// Create a connection between two registered devices.
router.post('/', async (req, res, next) => {
  try {
    const { sourceId, targetId } = req.body

    if (
      typeof sourceId !== 'string' ||
      typeof targetId !== 'string' ||
      !sourceId.trim() ||
      !targetId.trim()
    ) {
      return res.status(400).json({
        message: 'Please select two valid devices.'
      })
    }

    if (sourceId === targetId) {
      return res.status(400).json({
        message: 'A device cannot be connected to itself.'
      })
    }

    const [devices, links] = await Promise.all([
      readData('devices.json'),
      readData('topology.json')
    ])

    const source = devices.find(device => String(device.id) === sourceId)
    const target = devices.find(device => String(device.id) === targetId)

    if (!source || !target) {
      return res.status(404).json({
        message: 'One or both selected devices no longer exist.'
      })
    }

    const duplicate = links.some(link =>
      (link.sourceId === sourceId && link.targetId === targetId) ||
      (link.sourceId === targetId && link.targetId === sourceId)
    )

    if (duplicate) {
      return res.status(409).json({
        message: 'This connection already exists.'
      })
    }

    const connection = {
      id: randomUUID(),
      sourceId,
      targetId,
      sourceName: source.name,
      targetName: target.name,
      createdAt: new Date().toISOString()
    }

    links.push(connection)
    await writeData('topology.json', links)

    res.status(201).json(connection)
  } catch (error) {
    next(error)
  }
})

// Delete a saved topology connection.
router.delete('/:id', async (req, res, next) => {
  try {
    const links = await readData('topology.json')
    const updatedLinks = links.filter(link => link.id !== req.params.id)

    if (updatedLinks.length === links.length) {
      return res.status(404).json({
        message: 'Topology connection not found.'
      })
    }

    await writeData('topology.json', updatedLinks)
    res.json({
      success: true,
      message: 'Topology connection deleted successfully.'
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router
