# Architecture Toolkit

A complete browser-based toolkit for architecture & design firms — calculators, document generators, and lightweight project management. Built with plain HTML/CSS/JS, no build step required.

## How to run it
Just open `index.html` in any modern browser (Chrome, Edge, Firefox). No server or installation needed. Requires an internet connection on first load to fetch fonts and the PDF/Excel/chart libraries from CDN — after that, the app itself works fully offline except for those library fetches.

## What's included
- **Dashboard** — live stats, expense chart, project status chart
- **9 calculators** — Area, Material Estimator, Construction Cost, Paint, Tile, Stair, Roofing, Unit Converter, plus Project Progress tracking
- **4 document generators** — BOQ, Quote, Invoice, Site Visit Reports (all with PDF + Excel export)
- **3 management tools** — Client Management, Employee Attendance, Expense Tracker
- **Settings** — switchable branding (Greyscale Designs / Spaceling Designs / XD Enterprises), dark/light mode, backup export, data reset

## Responsive design
The interface adapts across four tiers, tested down to real device widths (not just guessed):
- **Desktop (>1180px)** — full sidebar, 4-column grids, content capped and centered so wide monitors don't look stretched
- **Laptop (900–1180px)** — full sidebar, grids settle to 2–3 columns
- **Tablet (640–900px)** — sidebar collapses to a compact icon-only rail with hover tooltips, reclaiming space for content
- **Mobile (<640px)** — sidebar becomes a slide-out drawer, forms stack to single column, stat cards go 2-up, and data tables get a sticky first column with horizontal scroll for the rest

All breakpoint edges were tested (639/640/641px etc.) to confirm there are no layout gaps between tiers.

## Branding
Pick the active company name under **Settings → Workspace branding**. It updates the sidebar, all document headers, and every exported PDF immediately. "XD Enterprises" is also permanently credited on the loading screen and footer as the toolkit's maker, regardless of which brand is selected.

## Important: data storage limitation
All data (clients, invoices, quotes, expenses, attendance, etc.) is saved using the browser's **localStorage** — meaning:
- Data stays on **one device, in one browser**. It will not appear if the same person opens the app on their phone, or in a different browser on the same computer.
- Clearing browser data/cache will erase everything. Use **Settings → Export Backup** periodically to download a JSON safety copy.
- Multiple employees using this on different computers will **not** see each other's data (e.g. Attendance, Client Management, Expense Tracker are per-device, not shared).

This is by design for a lightweight, no-backend tool. If the firm later wants shared/synced data across the team or devices, that requires adding a real backend (e.g. Firebase) — a separate upgrade, not a bug in this version.

## File structure
```
index.html        — app shell, loading screen, sidebar, all section containers
style.css         — full design system (colors, typography, components)
script.js         — navigation, theme toggle, app init sequence
js/store.js       — localStorage wrapper, branding logic, PDF/toast helpers
js/dashboard.js   — dashboard stats + charts
js/area.js        — Area Calculator
js/material.js    — Material Estimator
js/cost.js        — Construction Cost Estimator
js/paint.js       — Paint Calculator
js/tile.js        — Tile Calculator
js/stair.js       — Stair Calculator
js/roofing.js     — Roofing Calculator
js/unit.js        — Unit Converter
js/boq.js         — BOQ Generator
js/quote.js       — Quote Generator
js/invoice.js     — Invoice Generator
js/reports.js     — Site Visit Reports
js/clients.js     — Client Management
js/attendance.js  — Employee Attendance
js/expenses.js    — Expense Tracker
js/progress.js    — Project Progress Dashboard
js/settings.js    — Branding, theme, backup/reset
```

---
Advanced Tool Suite — developed by **XD Enterprises**
