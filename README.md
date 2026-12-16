# Solo Dev Hub

A local-first productivity dashboard for managing solo software projects. It brings project tracking, a kanban board, checklists, a quick-capture inbox, and focused time tracking into one React app.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm ci
npm run dev
```

Vite prints the local development URL after startup.

## Production build

```bash
npm run build
npm run preview
```

The production output is generated in `dist/`. The Vite configuration bundles the app into a single HTML file for straightforward static hosting, including Vercel.

## Data and privacy

App data is stored in the browser using local storage. It is not synchronized to a server, so data stays in the browser profile where it was entered. Use the app's settings/export tools to back up data when needed.
