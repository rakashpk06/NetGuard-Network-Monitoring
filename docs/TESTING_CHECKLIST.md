# NetGuard – Phase 20 Final Testing Checklist

Use this checklist before presenting the project. Mark each item only after you have tested it on your own machine.

## 1. Startup and connectivity
- [ ] Backend starts with `npm run dev`.
- [ ] Frontend starts with `npm run dev`.
- [ ] `http://localhost:5000/api/health` returns a successful health response.
- [ ] Frontend header reports API connected.
- [ ] Stopping the backend changes the frontend status to API disconnected.
- [ ] Restarting the backend restores API connected.

## 2. Devices
- [ ] Device list loads.
- [ ] Add a device with a valid IPv4 address.
- [ ] Reject invalid IP input.
- [ ] Prevent duplicate IP addresses.
- [ ] Ping a reachable device.
- [ ] Delete a device and confirm related topology links are removed.
- [ ] Open device details and review history/incidents.

## 3. Monitoring and incidents
- [ ] Automatic checks record new monitoring history.
- [ ] Check All Devices completes.
- [ ] Monitoring filters and search work.
- [ ] Create an incident.
- [ ] Resolve an incident.
- [ ] Confirm incident list refreshes.

## 4. Reports and topology
- [ ] Export monitoring CSV.
- [ ] Export incident CSV.
- [ ] Print or save the report as PDF.
- [ ] Add a topology connection.
- [ ] Refresh the page and confirm the connection persists.
- [ ] Delete the connection.

## 5. Diagnostics and security monitoring
- [ ] Ping a known reachable target.
- [ ] DNS lookup a valid hostname.
- [ ] Traceroute returns hops or a clear timeout/utility error.
- [ ] Run security scan.
- [ ] Acknowledge an alert if one is generated.
- [ ] Confirm the security page explains that these are availability anomalies, not confirmed attacks.

## 6. Authentication
- [ ] Register the first account.
- [ ] Sign out.
- [ ] Sign in with the registered account.
- [ ] Invalid password is rejected.
- [ ] Duplicate username/email is rejected.
- [ ] Sign out clears the local browser session.
- [ ] Protected API requests without a valid token return 401.

## 7. Responsive UI
- [ ] Desktop layout is usable.
- [ ] Narrow/mobile layout navigation opens and closes.
- [ ] Long tables and modal content can be scrolled.
- [ ] No major browser console errors.

## 8. GitHub and presentation
- [ ] `.gitignore` excludes `node_modules`, `.env`, logs and build output.
- [ ] No passwords, tokens or production secrets are committed.
- [ ] Push the final project to GitHub.
- [ ] Add screenshots to the README.
- [ ] Include setup instructions and known limitations.
- [ ] Prepare a short demo walkthrough.

## Record actual results

Do not claim tests passed unless you personally ran them. Record any failure, reproduce it, fix it, then repeat the relevant test.
