
const { readData, writeData } = require('./storage')

const FILE = 'monitoring-history.json'
const MAX_RECORDS = 5000

async function recordMonitoringResult(device, result) {
  const history = await readData(FILE)

  history.push({
    id: `${device.id}-${Date.now()}`,
    deviceId: device.id,
    deviceName: device.name,
    ip: device.ip,
    status: result.status,
    latency: result.latency,
    checkedAt: new Date().toISOString()
  })

  if (history.length > MAX_RECORDS) {
    history.splice(0, history.length - MAX_RECORDS)
  }

  await writeData(FILE, history)
}

async function getMonitoringHistory() {
  return readData(FILE)
}

module.exports = {
  recordMonitoringResult,
  getMonitoringHistory
}
