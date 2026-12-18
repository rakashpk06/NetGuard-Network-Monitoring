
const crypto = require('node:crypto')

const { readData, writeData } = require('./storage')
const { pingDevice } = require('./pingService')

const {
  recordMonitoringResult
} = require('./monitoringHistory')

let isRunning = false

// Create an incident if one is not already open.
async function createIncident(device) {
  const incidents = await readData('incidents.json')

  const existingIncident = incidents.find(
    incident =>
      String(incident.deviceId) === String(device.id) &&
      incident.source === 'monitoring' &&
      incident.status !== 'Resolved'
  )

  // Prevent duplicate incidents.
  if (existingIncident) {
    return
  }

  const incident = {
    id: crypto.randomUUID(),
    title: `Device Offline: ${device.name}`,
    device: device.name,
    deviceId: device.id,
    ip: device.ip,
    priority: 'High',
    status: 'Open',
    source: 'monitoring',
    createdAt: new Date().toISOString()
  }

  incidents.unshift(incident)

  await writeData('incidents.json', incidents)

  console.log(
    `[INCIDENT] Created High-priority incident for ${device.name}`
  )
}

// Resolve monitoring incidents when a device recovers.
async function resolveMonitoringIncident(device) {
  const incidents = await readData('incidents.json')

  let changed = false

  for (const incident of incidents) {
    if (
      String(incident.deviceId) === String(device.id) &&
      incident.source === 'monitoring' &&
      incident.status !== 'Resolved'
    ) {
      incident.status = 'Resolved'
      incident.resolvedAt = new Date().toISOString()

      changed = true

      console.log(
        `[INCIDENT] Automatically resolved incident for ${device.name}`
      )
    }
  }

  if (changed) {
    await writeData('incidents.json', incidents)
  }
}

// Run one complete monitoring cycle.
async function runMonitoringCycle() {
  if (isRunning) {
    console.log('[MONITOR] Previous cycle still running. Skipping.')
    return
  }

  isRunning = true

  try {
    const devices = await readData('devices.json')

    for (const device of devices) {
      try {
        const result = await pingDevice(device.ip)

        device.status = result.status
        device.latency = result.latency
        device.lastChecked = new Date().toISOString()

        // Save monitoring history.
        await recordMonitoringResult(device, result)

        console.log(
          `[MONITOR] ${device.name}: ${result.status}` +
          (result.latency !== null
            ? ` (${result.latency} ms)`
            : '')
        )

        // Create an incident whenever a device is offline.
        // Duplicate prevention is handled inside createIncident().
        if (result.status === 'Offline') {
          await createIncident(device)
        }

        // Resolve any monitoring incident when the device is online.
        if (result.status === 'Online') {
          await resolveMonitoringIncident(device)
        }

      } catch (deviceError) {
        console.error(
          `[MONITOR ERROR] ${device.name}:`,
          deviceError.message
        )
      }
    }

    // Save the latest device statuses.
    await writeData('devices.json', devices)

  } catch (error) {
    console.error('[MONITOR ERROR]', error.message)

  } finally {
    isRunning = false
  }
}

// Start automatic monitoring.
function startMonitoring() {
  console.log('[MONITOR] Automatic monitoring started')

  // Run immediately.
  runMonitoringCycle()

  // Repeat every 30 seconds.
  setInterval(runMonitoringCycle, 30000)
}

module.exports = {
  startMonitoring,
  runMonitoringCycle
}
