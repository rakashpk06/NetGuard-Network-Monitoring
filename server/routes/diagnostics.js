const express = require('express')
const dns = require('node:dns').promises
const os = require('node:os')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const net = require('node:net')

const router = express.Router()
const execFileAsync = promisify(execFile)

function validTarget(value) {
  if (typeof value !== 'string' || value.length > 253) return false
  const target = value.trim()
  if (!target || /[\\s\\/\\\\]/.test(target)) return false
  if (net.isIP(target)) return true
  return /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\\.(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?))*$/.test(target)
}

function getTarget(req, res) {
  const target = typeof req.body?.target === 'string' ? req.body.target.trim() : ''
  if (!validTarget(target)) {
    res.status(400).json({ message: 'Enter a valid IPv4/IPv6 address or hostname.' })
    return null
  }
  return target
}

router.post('/ping', async (req, res) => {
  const target = getTarget(req, res)
  if (!target) return
  const windows = os.platform() === 'win32'
  const args = windows ? ['-n', '1', '-w', '3000', target] : ['-c', '1', '-W', '3', target]
  const started = Date.now()
  try {
    const result = await execFileAsync('ping', args, { timeout: 5000, windowsHide: true, maxBuffer: 1024 * 1024 })
    const output = `${result.stdout || ''}\n${result.stderr || ''}`.trim()
    const latencyMatch = output.match(/(?:time|time[=<])\s*([0-9.]+)\s*ms/i) || output.match(/time[=<]([0-9.]+)ms/i)
    res.json({
      title: 'Ping test',
      target,
      completedAt: new Date().toISOString(),
      success: true,
      status: 'Reachable',
      latency: latencyMatch ? Number(latencyMatch[1]) : Date.now() - started,
      sent: 1,
      received: 1,
      summary: `The target responded to an ICMP echo request.`,
      rawOutput: output,
    })
  } catch (error) {
    const output = `${error.stdout || ''}\n${error.stderr || ''}`.trim()
    res.json({
      title: 'Ping test',
      target,
      completedAt: new Date().toISOString(),
      success: false,
      status: 'No response',
      latency: null,
      sent: 1,
      received: 0,
      summary: 'No ping reply was received. ICMP may be blocked by a firewall or the host may be unreachable.',
      rawOutput: output || error.message,
    })
  }
})

router.post('/dns', async (req, res) => {
  const target = getTarget(req, res)
  if (!target) return
  try {
    const addresses = net.isIP(target)
      ? [{ address: target, family: net.isIP(target) }]
      : await dns.lookup(target, { all: true, verbatim: true })
    res.json({
      title: 'DNS lookup',
      target,
      completedAt: new Date().toISOString(),
      success: addresses.length > 0,
      addresses,
      summary: addresses.length ? `Resolved ${target} to ${addresses.length} address(es).` : 'No address records were returned.',
    })
  } catch (error) {
    res.status(502).json({ message: `DNS lookup failed: ${error.code || error.message}` })
  }
})

router.post('/traceroute', async (req, res) => {
  const target = getTarget(req, res)
  if (!target) return
  const windows = os.platform() === 'win32'
  const command = windows ? 'tracert' : 'traceroute'
  const args = windows ? ['-d', '-h', '12', '-w', '1000', target] : ['-n', '-m', '12', '-w', '1', target]
  try {
    const result = await execFileAsync(command, args, {
      timeout: 18000,
      windowsHide: true,
      maxBuffer: 1024 * 1024,
    })
    const output = `${result.stdout || ''}\n${result.stderr || ''}`.trim()
    const hops = output.split(/\r?\n/).filter(line => /^\s*\d+\s+/.test(line)).map(line => line.trim())
    res.json({
      title: 'Traceroute',
      target,
      completedAt: new Date().toISOString(),
      success: hops.length > 0,
      hops,
      summary: hops.length ? `Collected ${hops.length} route hop(s).` : 'The command completed but no route hops were parsed.',
      rawOutput: output,
    })
  } catch (error) {
    const output = `${error.stdout || ''}\n${error.stderr || ''}`.trim()
    const message = error.code === 'ENOENT'
      ? 'Traceroute utility was not found on the backend computer.'
      : error.killed
        ? 'Traceroute timed out. Some hops may be filtered or unreachable.'
        : (output || error.message)
    res.status(200).json({
      title: 'Traceroute',
      target,
      completedAt: new Date().toISOString(),
      success: false,
      hops: output.split(/\r?\n/).filter(line => /^\s*\d+\s+/.test(line)).map(line => line.trim()),
      summary: message,
      rawOutput: output,
    })
  }
})

module.exports = router
