> farmer-fertilizer-ai-voice-agent-
> A Voice agent which help to book fertilizer

# AI-Powered Farmer Fertilizer Telephone Booking System (Hackathon Demo)

![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-336791) ![React](https://img.shields.io/badge/React%20%2F%20TypeScript-frontend-3178C6) ![ElevenLabs](https://img.shields.io/badge/ElevenLabs-voice-000000) ![Exotel](https://img.shields.io/badge/Exotel-telephony-F37021)

A modular monolithic FastAPI + PostgreSQL + React/TypeScript application demonstrating how a farmer can call a telephone number, authenticate via mobile + OTP, retrieve land parcels, declare a seasonal crop (remembered on subsequent calls), compute configurable fertilizer eligibility, pass a 15-day booking restriction, get assigned an optimal fertilizer dealer, confirm a booking with atomic inventory reservation, and receive SMS notifications.

**Jump to:** [Key Features](#key-features) · [Quick Setup](#quick-setup-windows-11-powershell) · [Demo Credentials & Test Farmer Numbers](#demo-credentials--test-farmer-numbers) · [Running Tests](#running-tests) · [Documentation](#documentation)

## Key Features

<details open>
<summary><b>Local Demo Mode (Default)</b></summary>

- **Local Demo Mode (Default)**: Works 100% locally with zero external API keys using an interactive browser **Telephone Simulator** (`0–9`, `*`, `#`), mock OTP (`123456` in `development` + `mock` mode), mock ElevenLabs adapter, and mock SMS outbox.

</details>

<details open>
<summary><b>Optional Real Telephony & Voice Mode</b></summary>

- **Optional Real Telephony & Voice Mode**: Exotel HTTP webhooks (`/api/v1/telephony/incoming`, `/dtmf`, `/events`), Exotel bidirectional Voicebot WebSocket (`/api/v1/telephony/ws/voicebot`), Exotel SMS API, and ElevenLabs multilingual TTS + Conversational AI configuration (`/api/v1/telephony/elevenlabs-config`).

</details>

<details open>
<summary><b>Authoritative Backend Services</b></summary>

- **Authoritative Backend Services**: Both the Telephone Simulator and Exotel adapters call the identical `CallOrchestratorService` and domain services.

</details>

<details open>
<summary><b>Transactional PostgreSQL Safety</b></summary>

- **Transactional PostgreSQL Safety**: Row-level locking (`SELECT ... FOR UPDATE`), idempotency keys, unique `(farmer_id, land_parcel_id, season_id)` crop declarations, immutable crop correction history, and SMS failure isolation.

</details>

<sub>[↑ Back to top](#ai-powered-farmer-fertilizer-telephone-booking-system-hackathon-demo)</sub>

## Quick Setup (Windows 11 PowerShell)

### 1. Python & Database

<details open>
<summary>PowerShell commands</summary>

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

</details>

### 2. Start Backend & Frontend (Two Terminals)

Terminal 1 (Backend):

<details open>
<summary>PowerShell commands</summary>

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

</details>

- Swagger UI: `http://localhost:8000/docs`
- Health: `http://localhost:8000/api/v1/health`

Terminal 2 (Frontend):

<details open>
<summary>PowerShell commands</summary>

```powershell
cd frontend
npm install
npm run dev
```

</details>

Open `http://localhost:5173`.

<sub>[↑ Back to top](#ai-powered-farmer-fertilizer-telephone-booking-system-hackathon-demo)</sub>

## Demo Credentials & Test Farmer Numbers

<details open>
<summary><b>Logins and OTP</b></summary>

- **Admin Login**: `superadmin` / `Admin@123`, `deptadmin` / `Dept@123`, `dealer1` / `Dealer@123`, `operator1` / `Operator@123`
- **Dev Mock OTP**: `123456`

</details>

<details open>
<summary><b>Test Farmer Numbers</b></summary>

- **Test Farmer Numbers**:
  - `9876543210` — Rama Rao Kandula (2 lands, no current-season crop yet — use for 1st Call + 2nd Call memory & 15-day block demo!)
  - `9876543211` — Lakshmi Devi (pre-declared Paddy on Survey 301)
  - `9876543212` — Srinivasulu Reddy (recent booking -> blocked by 15-day rule)
  - `9876543213` — Venkateswara Swamy (booked 25 days ago -> allowed)
  - `9876543214` — Padmavathi Goli (`INACTIVE`)
  - `9876543215` — Shared household mobile (`FR-2026-0006` / `FR-2026-0007`, suffix `0006` or `0007`)
  - `9999999999` — Unregistered number

</details>

<sub>[↑ Back to top](#ai-powered-farmer-fertilizer-telephone-booking-system-hackathon-demo)</sub>

## Running Tests

<details open>
<summary>PowerShell commands</summary>

```powershell
.\.venv\Scripts\python.exe -m pytest backend\app\tests -v
```

</details>

## Documentation

- [Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [Telephone Workflow](docs/telephone-workflow.md)
- [Windows 11 Environment Setup](docs/environment-setup.md)

<sub>[↑ Back to top](#ai-powered-farmer-fertilizer-telephone-booking-system-hackathon-demo)</sub>