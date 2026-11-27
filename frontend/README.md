# CampusOrbit – Your Intelligent Campus Companion

**Tagline:** *Your Campus. Your Universe.*  
*The Future of Your Academic Universe* — One intelligent companion for your entire academic journey.

CampusOrbit is an AI-powered college student assistance platform combining an editorial cosmic black-and-amber space identity (`Cormorant Garamond` display typography paired with `Manrope` body copy) with a high-clarity academic productivity workspace. Built with React, Vite, TypeScript, Tailwind CSS, Recharts, and Lucide Icons—and accompanied by an independent Next.js App Router showcase in `nextjs-version/`—it is architected to integrate seamlessly with a Python Flask + SQLite + Groq LLM + ChromaDB RAG backend.

---

## Features

- **Cinematic Landing Experience:** Full-screen space-inspired hero with a rotating cosmic globe, orbital rings, collapsible dark vertical navigation sidebar, asymmetric feature bento grid, workflow breakdown, and interactive multi-agent specification preview.
- **Split-Screen Authentication:** Dedicated login and signup flows with USN validation, password visibility toggle, forgot-password modal, and isolated demo authentication ready for Flask session/JWT replacement.
- **Student Dashboard & Daily Briefing:** Prominent dark Daily Briefing card summarizing overdue labs, exam countdowns, attendance alerts, and today's classes alongside interactive Recharts visualizations.
- **AI Academic Assistant:** Multi-thread conversation workspace with Markdown/table rendering, collapsible AI Agent Activity trace, verified RAG `SourceCitation` cards, suggested prompts, copy/regenerate actions, and file attachments (running in Demo Mock Mode until connected to Flask + Groq).
- **Document Intelligence:** Drag-and-drop PDF upload, category filters, searchable document index, simulated PDF preview panel, and automated conflict detection across university circulars.
- **Study Planner:** Weekly & daily study schedule, task completion tracking, subject-wise study hour goals, exam countdowns, and an interactive AI Study Plan Generator.
- **Weekly Timetable:** Monday–Saturday academic class grid with active class indicator, free periods, faculty/room metadata, and Day/Week view toggle.
- **Deterministic Attendance Monitor:** Exact JavaScript calculations (`src/utils/attendance.ts`) for per-subject percentage, classes required to meet threshold, and safe-skip buffers with live +/- class simulation.
- **Campus Events, Notifications, Profile & Settings:** Event discovery and registration, unread/read notification center, editable student profile, and dual-theme (Light/Dark) + accessibility settings.

---

## Technology Stack

- **Primary Workspace:** React 19 + Vite 8 + TypeScript
- **Next.js Showcase (`nextjs-version/`):** Next.js 15 App Router + React 19 + TypeScript
- **Routing:** React Router (`react-router-dom`)
- **Typography:** Cormorant Garamond (editorial headings), Manrope (body & UI), JetBrains Mono (tabular figures & USNs)
- **Styling:** Tailwind CSS v4 with semantic CSS variables and `@custom-variant dark`
- **Charts:** Recharts
- **Icons:** Lucide React
- **Testing:** Vitest

---

## Folder Structure

```text
campusorbit/
├── nextjs-version/           # Independent Next.js App Router edition (port 3001)
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/images/        # Generated space & campus visual assets
│   ├── components/           # Reusable UI primitives, Sidebar, Header, Modals, Citations
│   ├── context/              # Global demo state, theme, and notifications context
│   ├── data/                 # Deterministic sample academic dataset
│   ├── layouts/              # PublicLayout, AuthLayout, DashboardLayout
│   ├── pages/                # Landing, Login, Signup, Dashboard, Chat, Documents, etc.
│   ├── services/             # Centralized REST API client & domain services
│   ├── styles/               # Design tokens (variables.css)
│   ├── types/                # TypeScript domain interfaces
│   ├── utils/                # Pure attendance calculation engine & Vitest unit tests
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── deploy.sh
├── index.html
├── metadata.json
├── package.json
└── vite.config.ts
```

---

## Installation & Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

3. **Start the development server (runs on port 3000):**
   ```bash
   npm run dev
   ```

4. **Run unit tests and type checking:**
   ```bash
   npm test
   npm run lint
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```

---

## Environment Variables

Configure these values in `.env` (never commit `.env` or real secrets):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL of the Python Flask REST backend | `http://localhost:5000` |
| `VITE_ENABLE_DEMO_MODE` | Uses local deterministic mock data when `"true"` | `true` |
| `APP_URL` | Public URL where the frontend is hosted | `http://localhost:3000` |

---

## Python Flask Backend Integration

All network requests are centralized in `src/services/api.ts`. Set `VITE_ENABLE_DEMO_MODE="false"` and `VITE_API_BASE_URL` to your Flask server URL to connect to these REST contracts:

- `POST /api/auth/login`
- `POST /api/auth/signup`
- `GET /api/dashboard`
- `POST /api/chat`
- `GET /api/documents`
- `POST /api/documents/upload`
- `GET /api/attendance`
- `GET /api/timetable`
- `GET /api/assignments`
- `GET /api/events`
- `GET /api/notifications`

When the backend is unavailable or Demo Mode is enabled, each service cleanly falls back to local mock data.

---

## Deployment

Use the included structured deployment verification script:

```bash
chmod +x deploy.sh
./deploy.sh
```

The script verifies Node.js/npm versions, installs dependencies, runs Vitest unit tests, executes TypeScript lint checks, and builds the production `dist/` bundle.

---

## Screenshots

- **Landing Hero:** Full-screen cosmic space scene with collapsible dark vertical sidebar.
- **Split-Screen Auth:** Celestial corona backdrop paired with off-white login/signup cards.
- **Dashboard & Daily Briefing:** Obsidian briefing banner, 4 KPI cards, Recharts attendance chart, and today's classes.
- **AI Assistant & Document Intelligence:** Citation-grounded answers, collapsible agent trace, and PDF conflict alerts.

---

## Future Enhancements

- Live PDF byte-stream viewer and page-level highlight overlays.
- Real-time Server-Sent Events (SSE) token streaming from Groq LLM via Flask.
- Google Workspace Calendar export for timetable and exam reminders.
