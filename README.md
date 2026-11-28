# CivicFix — Report Problems. Improve Communities.

**Live App (Deployed with Embarko):** https://civicfix-app.embarko.app

CivicFix is an India-wide civic issue reporting and transparent tracking platform connecting citizens with local civic infrastructure tracking. Built with React, Vite, Tailwind CSS, Leaflet + OpenStreetMap, Recharts, and a standalone Node.js real-time persistence engine (with optional Supabase support).

> **Important distinction:** CivicFix is an independent civic reporting platform. Submitting a report to CivicFix does not automatically file an official grievance with a municipal corporation or government department.

---

## Key Features

- **Account-Required Reporting**: Citizens create a free account to submit civic reports, upload photos, support community reports, confirm fixes, or reopen unresolved issues.
- **Pin Code Search & Nearby Duplicate Detector**: Search Indian 6-digit PIN codes or landmarks, auto-fill addresses, and surface nearby open reports before creating duplicates.
- **Interactive Maps & Before/After Comparison**: OpenStreetMap + Leaflet map views and an interactive Before/After resolution evidence slider.
- **Standalone Zero-Supabase Backend**: Built-in Node.js REST API + Server-Sent Events (`/api/events`) + atomic JSON disk persistence (`data/civicfix-db.json`) with salted `scrypt` password hashing and HMAC-signed Bearer sessions.
- **Private Invite-Only Official & Moderation Access**: Citizen sign-ups are strictly scoped to citizen access; administrative and official portals are disabled unless explicitly provisioned via private environment secrets.

---

## Local Setup (Windows PowerShell)

1. Navigate to the project folder and install dependencies:

```powershell
cd civicfix
npm install
```

2. Copy `.env.example` to `.env` and configure your private environment secrets.
3. Start the development server:

```powershell
npm run dev
```

Open `http://localhost:5173`.

---

## Standalone Production Deployment (No Supabase Required)

Build the frontend and launch the standalone Node server (`server/productionServer.js`):

```powershell
npm run build
npm start
```

A `render.yaml` and `Dockerfile` are included for one-click deployment on Render or container platforms. Set your private environment secrets in your hosting provider's dashboard (never commit `.env` to Git).

---

## Optional Supabase Backend

If you prefer managed PostgreSQL + Storage instead of the standalone Node engine, create a Supabase project, run `supabase/migrations/001_initial_schema.sql` through `006_citizen_resolution_rpc.sql` plus `supabase/seed.sql`, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
