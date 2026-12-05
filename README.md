<p align="center">
  <img src="frontend/public/logo.png" alt="PrepSage AI" height="58" />
</p>

<h3 align="center">Virtual Interview, Structured Debate, Group Discussion & AI Coaching Platform</h3>

<p align="center">
  Full-stack FastAPI + React application for rehearsing live 1-on-1 virtual interviews, parliamentary debates with Points of Information, AI & multiplayer group discussions, and resume-grounded coaching with structured rubric scoring.
</p>

---

## Key Features

### 1. Virtual Interview Studio & 50/50 Meet Room
- **Guided Setup (`StepWizard`)** at `/interview`: 1-click quick-start presets (*Frontend / Full-stack*, *Backend Systems*, *Consulting Case*) plus stepped configuration for interviewer persona (**Explorer Lisa** or **Empathetic Bob**), duration (`1–10` min), focus (`mixed`, `behavioral`, `technical`, `case`), difficulty, resume context attachment, and camera/mic toggles.
- **Immersive 1-on-1 Interview Room** at `/interview/room/:publicId` (and `/practice/:publicId`): Distraction-free **50/50 Google Meet–style split video grid** with live prompt captions, an open-by-default transcript & reply panel, voice recording (`STT`) and AI speech playback (`TTS`), pause/resume/skip controls, and a final rubric evaluation report.

### 2. Structured Debate Arena (`/debate`, `/arena`)
- Supports **5 debate formats**: British Parliamentary (`BP`), Public Forum, Oxford, Asian Parliamentary, and Worlds Schools.
- Proposition or Opposition stance selection, multi-round speeches, live AI **Points of Information (POIs)**, and WUDC `50–95` speaker scale calibration.

### 3. Group Discussions & Multiplayer Rooms (`/gd`)
- **AI Panel Discussions**: Practice initiative, structured synthesis, and turn balance against AI panelists with participation rubric scoring.
- **Multiplayer Rooms**: Host or join public/code-gated live group rooms for up to **24 speakers** with room heartbeats, ordered speaking turns, and post-session evaluation.

### 4. 1-on-1 AI Coach & Resume Grounding (`/coach`, `/home`)
- Direct coaching Q&A (`/api/coach`) and targeted draft/response refinement (`/api/context-guidance`).
- Upload `.pdf`, `.docx`, or `.txt` resumes/briefs (up to `2 MB` via `/api/documents`) to ground prompts in your projects, alongside weekly session goals and task tracking (`/api/goals`, `/api/tasks`).

### 5. Workspace, History, Account & Operations Console
- **3-Step Onboarding** (`/onboarding`) with role presets and skip-anytime workflow.
- **Session History & Reports** (`/history`): Inspect past interview, debate, GD, and multiplayer scores, criterion breakdowns, and full transcripts.
- **Account & Security** (`/account`): Tabbed profile editor, password update, and active session revocation.
- **Admin Console** (`/admin`): Role-gated overview metrics, provider telemetry, learner management, prompt/content management, audit logs, and CSV/JSON exports.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router v7, Tailwind CSS v4, Framer Motion, Lucide React, Vite v6 (`base: /static/`) |
| **Backend** | FastAPI, SQLAlchemy 2, Alembic (`db_migrations/`), Pydantic v2, Uvicorn |
| **Database** | SQLite by default (`data/`), PostgreSQL supported via `PREPSAGE_DATABASE_URL` / `DATABASE_URL` (`psycopg`) |
| **AI & Speech** | Google Gemini (`google-genai`), Groq LLM + Whisper STT + Orpheus TTS (`groq`), `gtts` fallback, `pypdf` document parsing |
| **Auth & Security** | HTTP-only session cookies, CSRF double-submit token, rate & body limits (`app/request_limits.py`), role-based access control |

---

## Project Structure

```text
PrepSageAI-main/
├── app/
│   ├── main.py                     # FastAPI app, API endpoints (/api/*), static/SPA serving
│   ├── request_limits.py           # Rate limiting & request size guards
│   ├── models/models.py            # SQLAlchemy ORM models
│   ├── services/
│   │   ├── gemini_service.py       # Gemini client & structured question/feedback generation
│   │   ├── ai_features.py          # Groq/LLM coaching, debate, GD & evaluation logic
│   │   ├── speech_service.py       # Whisper STT & Orpheus / gTTS synthesis
│   │   ├── key_rotator.py          # Thread-safe comma-separated API key rotation
│   │   └── provider_observability.py
│   └── utils/                      # Security helpers, token optimization, WUDC scale mapping
├── db_migrations/                  # Alembic migrations
├── frontend/
│   ├── index.html
│   ├── public/                     # logo.png, logo-mark.png, favicon.png, landing assets/
│   ├── package.json
│   ├── vite.config.js              # Builds SPA assets into ../static/
│   └── src/
│       ├── App.jsx                 # Client router & route-scoped stylesheet loader
│       ├── components/             # AppShell, StepWizard, EvaluationReport, VoiceControls, WebcamPreview, ...
│       ├── pages/                  # LandingPage, InterviewPage, InterviewRoomPage, DebatePage, GroupDiscussionPage, CoachPage, DashboardPage, HistoryPage, AccountPage, AdminPage, AuthPages
│       └── utils/                  # scrollStory.js (GPU scroll choreography), audio/media helpers
├── static/                         # Built frontend bundle served by FastAPI
├── alembic.ini
├── main.py                         # Entrypoint wrapper running Uvicorn on HOST:PORT
└── requirements.txt
```

