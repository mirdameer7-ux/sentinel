# ScamShield Sentinel

A mobile-first interface to ScamShield's MCP tools: check a message, link, UPI ID or phone number, check a payee before paying, get help after a scam, and look out for family. It installs on a phone's home screen.

Sentinel is only an interface. It calls the existing **API bridge** (`api-server/`), which talks to the **MCP server** (`mcp-server/`) over stdio. There is no new backend and no sample data: every result on screen is a live tool result, and when the API cannot be reached Sentinel says so and shows no result.

```
Phone / browser ──► Sentinel (React) ──► /api ──► api-server (Express :3001) ──stdio──► mcp-server (MCP tools)
```

## Run it

Three terminals, from the repository root:

```bash
cd mcp-server && npm install                  # once
cd api-server && npm install && npm run dev   # the bridge on http://127.0.0.1:3001
cd sentinel && npm install && npm run dev     # Sentinel on http://localhost:5174
```

### On a phone

Your phone and computer must be on the same Wi-Fi.

```bash
cd sentinel && npm run dev:phone
```

Vite prints a `Network:` address such as `http://192.168.1.20:5174`. Open it on the phone. Tool calls go to `/api` on the same address, and Vite forwards them to the bridge, so the bridge itself needs no changes.

Every check works over that plain `http://` address, but three things do not, because browsers only grant them in a **secure context** (HTTPS, or localhost):

| Over `http://` on the LAN | Why |
| --- | --- |
| Installing to the home screen is unavailable | Service workers are not registered outside a secure context |
| **Scan QR → Camera** is disabled | `getUserMedia` is not exposed; the **Photo** button still reads a QR from an image |
| Copying a draft falls back to a selection copy | The Clipboard API is not exposed; Sentinel says so if even that is refused |

Serve the production build over HTTPS (or open it on `localhost`) to install it: **Settings → Install** on Android/Chrome, or **Share → Add to Home Screen** in Safari. Once installed, long-pressing the icon offers **Check**, **Pay safe** and **Get help**.

Offline, the app shell opens from the cache and says plainly that nothing can be checked. Results are never cached.

## Configure the API

| Setting | Where | Use |
| --- | --- | --- |
| `VITE_SCAMSHIELD_API_URL` | `sentinel/.env` (build time) | Full URL of a deployed bridge, e.g. `https://api.example.com`. Empty means the same origin (`/api`). |
| `SCAMSHIELD_API_TARGET` | `sentinel/.env` | Where the dev and preview servers forward `/api`. Default `http://127.0.0.1:3001`. |
| API address | Sentinel → Settings (on the device) | Overrides the build setting on that device. **Test and save** only saves an address that answers like a ScamShield API. |

Copy `.env.example` to `.env` to set them.

## What each screen calls

| Screen | MCP tool(s) |
| --- | --- |
| Home status | `GET /api/health` (bridge status, tool count, MCP connection) |
| Check: message / link / UPI ID / phone | `analyze_message`, `check_url`, `check_upi`, `check_phone` |
| Scan QR | reads a `upi://pay` QR on the device, then `check_upi` |
| Pay safe | `before_you_pay` (combined verdict and each part) |
| Help: first hour / complaint / tracker | `golden_hour_help`, `generate_bank_complaint`, `track_complaint` |
| Family | `family_guard_review` (score and an alert to copy or share) |
| Settings → Security audit | `scamshield_security_audit` |

History is kept in the browser's local storage on the device and is never sent anywhere.

## Build

```bash
npm run build     # type-checks (app, config and tests), then builds to dist/
npm run preview   # serves dist/ on http://localhost:4174 with the same /api forwarding
npm run lint
npm test          # risk bands, UPI QR parsing, activity times, API addresses
```

The service worker (`public/sw.js`) caches only the app shell. It never caches `/api` responses, so results are always live.
