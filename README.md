# NetGuard – Network Monitoring & Management

NetGuard is a portfolio learning project built to demonstrate core network operations and basic security-monitoring workflows.

## Technology stack

- Frontend: React, Vite, Tailwind CSS, Recharts, Lucide React
- Backend: Node.js, Express
- Data storage: JSON files for the current MVP
- Network checks: operating-system ping and traceroute utilities
- Authentication: password hashing with Node.js `scrypt` and signed bearer tokens

## Main features

1. Dashboard – device and incident overview.
2. Device Management – add, remove and inspect network devices.
3. Monitoring – ping checks and recorded monitoring history.
4. Incidents – create, review and resolve operational incidents.
5. Reports – export monitoring and incident information.
6. Network Topology – manage saved device connections.
7. Network Diagnostics – ping, traceroute and DNS lookup.
8. Security Monitoring – rule-based alerts for repeated connectivity failures.
9. Authentication – registration, login and sign out.

## Project structure

```text
NetGuard/
├── client/
│   └── src/
│       ├── App.jsx
│       └── services/api.js
├── server/
│   ├── data/
│   │   ├── devices.json
│   │   ├── incidents.json
│   │   ├── monitoring-history.json
│   │   ├── topology.json
│   │   ├── security-alerts.json
│   │   └── users.json
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   ├── services/
│   └── server.js
└── README.md
```

## Run locally

Open two VS Code terminals.

### Backend

```powershell
cd server
npm install
$env:PORT="5000"
$env:NETGUARD_AUTH_SECRET="replace-this-with-a-long-random-secret"
npm run dev
```

### Frontend

```powershell
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

The backend health endpoint is `http://localhost:5000/api/health`.

For local Windows PowerShell, environment variables set with `$env:` apply to that terminal session. Set them again when opening a new terminal.

## First account

The first registered account is assigned the Administrator label. Later accounts are assigned User. Current role labels are informational; the application does not yet implement granular role-based permission enforcement.

## Important technical limitations

- JSON files are suitable for a local MVP/demo, not concurrent production workloads. Use a database for deployment.
- Monitoring availability is calculated from recorded ping samples, not continuous end-to-end uptime.
- ICMP may be blocked by firewalls. A failed ping is not conclusive proof that a device is offline.
- Traffic charts contain illustrative sample data unless explicitly connected to a real traffic source.
- Security alerts currently detect repeated monitoring failures. This is not an IDS/IPS, packet inspection, malware detection or proof of malicious activity.
- Diagnostics run on the backend host. Traceroute availability depends on operating-system utilities and network filtering.
- Authentication uses signed bearer tokens and scrypt password hashing. Add rate limiting, account recovery, email verification, secure session strategy, audit logging and role authorization before production use.
- The development fallback auth secret must never be used on a public deployment.

## Suggested future improvements

- Replace JSON storage with PostgreSQL or MongoDB.
- Add role-based authorization and audit logs.
- Add real bandwidth collection using SNMP or suitable telemetry.
- Add monitoring thresholds and configurable alert policies.
- Add automated unit/integration tests and CI.
- Deploy behind HTTPS with environment-managed secrets.