---

## Quick Start (Local Development)

### Prerequisites
- Python **3.11+** (or `.venv`)
- Node.js **20+** & npm

### 1. Backend Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Frontend Build
```bash
npm --prefix frontend install
npm --prefix frontend run build
```
This builds the React app and copies assets from `frontend/public/` directly into `static/`.

### 3. Configure Environment Variables (Optional)
Create a `.env` or export keys in your shell for AI & speech providers:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEYS` (or `GEMINI_API_KEY`, `GOOGLE_API_KEYS`, `GOOGLE_API_KEY`) | Comma-separated Gemini API key(s) with automatic rotation |
| `GROQ_API_KEYS` (or `GROQ_API_KEY`) | Comma-separated Groq API key(s) for LLM, Whisper STT & Orpheus TTS |
| `GEMINI_MODEL` / `GROQ_MODEL` | Override default chat/evaluation models |
| `GROQ_STT_MODEL` / `GROQ_TTS_MODEL` | Override speech-to-text / text-to-speech models |
| `PREPSAGE_DATABASE_URL` or `DATABASE_URL` | Optional PostgreSQL DSN (defaults to local SQLite under `data/`) |
| `REQUIRE_POSTGRES` | Set `true` to enforce PostgreSQL instead of SQLite |
| `PREPSAGE_DATA_DIR` | Custom data directory for uploads & SQLite DB (default: `./data`) |
| `PREPSAGE_BOOTSTRAP_ADMIN_TOKEN` | Secret token enabling `POST /api/auth/bootstrap-admin` |
| `PREPSAGE_ENV` | Set `production` to disable `/api/docs` |
| `HOST` / `PORT` | Server bind host/port for `python main.py` (default `0.0.0.0:5000`) |

### 4. Run the Application
Run the integrated FastAPI + built React SPA server:
```bash
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Or use the Python entrypoint (`HOST`/`PORT`, default `5000`):
```bash
.venv/bin/python main.py
```
Then open `http://127.0.0.1:8000/`. Interactive API docs are available at `/api/docs` when `PREPSAGE_ENV != production`.

### Frontend Hot-Reload Dev Mode (Optional)
In a second terminal while the FastAPI backend is running:
```bash
npm --prefix frontend run dev
```

---

## Core API Overview

| Domain | Representative Endpoints |
| --- | --- |
| **Health & Languages** | `GET /api/health`, `GET /api/health/ready`, `GET /api/health/providers`, `GET /api/languages` |
| **Auth & Account** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/account`, `POST /api/account/password`, `POST /api/account/sessions/revoke` |
| **Workspace & Prep** | `POST /api/onboarding`, `GET /api/home`, `POST/PUT/PATCH /api/goals`, `POST/PATCH /api/tasks`, `GET/POST /api/documents`, `GET /api/progress` |
| **Virtual Interviews** | `GET/POST /api/practice`, `GET /api/practice/{public_id}`, `POST /api/interview/{public_id}/turn`, `POST /api/practice/{public_id}/answer`, `PATCH /api/practice/{public_id}` |
| **Debate & GD** | `GET /api/debate/formats`, `GET /api/debate/scale`, `POST /api/live/debate/{start,speech,poi,end}`, `POST /api/live/gd/{start,message,end}` |
| **Multiplayer** | `GET/POST /api/multiplayer/rooms`, `POST /api/multiplayer/rooms/join`, `POST /api/multiplayer/rooms/{public_id}/{heartbeat,turn,leave,finish}` |
| **Coach & Speech** | `POST /api/coach`, `POST /api/context-guidance`, `POST /api/speech/transcribe`, `POST /api/speech/synthesize` |
| **Admin** | `GET /api/admin/overview`, `/api/admin/provider-metrics`, `/api/admin/learners`, `/api/admin/content`, `/api/admin/sessions`, `/api/admin/audit`, `/api/admin/export/{kind}` |

---

## License

Licensed under the [MIT License](LICENSE).
