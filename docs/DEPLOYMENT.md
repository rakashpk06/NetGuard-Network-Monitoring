# NetGuard – Deployment Notes

## Before deployment

1. Move device, incident, monitoring, topology, alert and user data from JSON files into a database.
2. Set a long, random `NETGUARD_AUTH_SECRET` using the hosting provider's secret/environment settings. Never commit it.
3. Use HTTPS.
4. Configure frontend API base URL for the deployed backend; the current frontend API helper uses `http://localhost:5000/api` and must be changed for hosted deployment.
5. Configure CORS to allow only the deployed frontend origin.
6. Add rate limiting, login throttling, audit logging and robust authorization.
7. Add backups, structured logs and monitoring.
8. Validate that ping/traceroute utilities are available in the backend hosting environment. Many serverless hosts do not support these utilities or ICMP.
9. Do not expose a development server directly to the public internet.

## Local environment variables

Example values only; generate your own secret:

```powershell
$env:PORT="5000"
$env:NETGUARD_AUTH_SECRET="use-a-unique-random-secret-of-at-least-32-bytes"
```

The current auth middleware has a development fallback for local convenience. If no environment secret is configured, the backend prints a warning. Never deploy with that fallback.

## GitHub final push

From the project root:

```powershell
git status
git add .
git commit -m "Complete NetGuard final testing and documentation"
git push
```

Review `git status` and staged files before committing. Never commit `.env`, credentials, tokens, `node_modules`, or private user data.
