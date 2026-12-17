
const { execFile } = require('node:child_process')
const { performance } = require('node:perf_hooks')
const net = require('node:net')

function pingDevice(ip) {
  return new Promise((resolve) => {
    if (net.isIP(ip) !== 4) {
      return resolve({
        status: 'Invalid',
        latency: null
      })
    }

    const started = performance.now()

    const args = process.platform === 'win32'
      ? ['-n', '1', '-w', '2000', ip]
      : ['-c', '1', '-W', '2', ip]

    execFile(
      'ping',
      args,
      { timeout: 4000, windowsHide: true },
      (error) => {
        if (error) {
          return resolve({
            status: 'Offline',
            latency: null
          })
        }

        resolve({
          status: 'Online',
          latency: Math.round(performance.now() - started)
        })
      }
    )
  })
}

module.exports = { pingDevice }
