<<<<<<< HEAD
# farmer-fertilizer-ai-voice-agent-
A Voice agent which help to book fertilizer
=======
# AI-Powered Farmer Fertilizer Telephone Booking System (Hackathon Demo)

A modular monolithic FastAPI + PostgreSQL + React/TypeScript application demonstrating how a farmer can call a telephone number, authenticate via mobile + OTP, retrieve land parcels, declare a seasonal crop (remembered on subsequent calls), compute configurable fertilizer eligibility, pass a 15-day booking restriction, get assigned an optimal fertilizer dealer, confirm a booking with atomic inventory reservation, and receive SMS notifications.

## Key Features
- **Local Demo Mode (Default)**: Works 100% locally with zero external API keys using an interactive browser **Telephone Simulator** (`0–9`, `*`, `#`), mock OTP (`123456` in `development` + `mock` mode), mock ElevenLabs adapter, and mock SMS outbox.
- **Optional Real Telephony & Voice Mode**: Exotel HTTP webhooks (`/api/v1/telephony/incoming`, `/dtmf`, `/events`), Exotel bidirectional Voicebot WebSocket (`/api/v1/telephony/ws/voicebot`), Exotel SMS API, and ElevenLabs multilingual TTS + Conversational AI configuration (`/api/v1/telephony/elevenlabs-config`).
- **Authoritative Backend Services**: Both the Telephone Simulator and Exotel adapters call the identical `CallOrchestratorService` and domain services.
- **Transactional PostgreSQL Safety**: Row-level locking (`SELECT ... FOR UPDATE`), idempotency keys, unique `(farmer_id, land_parcel_id, season_id)` crop declarations, immutable crop correction history, and SMS failure isolation.

## Quick Setup (Windows 11 PowerShell)

### 1. Python & Database
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend\requirements.txt

psql -U postgres -c "CREATE DATABASE farmer_fertilizer_demo;"
copy .env.example .env
copy backend\.env.example backend\.env

cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
cd ..
.\.venv\Scripts\python.exe scripts\seed_demo_data.py
```

### 2. Start Backend & Frontend (Two Terminals)
Terminal 1 (Backend):
```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
- Swagger UI: `http://localhost:8000/docs`
- Health: `http://localhost:8000/api/v1/health`

Terminal 2 (Frontend):
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Demo Credentials & Test Farmer Numbers
- **Admin Login**: `superadmin` / `Admin@123`, `deptadmin` / `Dept@123`, `dealer1` / `Dealer@123`, `operator1` / `Operator@123`
- **Dev Mock OTP**: `123456`
- **Test Farmer Numbers**:
  - `9876543210` — Rama Rao Kandula (2 lands, no current-season crop yet — use for 1st Call + 2nd Call memory & 15-day block demo!)
  - `9876543211` — Lakshmi Devi (pre-declared Paddy on Survey 301)
  - `9876543212` — Srinivasulu Reddy (recent booking -> blocked by 15-day rule)
  - `9876543213` — Venkateswara Swamy (booked 25 days ago -> allowed)
  - `9876543214` — Padmavathi Goli (`INACTIVE`)
  - `9876543215` — Shared household mobile (`FR-2026-0006` / `FR-2026-0007`, suffix `0006` or `0007`)
  - `9999999999` — Unregistered number

## Running Tests
```powershell
.\.venv\Scripts\python.exe -m pytest backend\app\tests -v
```

## Documentation
- [Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [Telephone Workflow](docs/telephone-workflow.md)
- [Windows 11 Environment Setup](docs/environment-setup.md)
>>>>>>> master
