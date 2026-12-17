# Crowd Management System dashboard

React (plain `.js` files) + Vite. Login, overview dashboard, crowd entries table, Socket.IO live alerts.

## Run
```bash
npm install
npm run dev        # http://localhost:5173, /api and /socket.io are proxied to staging
```
Test accounts: `test@test.com` / `1234567890`, `dummy@example.com` / `1234567890`.

## Site ID
The login response only returns a token, so the site ID is supplied separately.
Set `VITE_SITE_ID` in `.env` (see `.env.example`). If it is missing, the app asks for it once per session
and suggests the site named in incoming live alerts.

## Build and deploy
```bash
cp .env.example .env     # set VITE_API_BASE and VITE_SOCKET_URL
npm run build            # output in dist/
```
Netlify (`public/_redirects`) and Vercel (`vercel.json`) SPA rewrites are included.
If the staging API rejects cross-origin requests from your deployed domain, ask the backend team to allow it, or add a proxy rule on your host.

## Where to adjust against Swagger
Everything contract-specific is in `src/api/analytics.js` (paths, request bodies, response field names)
and `src/api/normalize.js` (`DWELL_UNIT`). Socket event names are in `src/hooks/LiveProvider.js`.
