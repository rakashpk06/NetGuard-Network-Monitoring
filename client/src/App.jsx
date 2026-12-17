
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Menu,
  Monitor,
  Network,
  Plus,
  Router,
  Search,
  Server,
  ShieldCheck,
  X,
  Trash2,
  RefreshCw,
  Wifi,
} from 'lucide-react'

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { api } from './services/api'

// Sample chart data only. Real traffic monitoring will be added later.
const trafficData = [
  { time: '08:00', inbound: 35, outbound: 20 },
  { time: '09:00', inbound: 48, outbound: 28 },
  { time: '10:00', inbound: 42, outbound: 32 },
  { time: '11:00', inbound: 65, outbound: 40 },
  { time: '12:00', inbound: 55, outbound: 35 },
  { time: '13:00', inbound: 78, outbound: 48 },
  { time: '14:00', inbound: 68, outbound: 42 },
  { time: '15:00', inbound: 88, outbound: 60 },
]

const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Devices', icon: Monitor },
  { name: 'Monitoring', icon: Activity },
  { name: 'Incidents', icon: AlertTriangle },
]

function StatCard({ title, value, detail, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className={`rounded-lg p-2 ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2 className="mt-4 text-3xl font-bold text-white">{value}</h2>
      <p className="mt-2 text-xs text-slate-400">{detail}</p>
    </div>
  )
}

function StatusBadge({ status }) {
  const styles = {
    Online: 'bg-emerald-500/10 text-emerald-400',
    Offline: 'bg-red-500/10 text-red-400',
    Unknown: 'bg-slate-700 text-slate-300',
    Invalid: 'bg-amber-500/10 text-amber-400',
    Resolved: 'bg-emerald-500/10 text-emerald-400',
    Open: 'bg-red-500/10 text-red-400',
    Investigating: 'bg-amber-500/10 text-amber-400',
  }

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] || 'bg-slate-700 text-slate-300'
      }`}
    >
      {status}
    </span>
  )
}

function DeviceIcon({ type }) {
  if (type === 'Router') return <Router size={19} />
  if (type === 'Server') return <Server size={19} />
  if (type === 'Access Point') return <Wifi size={19} />
  if (type === 'Switch') return <Network size={19} />
  return <Monitor size={19} />
}

