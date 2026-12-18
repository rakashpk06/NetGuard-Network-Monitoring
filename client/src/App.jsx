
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
  FileText,
  Download,
  Printer,
  GitBranch,
  Cable,
  Terminal,
  Globe,
  Route,
  SearchCode,
  ShieldAlert,
  Shield,
  CheckCheck,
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
  { name: 'Reports', icon: FileText },
  { name: 'Topology', icon: GitBranch },
  { name: 'Diagnostics', icon: Terminal },
  { name: 'Security', icon: ShieldAlert },
  { name: 'Users', icon: ShieldCheck },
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
  const [authUser, setAuthUser] = useState(() => { try { return JSON.parse(localStorage.getItem('netguard_user') || 'null') } catch { return null } })
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ username: '', email: '', password: '' })
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking')
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const [devices, setDevices] = useState([])
  const [incidents, setIncidents] = useState([])
  const [securityAlerts, setSecurityAlerts] = useState([])
  const [securityLoading, setSecurityLoading] = useState(false)
  const [securityScanning, setSecurityScanning] = useState(false)
  const [securityError, setSecurityError] = useState('')
  const [monitoringHistory, setMonitoringHistory] = useState([])
  const [historyDeviceFilter, setHistoryDeviceFilter] = useState('All')
  const [historyStatusFilter, setHistoryStatusFilter] = useState('All')
  const [historySearch, setHistorySearch] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [reportRange, setReportRange] = useState('7d')
  const [topologySource, setTopologySource] = useState('')
  const [topologyTarget, setTopologyTarget] = useState('')
  const [topologyLinks, setTopologyLinks] = useState([])
  const [topologyLoading, setTopologyLoading] = useState(false)
  const [topologySaving, setTopologySaving] = useState(false)
  const [selectedTopologyDevice, setSelectedTopologyDevice] = useState(null)
  const [selectedDeviceDetails, setSelectedDeviceDetails] = useState(null)
  const [diagnosticTarget, setDiagnosticTarget] = useState('')
  const [diagnosticType, setDiagnosticType] = useState('ping')
  const [diagnosticResult, setDiagnosticResult] = useState(null)
  const [diagnosticLoading, setDiagnosticLoading] = useState(false)
  const [diagnosticError, setDiagnosticError] = useState('')


  const [activePage, setActivePage] = useState('Dashboard')
  const [search, setSearch] = useState('')
  const [incidentSearch, setIncidentSearch] = useState('')
  const [incidentStatusFilter, setIncidentStatusFilter] = useState('All')
  const [incidentPriorityFilter, setIncidentPriorityFilter] = useState('All')
  const [selectedIncident, setSelectedIncident] = useState(null)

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
      setLastRefreshed(new Date())
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!authUser) return
    let active = true
    const checkApiHealth = async () => {
      try {
        await api.health()
        if (active) setApiStatus('connected')
      } catch {
        if (active) setApiStatus('disconnected')
      }
    }
    checkApiHealth()
    const healthTimer = setInterval(checkApiHealth, 30000)
    return () => {
      active = false
      clearInterval(healthTimer)
    }
  }, [authUser])

  useEffect(() => { if (authUser) loadDashboard() }, [authUser])

  useEffect(() => {
    if (authUser && activePage === 'Security') loadSecurityAlerts()
  }, [activePage, authUser])

  // Load topology connections from the backend.
  useEffect(() => {
    if (!authUser) return
    let active = true

    const loadTopology = async () => {
      try {
        setTopologyLoading(true)
        const data = await api.getTopology()
        if (active) setTopologyLinks(Array.isArray(data) ? data : [])
      } catch (err) {
        if (active) setError(err.message || 'Unable to load topology connections.')
      } finally {
        if (active) setTopologyLoading(false)
      }
    }

    loadTopology()
    return () => {
      active = false
    }
  }, [authUser])

  // Keep the incident list updated while the dashboard is open.
  useEffect(() => {
    if (!authUser) return
    const refreshIncidents = async () => {
      try {
        const incidentData = await api.getIncidents()
        setIncidents(incidentData)
      } catch (err) {
        console.error('Unable to refresh incidents:', err)
      }
    }

    const intervalId = setInterval(refreshIncidents, 10000)
    return () => clearInterval(intervalId)
  }, [authUser])

  // Load monitoring history and keep it updated every 10 seconds.
  useEffect(() => {
    if (!authUser) return
    let active = true

    const refreshHistory = async (showLoader = false) => {
      try {
        if (showLoader && active) setHistoryLoading(true)
        const result = await api.getMonitoringHistory()
        const records = Array.isArray(result)
          ? result
          : Array.isArray(result?.history)
            ? result.history
            : Array.isArray(result?.data)
              ? result.data
              : []
        if (active) setMonitoringHistory(records)
      } catch (err) {
        console.error('Unable to load monitoring history:', err)
      } finally {
        if (active) setHistoryLoading(false)
      }
    }

    refreshHistory(true)
    const intervalId = setInterval(() => refreshHistory(false), 10000)
    return () => {
      active = false
      clearInterval(intervalId)
    }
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

  const filteredIncidents = useMemo(() => {
    const query = incidentSearch.trim().toLowerCase()

    return incidents.filter(incident => {
      const deviceName = incident.device || incident.deviceName || incident.ip || ''
      const searchableText = `${incident.title || ''} ${deviceName} ${incident.ip || ''} ${incident.source || ''}`.toLowerCase()
      const matchesSearch = searchableText.includes(query)
      const matchesStatus = incidentStatusFilter === 'All' || incident.status === incidentStatusFilter
      const matchesPriority = incidentPriorityFilter === 'All' || incident.priority === incidentPriorityFilter

      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [incidents, incidentSearch, incidentStatusFilter, incidentPriorityFilter])

  const totalIncidents = incidents.length
  const resolvedIncidentCount = incidents.filter(incident => incident.status === 'Resolved').length
  const openIncidentCount = totalIncidents - resolvedIncidentCount
  const highPriorityCount = incidents.filter(incident =>
    ['High', 'Critical'].includes(incident.priority) && incident.status !== 'Resolved'
  ).length

  const filteredHistory = useMemo(() => {
    const query = historySearch.trim().toLowerCase()
    return monitoringHistory.filter(record => {
      const deviceName = record.deviceName || record.device || ''
      const matchesSearch = `${deviceName} ${record.ip || ''}`.toLowerCase().includes(query)
      const matchesDevice = historyDeviceFilter === 'All' || record.deviceId === historyDeviceFilter || deviceName === historyDeviceFilter
      const matchesStatus = historyStatusFilter === 'All' || record.status === historyStatusFilter
      return matchesSearch && matchesDevice && matchesStatus
    })
  }, [monitoringHistory, historySearch, historyDeviceFilter, historyStatusFilter])

  const onlineChecks = filteredHistory.filter(record => record.status === 'Online').length
  const offlineChecks = filteredHistory.filter(record => record.status === 'Offline').length
  const latencyRecords = filteredHistory.filter(record => Number.isFinite(Number(record.latency)) && record.latency !== null)
  const averageLatency = latencyRecords.length
    ? (latencyRecords.reduce((total, record) => total + Number(record.latency), 0) / latencyRecords.length).toFixed(1)
    : '—'
  const latencyChartData = [...filteredHistory]
    .filter(record => record.latency !== null && record.latency !== undefined && Number.isFinite(Number(record.latency)))
    .slice(0, 50)
    .reverse()
    .map(record => ({
      time: record.checkedAt ? new Date(record.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
      latency: Number(record.latency),
      device: record.deviceName || record.device || record.ip || 'Device',
    }))

  // Availability is calculated from observed ping checks in the selected window.
  // It is a sample-based estimate, not a guarantee of continuous uptime.
  const [availabilityWindow, setAvailabilityWindow] = useState('24h')
  const availabilityCutoff = Date.now() - (
    availabilityWindow === '24h' ? 24 * 60 * 60 * 1000 :
    availabilityWindow === '7d' ? 7 * 24 * 60 * 60 * 1000 :
    30 * 24 * 60 * 60 * 1000
  )

  const availabilityHistory = monitoringHistory.filter(record => {
    const checkedAt = new Date(record.checkedAt).getTime()
    return Number.isFinite(checkedAt) && checkedAt >= availabilityCutoff
  })

  const deviceAvailability = devices.map(device => {
    const records = availabilityHistory.filter(record => record.deviceId === device.id)
    const online = records.filter(record => record.status === 'Online').length
    const offline = records.filter(record => record.status === 'Offline').length
    const total = online + offline
    return {
      ...device,
      checks: total,
      onlineChecks: online,
      offlineChecks: offline,
      availability: total ? (online / total) * 100 : null,
    }
  }).sort((a, b) => (b.availability ?? -1) - (a.availability ?? -1))

  const availabilityTotalChecks = availabilityHistory.filter(record =>
    record.status === 'Online' || record.status === 'Offline'
  ).length
  const availabilityOnlineChecks = availabilityHistory.filter(record => record.status === 'Online').length
  const overallAvailability = availabilityTotalChecks
    ? ((availabilityOnlineChecks / availabilityTotalChecks) * 100).toFixed(1)
    : '—'
  const devicesWithHistory = deviceAvailability.filter(device => device.checks > 0).length
  const leastAvailableDevice = [...deviceAvailability]
    .filter(device => device.availability !== null)
    .sort((a, b) => a.availability - b.availability)[0]

  const reportCutoff = reportRange === 'all' ? null : Date.now() - ({ '24h': 24, '7d': 24 * 7, '30d': 24 * 30 }[reportRange] * 60 * 60 * 1000)
  const reportHistory = monitoringHistory.filter(record => {
    if (reportCutoff === null) return true
    const timestamp = new Date(record.checkedAt).getTime()
    return Number.isFinite(timestamp) && timestamp >= reportCutoff
  })
  const reportIncidents = incidents.filter(incident => {
    if (reportCutoff === null) return true
    const timestamp = new Date(incident.createdAt).getTime()
    return Number.isFinite(timestamp) && timestamp >= reportCutoff
  })
  const reportOnlineChecks = reportHistory.filter(record => record.status === 'Online').length
  const reportOfflineChecks = reportHistory.filter(record => record.status === 'Offline').length
  const reportAvailability = reportHistory.length
    ? ((reportOnlineChecks / reportHistory.length) * 100).toFixed(1)
    : '0.0'
  const reportOpenIncidents = reportIncidents.filter(incident => incident.status !== 'Resolved').length

  function downloadCsv(filename, rows, columns) {
    if (!rows.length) {
      setError('There is no data to export for the selected period.')
      return
    }
    const escapeCsv = value => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [
      columns.map(column => escapeCsv(column.label)).join(','),
      ...rows.map(row => columns.map(column => escapeCsv(column.value(row))).join(',')),
    ].join('\r\n')
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setSuccess(`${filename} exported successfully.`)
  }

  async function runDiagnostic() {
    if (!diagnosticTarget.trim()) {
      setDiagnosticError('Enter an IP address or hostname first.')
      return
    }
    try {
      setDiagnosticLoading(true)
      setDiagnosticError('')
      setDiagnosticResult(null)
      const result = await api.runDiagnostic(diagnosticType, diagnosticTarget.trim())
      setDiagnosticResult(result)
    } catch (err) {
      setDiagnosticError(err.message || 'The diagnostic could not be completed.')
    } finally {
      setDiagnosticLoading(false)
    }
  }

  async function submitAuth(event) {
    event.preventDefault()
    try {
      setAuthBusy(true); setAuthError('')
      const result = authMode === 'register' ? await api.register(authForm) : await api.login(authForm)
      localStorage.setItem('netguard_token', result.token)
      localStorage.setItem('netguard_user', JSON.stringify(result.user))
      setAuthUser(result.user)
      setAuthForm({ username: '', email: '', password: '' })
    } catch (err) { setAuthError(err.message || 'Authentication failed.') }
    finally { setAuthBusy(false) }
  }

  function logout() {
    localStorage.removeItem('netguard_token')
    localStorage.removeItem('netguard_user')
    setAuthUser(null); setDevices([]); setIncidents([]); setMonitoringHistory([]); setSecurityAlerts([])
  }

  async function loadSecurityAlerts() {
    try {
      setSecurityLoading(true)
      setSecurityError('')
      const result = await api.getSecurityAlerts()
      setSecurityAlerts(Array.isArray(result) ? result : [])
    } catch (err) {
      setSecurityError(err.message || 'Unable to load security alerts.')
    } finally {
      setSecurityLoading(false)
    }
  }

  async function runSecurityScan() {
    try {
      setSecurityScanning(true)
      setSecurityError('')
      const result = await api.scanSecurity()
      setSecurityAlerts(Array.isArray(result.alerts) ? result.alerts : [])
    } catch (err) {
      setSecurityError(err.message || 'Security scan failed.')
    } finally {
      setSecurityScanning(false)
    }
  }

  async function acknowledgeSecurityAlert(id) {
    try {
      const updated = await api.acknowledgeSecurityAlert(id)
      setSecurityAlerts(current => current.map(alert => alert.id === id ? updated : alert))
    } catch (err) {
      setSecurityError(err.message || 'Unable to acknowledge alert.')
    }
  }

  const pageTitles = {
    Dashboard: 'Network Overview',
    Devices: 'Device Management',
    Monitoring: 'Network Monitoring',
    Incidents: 'Incident Management',
    Reports: 'Network Reports',
    Topology: 'Network Topology',
    Diagnostics: 'Network Diagnostics',
    Security: 'Security Monitoring',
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

  // Create a topology connection in the backend.
  async function addTopologyConnection() {
    if (!topologySource || !topologyTarget || topologySource === topologyTarget) return

    try {
      setError('')
      setSuccess('')
      setTopologySaving(true)

      const savedLink = await api.addTopologyConnection({
        sourceId: topologySource,
        targetId: topologyTarget,
      })

      setTopologyLinks(previous => [...previous, savedLink])
      setTopologySource('')
      setTopologyTarget('')
      setSuccess('Network connection saved to the NetGuard backend.')
    } catch (err) {
      setError(err.message || 'Unable to save topology connection.')
    } finally {
      setTopologySaving(false)
    }
  }

  // Delete a topology connection from the backend.
  async function deleteTopologyConnection(linkId) {
    try {
      setError('')
      await api.deleteTopologyConnection(linkId)
      setTopologyLinks(previous => previous.filter(link => link.id !== linkId))
      setSuccess('Topology connection deleted successfully.')
    } catch (err) {
      setError(err.message || 'Unable to delete topology connection.')
    }
  }

  if (!authUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1120] px-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="mb-7 flex items-center gap-3"><div className="rounded-xl bg-blue-600 p-3"><ShieldCheck size={26}/></div><div><h1 className="text-2xl font-bold">NetGuard</h1><p className="text-sm text-slate-400">Network Operations</p></div></div>
          <h2 className="text-xl font-semibold">{authMode === 'register' ? 'Create your account' : 'Welcome back'}</h2>
          <p className="mt-1 text-sm text-slate-400">{authMode === 'register' ? 'Register to access your network dashboard.' : 'Sign in to continue to NetGuard.'}</p>
          <form onSubmit={submitAuth} className="mt-6 space-y-4">
            {authMode === 'register' && <div><label className="mb-2 block text-sm text-slate-300">Username</label><input required minLength={3} value={authForm.username} onChange={e=>setAuthForm({...authForm,username:e.target.value})} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white" placeholder="Choose a username"/></div>}
            {authMode === 'register' && <div><label className="mb-2 block text-sm text-slate-300">Email</label><input required type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white" placeholder="you@example.com"/></div>}
            {authMode === 'login' && <div><label className="mb-2 block text-sm text-slate-300">Username or email</label><input required value={authForm.username} onChange={e=>setAuthForm({...authForm,username:e.target.value})} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white" placeholder="Username or email"/></div>}
            <div><label className="mb-2 block text-sm text-slate-300">Password</label><input required type="password" minLength={8} value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white" placeholder="At least 8 characters"/></div>
            {authError && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{authError}</p>}
            <button disabled={authBusy} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white disabled:opacity-50">{authBusy ? 'Please wait...' : authMode === 'register' ? 'Create account' : 'Sign in'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-400">{authMode === 'register' ? 'Already have an account?' : 'New to NetGuard?'} <button onClick={()=>{setAuthMode(authMode==='register'?'login':'register');setAuthError('')}} className="font-medium text-blue-400">{authMode === 'register' ? 'Sign in' : 'Create account'}</button></p>
          <p className="mt-6 text-center text-xs text-slate-500">Passwords are securely hashed by the NetGuard backend.</p>
        </div>
      </div>
    )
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
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r border-slate-800 bg-[#0f172a] transition-transform lg:translate-x-0 ${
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

          <nav aria-label="Main navigation" className="space-y-1">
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
              <p className="text-sm font-medium">{authUser?.username || 'NetGuard User'}</p>
              <p className="text-xs text-slate-500">
                {authUser?.role || 'User'}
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
            <div
              role="status"
              aria-live="polite"
              title={lastRefreshed ? `Last dashboard refresh: ${lastRefreshed.toLocaleTimeString()}` : 'Backend connection status'}
              className={`hidden items-center gap-2 rounded-full border px-3 py-2 text-xs sm:flex ${
                apiStatus === 'connected'
                  ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                  : apiStatus === 'disconnected'
                    ? 'border-red-500/20 bg-red-500/10 text-red-400'
                    : 'border-amber-500/20 bg-amber-500/10 text-amber-400'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${
                apiStatus === 'connected' ? 'bg-emerald-400' : apiStatus === 'disconnected' ? 'bg-red-400' : 'animate-pulse bg-amber-400'
              }`} />
              {apiStatus === 'connected' ? 'API connected' : apiStatus === 'disconnected' ? 'API disconnected' : 'Checking API'}
            </div>

            <button
              onClick={loadDashboard}
              title={lastRefreshed ? `Refresh dashboard (last: ${lastRefreshed.toLocaleTimeString()})` : "Refresh dashboard"}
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

            <button
              onClick={logout}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              title="Sign out of NetGuard"
            >
              Sign out
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold">
              {authUser?.username?.charAt(0)?.toUpperCase() || 'U'}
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
                              <button
                                onClick={() => setSelectedDeviceDetails(device)}
                                className="text-left font-medium text-slate-100 hover:text-blue-400"
                              >
                                {device.name}
                              </button>
                              <p className="mt-1 text-xs text-slate-500">
                                {device.location}
                              </p>
                              <button
                                onClick={() => setSelectedDeviceDetails(device)}
                                className="mt-1 text-xs text-blue-400 hover:text-blue-300"
                              >
                                View details
                              </button>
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
          {activePage === 'Dashboard' && (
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
                {incidents.slice(0, 5).map(item => (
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
                          {item.device || item.deviceName || item.ip || 'Unspecified device'} · {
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
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-semibold">Monitoring History</h3>
                  <p className="mt-1 text-sm text-slate-400">Historical device connectivity checks collected by the NetGuard backend.</p>
                </div>
                <button
                  onClick={async () => {
                    try {
                      setHistoryLoading(true)
                      const result = await api.getMonitoringHistory()
                      const records = Array.isArray(result) ? result : Array.isArray(result?.history) ? result.history : Array.isArray(result?.data) ? result.data : []
                      setMonitoringHistory(records)
                    } catch (err) {
                      setError(err.message || 'Unable to refresh monitoring history.')
                    } finally {
                      setHistoryLoading(false)
                    }
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm hover:border-blue-500 hover:text-blue-400"
                >
                  <RefreshCw size={16} className={historyLoading ? 'animate-spin' : ''} />
                  {historyLoading ? 'Refreshing...' : 'Refresh History'}
                </button>
              </div>

              {/* Device uptime and availability report */}
              <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">Device Uptime & Availability</h3>
                    <p className="mt-1 text-xs text-slate-500">Availability calculated from recorded ping checks in the selected period.</p>
                  </div>
                  <select
                    value={availabilityWindow}
                    onChange={event => setAvailabilityWindow(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="24h">Last 24 hours</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard title="Observed Availability" value={overallAvailability === '—' ? '—' : `${overallAvailability}%`} detail={`${availabilityTotalChecks} recorded checks`} icon={Activity} color="bg-emerald-500/10 text-emerald-400" />
                  <StatCard title="Devices Reporting" value={`${devicesWithHistory}/${devices.length}`} detail="Devices with ping history" icon={Monitor} color="bg-blue-500/10 text-blue-400" />
                  <StatCard title="Successful Checks" value={availabilityOnlineChecks} detail="Online ping responses" icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400" />
                  <StatCard title="Lowest Availability" value={leastAvailableDevice ? `${leastAvailableDevice.availability.toFixed(1)}%` : '—'} detail={leastAvailableDevice ? leastAvailableDevice.name : 'No recorded checks'} icon={AlertTriangle} color="bg-red-500/10 text-red-400" />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Device</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3">Online Checks</th>
                        <th className="px-4 py-3">Offline Checks</th>
                        <th className="px-4 py-3">Total Checks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {deviceAvailability.map(device => (
                        <tr key={device.id} className="hover:bg-slate-800/40">
                          <td className="px-4 py-4">
                            <p className="font-medium">{device.name}</p>
                            <p className="mt-1 font-mono text-xs text-slate-500">{device.ip}</p>
                          </td>
                          <td className="px-4 py-4">
                            {device.availability === null ? (
                              <span className="text-slate-500">No data</span>
                            ) : (
                              <div className="min-w-36">
                                <div className="mb-1 flex justify-between text-xs">
                                  <span className={device.availability >= 99 ? 'text-emerald-400' : device.availability >= 90 ? 'text-amber-400' : 'text-red-400'}>{device.availability.toFixed(1)}%</span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                                  <div className={`h-full rounded-full ${device.availability >= 99 ? 'bg-emerald-500' : device.availability >= 90 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${device.availability}%` }} />
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-emerald-400">{device.onlineChecks}</td>
                          <td className="px-4 py-4 text-red-400">{device.offlineChecks}</td>
                          <td className="px-4 py-4 text-slate-300">{device.checks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {devices.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Add devices to start tracking availability.</p>}
                </div>
                <p className="text-xs text-slate-500">Note: This is observed availability based on stored ping samples, not exact continuous uptime or measured downtime duration. Missing checks are not counted as online or offline.</p>
              </section>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Recorded Checks" value={filteredHistory.length} detail="Stored ping results" icon={Activity} color="bg-blue-500/10 text-blue-400" />
                <StatCard title="Online Checks" value={onlineChecks} detail="Successful responses" icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400" />
                <StatCard title="Offline Checks" value={offlineChecks} detail="No ping response" icon={AlertTriangle} color="bg-red-500/10 text-red-400" />
                <StatCard title="Average Latency" value={averageLatency === '—' ? '—' : `${averageLatency} ms`} detail="Among successful numeric readings" icon={Clock3} color="bg-violet-500/10 text-violet-400" />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="mb-5">
                  <h3 className="font-semibold">Ping Latency Trend</h3>
                  <p className="mt-1 text-xs text-slate-500">Recorded response time in milliseconds · not bandwidth</p>
                </div>
                {latencyChartData.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={latencyChartData}>
                        <defs>
                          <linearGradient id="latencyFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="time" stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} />
                        <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={11} unit=" ms" />
                        <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }} />
                        <Area type="monotone" dataKey="latency" name="Latency" stroke="#38bdf8" fill="url(#latencyFill)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="py-12 text-center text-sm text-slate-500">No latency measurements available yet. Run a device ping to start collecting history.</p>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                <div className="border-b border-slate-800 p-5">
                  <h3 className="font-semibold">Ping History Records</h3>
                  <p className="mt-1 text-xs text-slate-500">Most recent checks are shown first.</p>
                </div>
                <div className="grid gap-3 border-b border-slate-800 p-5 md:grid-cols-3">
                  <div className="relative">
                    <Search size={17} className="absolute left-3 top-3 text-slate-500" />
                    <input value={historySearch} onChange={event => setHistorySearch(event.target.value)} placeholder="Search device or IP..." className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500" />
                  </div>
                  <select value={historyDeviceFilter} onChange={event => setHistoryDeviceFilter(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500">
                    <option value="All">All devices</option>
                    {devices.map(device => <option key={device.id} value={device.id}>{device.name}</option>)}
                  </select>
                  <select value={historyStatusFilter} onChange={event => setHistoryStatusFilter(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500">
                    <option value="All">All statuses</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr><th className="px-5 py-4">Device</th><th className="px-5 py-4">IP Address</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Latency</th><th className="px-5 py-4">Checked At</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredHistory.slice(0, 100).map((record, index) => (
                        <tr key={record.id || `${record.deviceId || record.ip}-${record.checkedAt || index}`} className="hover:bg-slate-800/40">
                          <td className="px-5 py-4 font-medium">{record.deviceName || record.device || 'Unknown device'}</td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-400">{record.ip || '—'}</td>
                          <td className="px-5 py-4"><StatusBadge status={record.status || 'Unknown'} /></td>
                          <td className="px-5 py-4 text-slate-400">{record.latency == null ? '—' : `${record.latency} ms`}</td>
                          <td className="px-5 py-4 text-xs text-slate-500">{record.checkedAt ? new Date(record.checkedAt).toLocaleString() : 'Date unavailable'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredHistory.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No monitoring history matches these filters yet.</p>}
                </div>
                <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">Showing {Math.min(filteredHistory.length, 100)} of {filteredHistory.length} records · Refreshes automatically every 10 seconds</div>
              </div>

              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-blue-300">Monitoring history stores ping status and response time. It does not measure live network bandwidth. A device that blocks ICMP ping may appear offline even when other services are reachable.</div>
            </section>
          )}

          {activePage === 'Topology' && (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-semibold">Network Topology</h3>
                  <p className="mt-1 text-sm text-slate-400">Create a visual record of how your registered devices are connected.</p>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-300">
                  <GitBranch size={16} /> Manually configured topology
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Registered Nodes" value={devices.length} detail="Devices in NetGuard" icon={Network} color="bg-blue-500/10 text-blue-400" />
                <StatCard title="Online Nodes" value={onlineCount} detail="Currently responding to ping" icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400" />
                <StatCard title="Offline Nodes" value={offlineCount} detail="Not responding to ping" icon={AlertTriangle} color="bg-red-500/10 text-red-400" />
                <StatCard title="Configured Links" value={topologyLinks.length} detail="Connections added manually" icon={Cable} color="bg-violet-500/10 text-violet-400" />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">Interactive Network Map</h3>
                    <p className="mt-1 text-xs text-slate-500">Select a device to view its current details. Lines represent manually configured links.</p>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1.5 text-emerald-400"><span className="h-2 w-2 rounded-full bg-emerald-400" />Online</span>
                    <span className="flex items-center gap-1.5 text-red-400"><span className="h-2 w-2 rounded-full bg-red-400" />Offline</span>
                    <span className="flex items-center gap-1.5 text-slate-400"><span className="h-2 w-2 rounded-full bg-slate-500" />Unknown</span>
                  </div>
                </div>
                {devices.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">Add devices to display the network map.</div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#07101f]">
                    <svg viewBox={`0 0 ${Math.max(900, Math.ceil(devices.length / 2) * 300)} 360`} role="img" aria-label="Interactive network topology diagram" className="h-[360px] min-w-[900px] w-full">
                      <defs>
                        <pattern id="topologyGrid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#1e293b" strokeWidth="0.7" /></pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#topologyGrid)" />
                      {topologyLinks.map(link => {
                        const sourceIndex = devices.findIndex(device => String(device.id) === link.sourceId)
                        const targetIndex = devices.findIndex(device => String(device.id) === link.targetId)
                        if (sourceIndex < 0 || targetIndex < 0) return null
                        const point = index => ({ x: 150 + (index % 3) * 300, y: 105 + Math.floor(index / 3) * 150 })
                        const a = point(sourceIndex)
                        const b = point(targetIndex)
                        const bothOnline = devices[sourceIndex].status === 'Online' && devices[targetIndex].status === 'Online'
                        return <g key={link.id}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={bothOnline ? '#10b981' : '#64748b'} strokeWidth="3" strokeDasharray={bothOnline ? '0' : '7 6'} /><circle cx={(a.x + b.x) / 2} cy={(a.y + b.y) / 2} r="5" fill={bothOnline ? '#10b981' : '#64748b'} /></g>
                      })}
                      {devices.map((device, index) => {
                        const x = 150 + (index % 3) * 300
                        const y = 105 + Math.floor(index / 3) * 150
                        const isOnline = device.status === 'Online'
                        const isSelected = String(selectedTopologyDevice) === String(device.id)
                        return (
                          <g key={device.id} onClick={() => setSelectedTopologyDevice(device.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setSelectedTopologyDevice(device.id) }} role="button" tabIndex="0" aria-label={`Select ${device.name}`} className="cursor-pointer">
                            <rect x={x - 112} y={y - 42} width="224" height="84" rx="12" fill={isSelected ? '#172554' : '#0f172a'} stroke={isSelected ? '#60a5fa' : isOnline ? '#059669' : '#475569'} strokeWidth={isSelected ? '3' : '1.5'} />
                            <circle cx={x - 82} cy={y - 8} r="15" fill={isOnline ? '#064e3b' : '#334155'} />
                            <circle cx={x - 82} cy={y - 8} r="6" fill={isOnline ? '#34d399' : '#94a3b8'} />
                            <text x={x - 57} y={y - 9} fill="#f8fafc" fontSize="13" fontWeight="600">{device.name.length > 19 ? `${device.name.slice(0, 18)}…` : device.name}</text>
                            <text x={x - 57} y={y + 13} fill="#94a3b8" fontSize="11">{device.ip}</text>
                            <text x={x - 82} y={y + 29} fill={isOnline ? '#34d399' : '#f87171'} fontSize="9" textAnchor="middle">{device.status || 'Unknown'}</text>
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                )}
                {selectedTopologyDevice && devices.some(device => String(device.id) === String(selectedTopologyDevice)) && (() => {
                  const device = devices.find(item => String(item.id) === String(selectedTopologyDevice))
                  const links = topologyLinks.filter(link => link.sourceId === String(device.id) || link.targetId === String(device.id))
                  return <div className="mt-3 flex flex-col justify-between gap-2 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-slate-100">{device.name}</p><p className="mt-1 text-xs text-slate-400">{device.type} · {device.ip} · {links.length} configured links</p></div><div className="flex items-center gap-3"><StatusBadge status={device.status || 'Unknown'} /><button onClick={() => setSelectedTopologyDevice(null)} className="text-xs text-slate-400 hover:text-white">Close</button></div></div>
                })()}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold">Topology Workspace</h3>
                    <p className="mt-1 text-xs text-slate-500">Registered devices are shown below. Add links to document your actual network connections.</p>
                  </div>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">{devices.length} nodes</span>
                </div>

                {devices.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-700 p-10 text-center">
                    <Network className="mx-auto mb-3 text-slate-500" size={32} />
                    <p className="text-sm text-slate-300">No network devices registered.</p>
                    <p className="mt-1 text-xs text-slate-500">Add devices from the Devices page to populate this workspace.</p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {devices.map(device => {
                      const Icon = device.type === 'Router' ? Router : device.type === 'Switch' ? Network : device.type === 'Server' ? Server : device.type === 'Access Point' ? Wifi : Monitor
                      const relatedLinks = topologyLinks.filter(link => link.sourceId === String(device.id) || link.targetId === String(device.id)).length
                      return (
                        <div key={device.id} className="relative rounded-xl border border-slate-700 bg-slate-950/70 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400"><Icon size={22} /></div>
                              <div>
                                <p className="text-sm font-semibold text-slate-100">{device.name}</p>
                                <p className="mt-1 font-mono text-xs text-slate-500">{device.ip}</p>
                              </div>
                            </div>
                            <StatusBadge status={device.status || 'Unknown'} />
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                            <span className="text-slate-500">{device.type} {device.location ? `· ${device.location}` : ''}</span>
                            <span className="text-blue-400">{relatedLinks} {relatedLinks === 1 ? 'link' : 'links'}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <div className="mb-4">
                    <h3 className="font-semibold">Add Network Connection</h3>
                    <p className="mt-1 text-xs text-slate-500">Select two devices to record a connection between them.</p>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-400">Source device</label>
                      <select value={topologySource} onChange={event => setTopologySource(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm" disabled={devices.length < 2}>
                        <option value="">Select source device</option>
                        {devices.map(device => <option key={device.id} value={String(device.id)}>{device.name} ({device.ip})</option>)}
                      </select>
                    </div>
                    <div className="flex justify-center text-slate-500"><Cable size={20} /></div>
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-400">Destination device</label>
                      <select value={topologyTarget} onChange={event => setTopologyTarget(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm" disabled={devices.length < 2}>
                        <option value="">Select destination device</option>
                        {devices.filter(device => String(device.id) !== topologySource).map(device => <option key={device.id} value={String(device.id)}>{device.name} ({device.ip})</option>)}
                      </select>
                    </div>
                    <button
                      disabled={topologySaving || !topologySource || !topologyTarget || topologySource === topologyTarget || topologyLinks.some(link => (String(link.sourceId) === topologySource && String(link.targetId) === topologyTarget) || (String(link.sourceId) === topologyTarget && String(link.targetId) === topologySource))}
                      onClick={addTopologyConnection}
                      className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >{topologySaving ? 'Saving...' : 'Add Connection'}</button>
                    {devices.length < 2 && <p className="text-xs text-amber-400">Register at least two devices to create a connection.</p>}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Configured Connections</h3>
                      <p className="mt-1 text-xs text-slate-500">Manually documented device links.</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">{topologyLinks.length}</span>
                  </div>
                  {topologyLinks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-700 p-8 text-center">
                      <Cable className="mx-auto mb-3 text-slate-500" size={28} />
                      <p className="text-sm text-slate-300">No connections configured yet.</p>
                      <p className="mt-1 text-xs text-slate-500">Use the form to add the connections that match your network.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {topologyLinks.map(link => (
                        <div key={link.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3">
                          <div className="flex min-w-0 items-center gap-2 text-sm">
                            <span className="truncate font-medium">{link.sourceName}</span>
                            <Cable size={16} className="shrink-0 text-blue-400" />
                            <span className="truncate font-medium">{link.targetName}</span>
                          </div>
                          <button onClick={() => deleteTopologyConnection(link.id)} className="shrink-0 rounded-md p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400" title="Remove connection" aria-label={`Remove connection ${link.sourceName} to ${link.targetName}`}><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-blue-200">
                {topologyLoading
                  ? 'Loading saved topology connections from the backend...'
                  : 'Topology connections are manually configured and stored by the NetGuard backend. They remain available after refreshing the page or opening NetGuard in another browser. Physical network discovery is not currently enabled.'}
              </div>
            </section>
          )}

          {activePage === 'Diagnostics' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-white">Network Diagnostics</h2>
                <p className="mt-1 text-sm text-slate-400">Run basic connectivity, route and DNS checks from the NetGuard server.</p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px_auto] lg:items-end">
                  <div>
                    <label className="mb-2 block text-sm text-slate-400">Target IP address or hostname</label>
                    <input value={diagnosticTarget} onChange={event => setDiagnosticTarget(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !diagnosticLoading) runDiagnostic() }} placeholder="e.g. 8.8.8.8 or google.com" className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-400">Diagnostic tool</label>
                    <select value={diagnosticType} onChange={event => { setDiagnosticType(event.target.value); setDiagnosticResult(null); setDiagnosticError('') }} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white">
                      <option value="ping">Ping</option>
                      <option value="traceroute">Traceroute</option>
                      <option value="dns">DNS Lookup</option>
                    </select>
                  </div>
                  <button onClick={runDiagnostic} disabled={diagnosticLoading || !diagnosticTarget.trim()} className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
                    {diagnosticLoading ? <RefreshCw size={16} className="animate-spin" /> : <Terminal size={16} />}
                    {diagnosticLoading ? 'Running...' : 'Run diagnostic'}
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {devices.slice(0, 6).map(device => (
                    <button key={device.id} onClick={() => setDiagnosticTarget(device.ip)} className="rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-blue-500 hover:text-white">{device.name} · {device.ip}</button>
                  ))}
                </div>
              </div>

              {diagnosticError && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{diagnosticError}</div>}

              {diagnosticLoading && (
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
                  <RefreshCw className="mx-auto animate-spin text-blue-400" size={26} />
                  <p className="mt-3 text-sm text-slate-300">Running {diagnosticType} against {diagnosticTarget}...</p>
                  {diagnosticType === 'traceroute' && <p className="mt-1 text-xs text-slate-500">Traceroute can take up to 15 seconds.</p>}
                </div>
              )}

              {diagnosticResult && !diagnosticLoading && (
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
                    <div>
                      <h3 className="font-semibold text-white">{diagnosticResult.title || 'Diagnostic result'}</h3>
                      <p className="mt-1 text-xs text-slate-400">Target: {diagnosticResult.target} · Completed: {new Date(diagnosticResult.completedAt).toLocaleString()}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${diagnosticResult.success ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>{diagnosticResult.success ? 'Completed' : 'No response / partial result'}</span>
                  </div>
                  {diagnosticResult.summary && <p className="px-5 pt-4 text-sm text-slate-300">{diagnosticResult.summary}</p>}
                  {diagnosticType === 'dns' && (
                    <div className="p-5">
                      <p className="mb-3 text-sm text-slate-400">Resolved addresses</p>
                      <div className="space-y-2">
                        {(diagnosticResult.addresses || []).map((item, index) => <div key={`${item.address}-${index}`} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-4 py-3 text-sm"><span className="font-mono text-white">{item.address}</span><span className="text-xs text-slate-500">{item.family === 6 ? 'IPv6' : 'IPv4'}</span></div>)}
                      </div>
                    </div>
                  )}
                  {diagnosticType === 'ping' && (
                    <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                      <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Status</p><p className="mt-2 text-lg font-semibold text-white">{diagnosticResult.status || 'Unknown'}</p></div>
                      <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Response time</p><p className="mt-2 text-lg font-semibold text-white">{diagnosticResult.latency == null ? '—' : `${diagnosticResult.latency} ms`}</p></div>
                      <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Packets</p><p className="mt-2 text-lg font-semibold text-white">{diagnosticResult.received ?? 0} / {diagnosticResult.sent ?? 1} received</p></div>
                    </div>
                  )}
                  {diagnosticType === 'traceroute' && (
                    <div className="p-5">
                      <p className="mb-3 text-sm text-slate-400">Route hops</p>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-sm">
                          <thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Hop</th><th className="pb-3">Route output</th></tr></thead>
                          <tbody>{(diagnosticResult.hops || []).map((hop, index) => <tr key={index} className="border-t border-slate-800"><td className="py-3 font-mono text-blue-300">{index + 1}</td><td className="py-3 font-mono text-slate-300">{hop}</td></tr>)}</tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  {diagnosticResult.rawOutput && <details className="border-t border-slate-800 p-5"><summary className="cursor-pointer text-sm text-slate-400">View raw command output</summary><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-4 text-xs text-slate-300">{diagnosticResult.rawOutput}</pre></details>}
                  <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">Diagnostics run on the computer hosting the NetGuard backend, not directly in your browser.</div>
                </div>
              )}

              {!diagnosticResult && !diagnosticLoading && !diagnosticError && (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
                  <SearchCode size={30} className="mx-auto text-slate-500" />
                  <h3 className="mt-3 font-medium text-slate-200">Ready to diagnose</h3>
                  <p className="mt-1 text-sm text-slate-500">Choose a target and a diagnostic tool to view the results here.</p>
                </div>
              )}
              <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-blue-300">Note: firewalls may block ICMP or traceroute traffic. A timeout does not always mean the destination device is offline. DNS results depend on the DNS resolver configured on the backend computer.</div>
            </section>
          )}

          {activePage === 'Security' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-white">Security Monitoring</h2>
                  <p className="mt-1 text-sm text-slate-400">Review rule-based availability anomalies detected from NetGuard monitoring history.</p>
                </div>
                <button onClick={runSecurityScan} disabled={securityScanning} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">
                  <RefreshCw size={16} className={securityScanning ? 'animate-spin' : ''}/>
                  {securityScanning ? 'Scanning...' : 'Run security scan'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard title="Total alerts" value={securityAlerts.length} detail="Recorded security events" icon={ShieldAlert} color="bg-blue-500/10 text-blue-400"/>
                <StatCard title="Open alerts" value={securityAlerts.filter(item => item.status === 'Open').length} detail="Require review" icon={AlertTriangle} color="bg-amber-500/10 text-amber-400"/>
                <StatCard title="Acknowledged" value={securityAlerts.filter(item => item.status === 'Acknowledged').length} detail="Reviewed alerts" icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400"/>
              </div>

              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="flex items-start gap-3">
                  <Shield size={20} className="mt-0.5 text-blue-400"/>
                  <div>
                    <p className="text-sm font-semibold text-blue-200">Detection rule: repeated connectivity failures</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">NetGuard flags a device after at least three consecutive failed monitoring checks. This is an availability anomaly, not proof of an attack. This phase does not inspect packets or detect malware/intrusions.</p>
                  </div>
                </div>
              </div>

              {securityError && <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{securityError}</div>}

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-800 p-5">
                  <div>
                    <h3 className="font-semibold text-white">Security alerts</h3>
                    <p className="mt-1 text-xs text-slate-500">Generated from stored monitoring records</p>
                  </div>
                  <button onClick={loadSecurityAlerts} disabled={securityLoading} className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"><RefreshCw size={16} className={securityLoading ? 'animate-spin' : ''}/></button>
                </div>
                {securityLoading ? (
                  <div className="p-10 text-center text-sm text-slate-400">Loading security alerts...</div>
                ) : securityAlerts.length === 0 ? (
                  <div className="p-10 text-center">
                    <ShieldCheck size={32} className="mx-auto text-emerald-400"/>
                    <p className="mt-3 font-medium text-slate-200">No security alerts recorded</p>
                    <p className="mt-1 text-sm text-slate-500">Run a security scan to analyse recent monitoring history.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {securityAlerts.map(alert => (
                      <div key={alert.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400"><ShieldAlert size={19}/></div>
                          <div>
                            <p className="font-medium text-white">{alert.title}</p>
                            <p className="mt-1 text-sm text-slate-400">{alert.description}</p>
                            <p className="mt-2 text-xs text-slate-500">{alert.deviceName} · {alert.ip} · {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : 'Date unavailable'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:justify-end">
                          <span className={`rounded-full px-2.5 py-1 text-xs ${alert.status === 'Open' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{alert.status}</span>
                          {alert.status === 'Open' && <button onClick={() => acknowledgeSecurityAlert(alert.id)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">Acknowledge</button>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {activePage === 'Reports' && (
            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-semibold">Network Reports</h3>
                  <p className="mt-1 text-sm text-slate-400">Review and export monitoring and incident data collected by NetGuard.</p>
                </div>
                <select value={reportRange} onChange={event => setReportRange(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm outline-none focus:border-blue-500">
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="all">All available records</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Monitoring Checks" value={reportHistory.length} detail="Checks in selected period" icon={Activity} color="bg-blue-500/10 text-blue-400" />
                <StatCard title="Observed Availability" value={`${reportAvailability}%`} detail={`${reportOnlineChecks} successful checks`} icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400" />
                <StatCard title="Failed Checks" value={reportOfflineChecks} detail="No ping response" icon={AlertTriangle} color="bg-red-500/10 text-red-400" />
                <StatCard title="Open Incidents" value={reportOpenIncidents} detail={`${reportIncidents.length} incidents reported`} icon={Clock3} color="bg-amber-500/10 text-amber-400" />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400"><Activity size={22} /></div>
                    <div><h3 className="font-semibold">Monitoring History Export</h3><p className="mt-1 text-xs text-slate-500">Export recorded device checks for the selected period.</p></div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button onClick={() => downloadCsv('netguard-monitoring-history.csv', reportHistory, [
                      { label: 'Device', value: row => row.deviceName || row.device || '' },
                      { label: 'IP Address', value: row => row.ip || '' },
                      { label: 'Status', value: row => row.status || '' },
                      { label: 'Latency (ms)', value: row => row.latency ?? '' },
                      { label: 'Checked At', value: row => row.checkedAt || '' },
                    ])} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"><Download size={16} /> Export Monitoring CSV</button>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{reportHistory.length} monitoring records available for export.</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-amber-500/10 p-3 text-amber-400"><AlertTriangle size={22} /></div>
                    <div><h3 className="font-semibold">Incident Report Export</h3><p className="mt-1 text-xs text-slate-500">Export incident records, priorities and resolution status.</p></div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button onClick={() => downloadCsv('netguard-incident-report.csv', reportIncidents, [
                      { label: 'Incident', value: row => row.title || '' },
                      { label: 'Affected Device', value: row => row.device || row.deviceName || '' },
                      { label: 'Priority', value: row => row.priority || '' },
                      { label: 'Status', value: row => row.status || '' },
                      { label: 'Source', value: row => row.source || 'manual' },
                      { label: 'Reported At', value: row => row.createdAt || '' },
                    ])} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"><Download size={16} /> Export Incidents CSV</button>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{reportIncidents.length} incident records available for export.</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div><h3 className="font-semibold">Printable Network Summary</h3><p className="mt-1 text-xs text-slate-500">Open the browser print dialog and choose “Save as PDF” to create a PDF report.</p></div>
                  <button onClick={() => window.print()} className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm hover:border-blue-500 hover:text-blue-400"><Printer size={16} /> Print / Save as PDF</button>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Reporting period</p><p className="mt-1 font-medium">{reportRange === '24h' ? 'Last 24 hours' : reportRange === '7d' ? 'Last 7 days' : reportRange === '30d' ? 'Last 30 days' : 'All available records'}</p></div>
                  <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Generated</p><p className="mt-1 font-medium">{new Date().toLocaleString()}</p></div>
                  <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Devices registered</p><p className="mt-1 font-medium">{devices.length}</p></div>
                  <div className="rounded-lg bg-slate-950 p-4"><p className="text-xs text-slate-500">Incidents in period</p><p className="mt-1 font-medium">{reportIncidents.length}</p></div>
                </div>
                <p className="mt-4 text-xs text-slate-500">Availability is calculated from recorded ping samples, not continuous uptime. Traffic charts are illustrative sample data and are not included as measured bandwidth.</p>
              </div>
            </section>
          )}

          {activePage === 'Incidents' && (
            <section className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Total Incidents" value={totalIncidents} detail="All recorded incidents" icon={AlertTriangle} color="bg-blue-500/10 text-blue-400" />
                <StatCard title="Open Incidents" value={openIncidentCount} detail="Awaiting resolution" icon={Clock3} color="bg-amber-500/10 text-amber-400" />
                <StatCard title="Resolved" value={resolvedIncidentCount} detail="Successfully closed" icon={CheckCircle2} color="bg-emerald-500/10 text-emerald-400" />
                <StatCard title="High Priority" value={highPriorityCount} detail="Open high or critical issues" icon={AlertTriangle} color="bg-red-500/10 text-red-400" />
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center">
                  <div>
                    <h3 className="font-semibold">Incident Register</h3>
                    <p className="mt-1 text-xs text-slate-500">Search, review and manage network incidents.</p>
                  </div>
                  <button
                    onClick={() => setShowIncident(true)}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"
                  >
                    <Plus size={17} /> Create Incident
                  </button>
                </div>

                <div className="grid gap-3 border-b border-slate-800 p-5 md:grid-cols-3">
                  <div className="relative md:col-span-1">
                    <Search size={17} className="absolute left-3 top-3 text-slate-500" />
                    <input
                      value={incidentSearch}
                      onChange={event => setIncidentSearch(event.target.value)}
                      placeholder="Search incidents or devices..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <select
                    value={incidentStatusFilter}
                    onChange={event => setIncidentStatusFilter(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="All">All statuses</option>
                    <option value="Open">Open</option>
                    <option value="Investigating">Investigating</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  <select
                    value={incidentPriorityFilter}
                    onChange={event => setIncidentPriorityFilter(event.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="All">All priorities</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-950/60 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-4">Incident</th>
                        <th className="px-5 py-4">Affected device</th>
                        <th className="px-5 py-4">Priority</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Reported</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredIncidents.map(item => (
                        <tr key={item.id} className="hover:bg-slate-800/40">
                          <td className="px-5 py-4">
                            <p className="font-medium text-slate-200">{item.title || 'Network incident'}</p>
                            <p className="mt-1 text-xs text-slate-500">{item.source === 'monitoring' ? 'Automatic monitoring' : 'Manually reported'}</p>
                          </td>
                          <td className="px-5 py-4 text-slate-400">{item.device || item.deviceName || item.ip || 'Unspecified device'}</td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-semibold ${item.priority === 'Critical' ? 'text-red-400' : item.priority === 'High' ? 'text-orange-400' : item.priority === 'Medium' ? 'text-amber-400' : 'text-slate-400'}`}>
                              {item.priority || 'Unassigned'}
                            </span>
                          </td>
                          <td className="px-5 py-4"><StatusBadge status={item.status || 'Open'} /></td>
                          <td className="px-5 py-4 text-xs text-slate-500">{item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Date unavailable'}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <button onClick={() => setSelectedIncident(item)} className="text-xs text-blue-400 hover:text-blue-300">Details</button>
                              {item.status !== 'Resolved' && (
                                <button onClick={() => resolveIncident(item.id)} className="text-xs text-emerald-400 hover:text-emerald-300">Resolve</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredIncidents.length === 0 && (
                    <div className="p-10 text-center">
                      <AlertTriangle className="mx-auto mb-3 text-slate-600" size={28} />
                      <p className="text-sm text-slate-400">No incidents match your filters.</p>
                      <button
                        onClick={() => { setIncidentSearch(''); setIncidentStatusFilter('All'); setIncidentPriorityFilter('All') }}
                        className="mt-3 text-xs text-blue-400 hover:text-blue-300"
                      >Clear filters</button>
                    </div>
                  )}
                </div>
                <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
                  Showing {filteredIncidents.length} of {totalIncidents} incidents · Automatically refreshed every 10 seconds
                </div>
              </div>
            </section>
          )}

        </div>
      </main>

      {/* Device details modal */}
      {selectedDeviceDetails && (() => {
        const device = devices.find(item => String(item.id) === String(selectedDeviceDetails.id)) || selectedDeviceDetails
        const deviceHistory = monitoringHistory
          .filter(item => String(item.deviceId) === String(device.id))
          .sort((a, b) => new Date(b.checkedAt || b.timestamp || 0) - new Date(a.checkedAt || a.timestamp || 0))
          .slice(0, 12)
        const deviceIncidents = incidents.filter(item =>
          (item.deviceId && String(item.deviceId) === String(device.id)) ||
          item.device === device.name ||
          item.deviceName === device.name ||
          item.ip === device.ip
        )
        const deviceLinks = topologyLinks.filter(link =>
          String(link.sourceId) === String(device.id) ||
          String(link.targetId) === String(device.id)
        )

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-500/10 p-3 text-blue-400">
                    <DeviceIcon type={device.type} />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold">{device.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">Device information and monitoring history</p>
                  </div>
                </div>
                <button onClick={() => setSelectedDeviceDetails(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800" aria-label="Close device details">
                  <X size={20} />
                </button>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">IP address</p>
                  <p className="mt-2 font-mono text-sm">{device.ip}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Device type</p>
                  <p className="mt-2 text-sm">{device.type}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="mt-2 text-sm">{device.location || 'Not specified'}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Current status</p>
                  <div className="mt-2"><StatusBadge status={device.status || 'Unknown'} /></div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Latest latency</p>
                  <p className="mt-2 text-sm">{device.latency == null ? '—' : `${device.latency} ms`}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Last checked</p>
                  <p className="mt-2 text-sm">{device.lastChecked ? new Date(device.lastChecked).toLocaleString() : 'Not available'}</p>
                </div>
              </div>

              <div className="mt-6 grid gap-5 lg:grid-cols-2">
                <section className="rounded-lg border border-slate-800 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-semibold">Recent ping history</h4>
                    <span className="text-xs text-slate-500">{deviceHistory.length} records</span>
                  </div>
                  {deviceHistory.length ? (
                    <div className="space-y-2">
                      {deviceHistory.map(record => (
                        <div key={record.id} className="flex items-center justify-between gap-3 border-b border-slate-800 py-2 text-xs">
                          <span className="text-slate-400">{record.checkedAt || record.timestamp ? new Date(record.checkedAt || record.timestamp).toLocaleString() : 'Date unavailable'}</span>
                          <span className={record.status === 'Online' ? 'text-emerald-400' : 'text-red-400'}>{record.status}</span>
                          <span className="text-slate-300">{record.latency == null ? '—' : `${record.latency} ms`}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No monitoring history available for this device.</p>
                  )}
                </section>

                <section className="rounded-lg border border-slate-800 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-semibold">Related incidents</h4>
                    <span className="text-xs text-slate-500">{deviceIncidents.length} records</span>
                  </div>
                  {deviceIncidents.length ? (
                    <div className="space-y-3">
                      {deviceIncidents.slice(0, 8).map(item => (
                        <div key={item.id} className="border-b border-slate-800 pb-3">
                          <p className="text-sm">{item.title}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-xs text-amber-400">{item.priority || 'Unspecified'}</span>
                            <StatusBadge status={item.status || 'Open'} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No related incidents found.</p>
                  )}
                </section>
              </div>

              <section className="mt-5 rounded-lg border border-slate-800 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="font-semibold">Topology connections</h4>
                  <span className="text-xs text-slate-500">{deviceLinks.length} links</span>
                </div>
                {deviceLinks.length ? (
                  <div className="flex flex-wrap gap-2">
                    {deviceLinks.map(link => (
                      <span key={link.id} className="rounded-full bg-slate-800 px-3 py-2 text-xs text-slate-300">
                        {String(link.sourceId) === String(device.id) ? link.targetName : link.sourceName}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No topology connections configured.</p>
                )}
              </section>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={() => { setSelectedDeviceDetails(null); setActivePage('Monitoring') }}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Open Monitoring
                </button>
                <button
                  onClick={() => checkDevice(device.id)}
                  disabled={checkingDevice === device.id || checking}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
                >
                  {checkingDevice === device.id ? 'Checking...' : 'Ping device'}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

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

      {/* Incident details modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedIncident(null)}>
          <div className="w-full max-w-lg space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl" onClick={event => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">Incident details</p>
                <h3 className="mt-2 text-lg font-semibold">{selectedIncident.title || 'Network incident'}</h3>
              </div>
              <button onClick={() => setSelectedIncident(null)} className="text-slate-400 hover:text-white" aria-label="Close incident details"><X size={20} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-950 p-3"><p className="text-xs text-slate-500">Affected device</p><p className="mt-1 text-sm">{selectedIncident.device || selectedIncident.deviceName || selectedIncident.ip || 'Unspecified device'}</p></div>
              <div className="rounded-lg bg-slate-950 p-3"><p className="text-xs text-slate-500">Priority</p><p className="mt-1 text-sm">{selectedIncident.priority || 'Unassigned'}</p></div>
              <div className="rounded-lg bg-slate-950 p-3"><p className="text-xs text-slate-500">Status</p><div className="mt-2"><StatusBadge status={selectedIncident.status || 'Open'} /></div></div>
              <div className="rounded-lg bg-slate-950 p-3"><p className="text-xs text-slate-500">Source</p><p className="mt-1 text-sm">{selectedIncident.source === 'monitoring' ? 'Automatic monitoring' : 'Manual report'}</p></div>
            </div>
            <div className="rounded-lg bg-slate-950 p-3">
              <p className="text-xs text-slate-500">Reported</p>
              <p className="mt-1 text-sm">{selectedIncident.createdAt ? new Date(selectedIncident.createdAt).toLocaleString() : 'Date unavailable'}</p>
            </div>
            {selectedIncident.status !== 'Resolved' && (
              <button
                onClick={async () => { await resolveIncident(selectedIncident.id); setSelectedIncident(null) }}
                className="w-full rounded-lg bg-emerald-600 py-3 text-sm font-semibold hover:bg-emerald-500"
              >Resolve incident</button>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
