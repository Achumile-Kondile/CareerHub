# CareerHub - Job Board (Local Development)

This is a small static job board demo that fetches remote jobs and provides a polished UI.

## Quick start

Requirements:
- Node.js (for the `start` script) or you can use any static file server.

Run locally:

```powershell
npm install
npm run start
```

The `start` script uses `npx http-server` to serve the current folder on port 8080. After running, open http://localhost:8080 in your browser.

You can also open `index.html` directly in your browser, but some browsers restrict `fetch()` from file:// URLs.

## Features added
- Tailwind-based professional UI (no large custom CSS).
- Robust English detection for job descriptions using `franc-min` (client-side) with a safe heuristic fallback.
- Offline/mock jobs fallback when the Remotive API is unavailable.
- Accessible modal with focus trap and restore-focus on close.
- Pagination, search, and normalized Full/Part-time filtering.

## Notes
- The project uses the CDN version of Tailwind and `franc-min` for simplicity.
- For production, consider bundling dependencies and adding proper build tooling.

## Optional API server (for real uploads)

There's a small Express API in `server.js` that accepts file uploads at `POST /apply` and stores application metadata in `data/applications.json`.

To run the API server (requires installing dependencies):

```powershell
npm install
npm run api
```

The server listens on port 3001 by default and exposes:
- POST /apply - multipart/form-data with fields `name`, `email`, `jobId`, `cover` and files `resume` (single) and `others` (optional multiple)
- GET /applications - returns stored applications JSON

Run the API in a separate terminal while `npm run start` serves the static UI at :8080.