export default function App() {
  const [devices, setDevices] = useState([])
  const [incidents, setIncidents] = useState([])

  const [activePage, setActivePage] = useState('Dashboard')
  const [search, setSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showAdd, setShowAdd] = useState(false)
  const [showIncident, setShowIncident] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [checkingDevice, setCheckingDevice] = useState(null)

  const [newDevice, setNewDevice] = useState({
    name: '',
    ip: '',
    type: 'Computer',
    location: '',
  })

  const [newIncident, setNewIncident] = useState({
    title: '',
    device: '',
    priority: 'Medium',
  })

  // Load devices and incidents from backend.
  async function loadDashboard() {
    try {
      setLoading(true)
      setError('')

      const [deviceData, incidentData] = await Promise.all([
        api.getDevices(),
        api.getIncidents(),
      ])

      setDevices(deviceData)
      setIncidents(incidentData)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  // Dashboard calculations.
  const onlineCount = devices.filter(
    device => device.status === 'Online'
  ).length

  const offlineCount = devices.filter(
    device => device.status === 'Offline'
  ).length

  const unknownCount = devices.length - onlineCount - offlineCount

  const availability = devices.length
    ? ((onlineCount / devices.length) * 100).toFixed(1)
    : '0.0'

  const openIncidents = incidents.filter(
    incident => incident.status !== 'Resolved'
  ).length

  const filteredDevices = useMemo(() => {
    return devices.filter(device =>
      `${device.name} ${device.ip} ${device.type}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  }, [devices, search])

  const pageTitles = {
    Dashboard: 'Network Overview',
    Devices: 'Device Management',
    Monitoring: 'Network Monitoring',
    Incidents: 'Incident Management',
  }

  // Add device using backend API.
  async function addDevice(event) {
    event.preventDefault()

    try {
      setError('')
      setSuccess('')

      const savedDevice = await api.addDevice(newDevice)

      setDevices(previous => [...previous, savedDevice])

      setNewDevice({
        name: '',
        ip: '',
        type: 'Computer',
        location: '',
      })

      setShowAdd(false)
      setSuccess('Device successfully added.')
    } catch (err) {
      setError(err.message)
    }
  }

  // Check one device using real backend ping.
  async function checkDevice(deviceId) {
    try {
      setError('')
      setSuccess('')
      setCheckingDevice(deviceId)

      const result = await api.pingDevice(deviceId)

      setDevices(previous =>
        previous.map(device =>
          device.id === deviceId
            ? {
                ...device,
                status: result.status,
                latency: result.latency,
                lastChecked: result.lastChecked,
              }
            : device
        )
      )

      setSuccess(
        `${result.device}: ${result.status}` +
        (result.latency !== null
          ? ` (${result.latency} ms)`
          : '')
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setCheckingDevice(null)
    }
  }

  // Check all registered devices.
  async function checkAllDevices() {
    try {
      setError('')
      setSuccess('')
      setChecking(true)

      const results = await api.checkAllDevices()

      setDevices(previous =>
        previous.map(device => {
          const result = results.find(
            item => item.ip === device.ip
          )

          return result
            ? {
                ...device,
                status: result.status,
                latency: result.latency,
                lastChecked: result.lastChecked,
              }
            : device
        })
      )

      const online = results.filter(
        item => item.status === 'Online'
      ).length

      setSuccess(
        `Monitoring completed: ${online}/${results.length} devices responded.`
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setChecking(false)
    }
  }

  // Delete device using backend API.
  async function deleteDevice(deviceId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this device?'
    )

    if (!confirmed) return

    try {
      setError('')
      await api.deleteDevice(deviceId)

      setDevices(previous =>
        previous.filter(device => device.id !== deviceId)
      )

      setSuccess('Device deleted successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  // Create incident.
  async function addIncident(event) {
    event.preventDefault()

    try {
      setError('')
      const savedIncident = await api.addIncident(newIncident)

      setIncidents(previous => [
        savedIncident,
        ...previous,
      ])

      setNewIncident({
        title: '',
        device: '',
        priority: 'Medium',
      })

      setShowIncident(false)
      setSuccess('Incident created successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  // Resolve incident using backend API.
  async function resolveIncident(id) {
    try {
      setError('')

      const updatedIncident = await api.resolveIncident(id)

      setIncidents(previous =>
        previous.map(item =>
          item.id === id ? updatedIncident : item
        )
      )

      setSuccess('Incident resolved successfully.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100">

      {/* Mobile menu overlay */}
      {mobileMenu && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-[#0f172a] transition-transform lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-600 p-2">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold">NetGuard</h1>
              <p className="text-xs text-slate-500">
                Network Operations
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileMenu(false)}
            className="lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            {navItems.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => {
                  setActivePage(name)
                  setMobileMenu(false)
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                  activePage === name
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={19} />
                {name}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-slate-800/60 p-3">
            <div className="rounded-full bg-blue-500/20 p-2 text-blue-400">
              <ShieldCheck size={20} />
            </div>

            <div>
              <p className="text-sm font-medium">Administrator</p>
              <p className="text-xs text-slate-500">
                Local demo account
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:ml-64">

        {/* Top navigation */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-800 bg-[#0b1120]/95 px-5 backdrop-blur md:px-8">

          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="lg:hidden"
            >
              <Menu size={23} />
            </button>

            <div>
              <h2 className="text-lg font-semibold">
                {pageTitles[activePage]}
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                NetGuard / {activePage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              API connected
            </div>

            <button
              onClick={loadDashboard}
              title="Refresh dashboard"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
            >
              <RefreshCw size={19} />
            </button>

            <button className="relative rounded-lg p-2 text-slate-400 hover:bg-slate-800">
              <Bell size={20} />
              {openIncidents > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold">
              A
            </div>
          </div>
        </header>

        <div className="space-y-7 p-5 md:p-8">

          {/* Notifications */}
          {loading && (
            <div className="rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm text-slate-300">
              Loading network information...
            </div>
          )}

          {error && (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
              <span>{error}</span>
              <button onClick={() => setError('')}>
                <X size={18} />
              </button>
            </div>
          )}

          {success && (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400">
              <span>{success}</span>
              <button onClick={() => setSuccess('')}>
                <X size={18} />
              </button>
            </div>
          )}

          {/* Page heading and actions */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold">
                Welcome to NetGuard
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Monitor and manage your network infrastructure.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                disabled={checking || loading}
                onClick={checkAllDevices}
                className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw size={17} className={checking ? 'animate-spin' : ''} />
                {checking ? 'Checking...' : 'Check All Devices'}
              </button>

              <button
                onClick={() => setShowAdd(true)}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"
              >
                <Plus size={18} />
                Add Device
              </button>
            </div>
          </div>

          {/* Dashboard and monitoring */}
          {(activePage === 'Dashboard' || activePage === 'Monitoring') && (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Devices"
                  value={devices.length}
                  detail="Registered devices"
                  icon={Network}
                  color="bg-blue-500/10 text-blue-400"
                />

                <StatCard
                  title="Online Devices"
                  value={onlineCount}
                  detail="Responding to ping"
                  icon={CheckCircle2}
                  color="bg-emerald-500/10 text-emerald-400"
                />

                <StatCard
                  title="Offline Devices"
                  value={offlineCount}
                  detail="Not responding to ping"
                  icon={AlertTriangle}
                  color="bg-red-500/10 text-red-400"
                />

                <StatCard
                  title="Availability"
                  value={`${availability}%`}
                  detail={`${unknownCount} devices not checked`}
                  icon={Activity}
                  color="bg-violet-500/10 text-violet-400"
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-3">

                {/* Traffic chart */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 xl:col-span-2">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">
                        Network Traffic
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Illustrative sample traffic · Mbps
                      </p>
                    </div>

                    <div className="flex gap-4 text-xs">
                      <span className="flex items-center gap-2 text-blue-400">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        Inbound
                      </span>

                      <span className="flex items-center gap-2 text-violet-400">
                        <span className="h-2 w-2 rounded-full bg-violet-500" />
                        Outbound
                      </span>
                    </div>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trafficData}>
                        <defs>
                          <linearGradient id="inboundFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>

                          <linearGradient id="outboundFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />

                        <XAxis
                          dataKey="time"
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                        />

                        <YAxis
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                        />

                        <Tooltip
                          contentStyle={{
                            background: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: 8,
                          }}
                        />

                        <Area
                          type="monotone"
                          dataKey="inbound"
                          stroke="#3b82f6"
                          fill="url(#inboundFill)"
                          strokeWidth={2}
                        />

                        <Area
                          type="monotone"
                          dataKey="outbound"
                          stroke="#8b5cf6"
                          fill="url(#outboundFill)"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Network health */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <h3 className="font-semibold">Network Health</h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Current device status
                  </p>

                  <div className="my-8 flex justify-center">
                    <div
                      className="relative flex h-40 w-40 items-center justify-center rounded-full"
                      style={{
                        background: `conic-gradient(#10b981 ${availability}%, #334155 0)`,
                      }}
                    >
                      <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-slate-900">
                        <span className="text-3xl font-bold">
                          {availability}%
                        </span>
                        <span className="text-xs text-slate-500">
                          Availability
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Online</span>
                      <span className="text-emerald-400">{onlineCount}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">Offline</span>
                      <span className="text-red-400">{offlineCount}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-400">Unknown</span>
                      <span className="text-slate-300">{unknownCount}</span>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* Device management */}
          {(activePage === 'Dashboard' || activePage === 'Devices') && (
            <section className="rounded-xl border border-slate-800 bg-slate-900">

              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold">Network Devices</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Manage registered infrastructure
                  </p>
                </div>

                <div className="relative">
                  <Search
                    className="absolute left-3 top-2.5 text-slate-500"
                    size={17}
                  />

                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search devices..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500 sm:w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-950/50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Device</th>
                      <th className="px-5 py-4">IP Address</th>
                      <th className="px-5 py-4">Type</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Latency</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {filteredDevices.map(device => (
                      <tr key={device.id} className="hover:bg-slate-800/40">

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-slate-800 p-2 text-blue-400">
                              <DeviceIcon type={device.type} />
                            </div>

                            <div>
                              <p className="font-medium">{device.name}</p>
                              <p className="mt-1 text-xs text-slate-500">
                                {device.location}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 font-mono text-xs text-slate-400">
                          {device.ip}
                        </td>

                        <td className="px-5 py-4 text-slate-400">
                          {device.type}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={device.status} />
                        </td>

                        <td className="px-5 py-4 text-slate-400">
                          {device.latency == null
                            ? '—'
                            : `${device.latency} ms`}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              disabled={checkingDevice === device.id || checking}
                              onClick={() => checkDevice(device.id)}
                              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs hover:border-blue-500 hover:text-blue-400 disabled:opacity-50"
                            >
                              {checkingDevice === device.id
                                ? 'Checking...'
                                : 'Ping'}
                            </button>

                            <button
                              onClick={() => deleteDevice(device.id)}
                              title="Delete device"
                              className="rounded-md p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredDevices.length === 0 && (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No devices found.
                  </p>
                )}
              </div>

              <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
                {filteredDevices.length} devices shown · Backend records
              </div>
            </section>
          )}

          {/* Incidents */}
          {(activePage === 'Dashboard' || activePage === 'Incidents') && (
            <section className="rounded-xl border border-slate-800 bg-slate-900">

              <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold">Recent Incidents</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Network events and issue tracking
                  </p>
                </div>

                <button
                  onClick={() => setShowIncident(true)}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm hover:border-blue-500 hover:text-blue-400"
                >
                  <Plus size={17} />
                  Create Incident
                </button>
              </div>

              <div className="divide-y divide-slate-800">
                {incidents.map(item => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-slate-800 p-2 text-amber-400">
                        <AlertTriangle size={18} />
                      </div>

                      <div>
                        <p className="text-sm font-medium">{item.title}</p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.device} · {
                            item.createdAt
                              ? new Date(item.createdAt).toLocaleString()
                              : 'Date unavailable'
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`text-xs ${
                          item.priority === 'Critical'
                            ? 'text-red-400'
                            : item.priority === 'High'
                              ? 'text-orange-400'
                              : item.priority === 'Medium'
                                ? 'text-amber-400'
                                : 'text-slate-400'
                        }`}
                      >
                        {item.priority}
                      </span>

                      <StatusBadge status={item.status} />

                      {item.status !== 'Resolved' && (
                        <button
                          onClick={() => resolveIncident(item.id)}
                          className="text-xs text-blue-400 hover:text-blue-300"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {incidents.length === 0 && (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No incidents recorded.
                  </p>
                )}
              </div>
            </section>
          )}

          {activePage === 'Monitoring' && (
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-300">
              Device connectivity is checked using real ping requests.
              Traffic charts currently use sample data, not live bandwidth measurements.
            </div>
          )}

          {activePage === 'Incidents' && (
            <p className="text-xs text-slate-500">
              Incident records are stored by the NetGuard backend.
            </p>
          )}

        </div>
      </main>

      {/* Add device modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={addDevice}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Add Network Device
              </h3>

              <button
                type="button"
                onClick={() => setShowAdd(false)}
              >
                <X size={20} />
              </button>
            </div>

            <input
              required
              maxLength={80}
              placeholder="Device name"
              value={newDevice.name}
              onChange={event =>
                setNewDevice({
                  ...newDevice,
                  name: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm outline-none focus:border-blue-500"
            />

            <input
              required
              placeholder="IPv4 address"
              value={newDevice.ip}
              onChange={event =>
                setNewDevice({
                  ...newDevice,
                  ip: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={newDevice.type}
              onChange={event =>
                setNewDevice({
                  ...newDevice,
                  type: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm"
            >
              <option>Computer</option>
              <option>Router</option>
              <option>Switch</option>
              <option>Server</option>
              <option>Access Point</option>
            </select>

            <input
              maxLength={100}
              placeholder="Location"
              value={newDevice.location}
              onChange={event =>
                setNewDevice({
                  ...newDevice,
                  location: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm outline-none focus:border-blue-500"
            />

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold hover:bg-blue-500"
            >
              Save Device
            </button>
          </form>
        </div>
      )}

      {/* Create incident modal */}
      {showIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={addIncident}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Create Network Incident
              </h3>

              <button
                type="button"
                onClick={() => setShowIncident(false)}
              >
                <X size={20} />
              </button>
            </div>

            <input
              required
              maxLength={150}
              placeholder="Incident title"
              value={newIncident.title}
              onChange={event =>
                setNewIncident({
                  ...newIncident,
                  title: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm outline-none focus:border-blue-500"
            />

            <input
              required
              maxLength={100}
              placeholder="Affected device"
              value={newIncident.device}
              onChange={event =>
                setNewIncident({
                  ...newIncident,
                  device: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={newIncident.priority}
              onChange={event =>
                setNewIncident({
                  ...newIncident,
                  priority: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm"
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Critical</option>
            </select>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold hover:bg-blue-500"
            >
              Create Incident
            </button>
          </form>
        </div>
      )}

    </div>
  )
}
