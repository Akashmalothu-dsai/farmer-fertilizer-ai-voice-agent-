<div align="center">
  <img src="assets/byteforce-hero.svg" alt="AI-Powered Farmer Fertilizer Telephone Booking System" width="100%" />

  <h1>AI-Powered Farmer Fertilizer Telephone Booking System</h1>
  <p>
    <strong>Accessible voice-assisted IVR and DTMF keypad fertilizer reservation, crop-based quota verification, and dealer stock allocation.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Hackathon-VYUH%2011.0%20%7C%20Hack%20for%20Good-1B4332?style=flat-square" alt="VYUH 11.0 Hack for Good" />
    <img src="https://img.shields.io/badge/Team-ByteForce-5C8A3C?style=flat-square" alt="Team ByteForce" />
    <img src="https://img.shields.io/badge/Domain-Agriculture-2D6A4F?style=flat-square" alt="Domain: Agriculture" />
    <img src="https://img.shields.io/badge/Backend-FastAPI-1B4332?style=flat-square" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Database-PostgreSQL-3D5245?style=flat-square" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Voice%20AI-ElevenLabs-5C8A3C?style=flat-square" alt="ElevenLabs" />
  </p>
</div>

---

## Live Prototype

> **Deployment Status:** Active development — cloud deployment is currently in progress.
>
> **Live Demo URL:** `[LIVE_PROTOTYPE_URL_PLACEHOLDER]` *(To be updated upon deployment)*

---

## Table of Contents

- [Project Overview & Problem Statement](#project-overview--problem-statement)
- [Farmer Booking Journey](#farmer-booking-journey)
- [Core Features](#core-features)
  - [Farmer Telephone Interface](#farmer-telephone-interface)
  - [Admin & Operations Dashboard](#admin--operations-dashboard)
- [ElevenLabs Voice Integration (Live vs. Mock Mode)](#elevenlabs-voice-integration-live-vs-mock-mode)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Installation & Windows Setup](#installation--windows-setup)
- [Database Setup & Migrations](#database-setup--migrations)
- [Demo Accounts & Test Scenarios](#demo-accounts--test-scenarios)
- [Running Tests](#running-tests)
- [AI Tools & Transparency Disclosure](#ai-tools--transparency-disclosure)
- [Project Documentation & Security Notes](#project-documentation--security-notes)
- [Team ByteForce](#team-byteforce)

---

## Project Overview & Problem Statement

### The Challenge
During peak sowing seasons, smallholder farmers frequently face long queues at distribution centers, stock uncertainty, and complex smartphone-only booking portals. Many rural farmers rely on basic feature phones or prefer spoken guidance over text-heavy web forms, while agricultural administrators need reliable controls to prevent over-allocation and black-market hoarding.

### Our Solution
Built by **Team ByteForce** for **VYUH 11.0 (Hack for Good: Open Innovation Hackathon)**, the **AI-Powered Farmer Fertilizer Telephone Booking System** bridges accessibility and supply-chain governance through a familiar **telephone-style keypad (DTMF) and voice-guided interface**:

- **Zero-Barrier Access:** Farmers interact through numbered keypad prompts paired with clear spoken instructions, modeled on standard Interactive Voice Response (IVR) calls.
- **Policy-Backed Quota Verification:** Fertilizer eligibility is automatically calculated from declared crop types and cultivated land area before a reservation is confirmed.
- **Real-Time Dealer Allocation:** Confirmed orders lock stock at an assigned local dealer and generate a verifiable booking reference ID.

---

## Farmer Booking Journey

<p align="center">
  <img src="assets/booking-workflow.svg" alt="Farmer Fertilizer Booking Workflow" width="100%" />
</p>

1. **Call Initiation & OTP Authentication:** The farmer initiates a session via the telephone interface and verifies their registered mobile number using a one-time password (OTP).
2. **Land & Crop Declaration:** Voice prompts guide the farmer to select their active crop and declare cultivated acreage using keypad digits.
3. **Fertilizer Eligibility Check:** The backend eligibility engine evaluates crop-specific nutrient norms and existing seasonal bookings to determine maximum permitted bag quotas.
4. **Fertilizer & Quantity Selection:** The farmer chooses the required fertilizer (such as Urea, DAP, or NPK) and enters the desired quantity within their approved limit, hearing a spoken confirmation of their selection.
5. **Dealer Assignment & Stock Lock:** The allocator assigns an active dealer with available inventory and reserves the requested bags to prevent double-booking.
6. **Booking Confirmation:** The system issues a unique booking reference ID, reads out dealer collection details, and records the transaction for administrative tracking.

---

## Core Features

### Farmer Telephone Interface
- **Interactive Telephone Keypad UI:** Browser-based feature-phone dialer supporting DTMF digit inputs (`0–9`, `*`, `#`), call state indicators, and real-time prompt transcripts.
- **OTP Verification Flow:** Secures farmer sessions prior to accessing land records or creating reservations.
- **Crop & Acreage Declaration:** Step-by-step guided declaration supporting multi-crop seasonal profiles.
- **Automated Quota Enforcement:** Prevents requests exceeding crop-and-acreage entitlements or remaining seasonal allowances.
- **Instant Reference Generation:** Produces a unique booking reference upon stock lock for hassle-free pickup at the assigned dealer.

### Admin & Operations Dashboard
- **Inventory & Dealer Management:** Register authorized fertilizer dealers, monitor real-time bag availability, and update stock replenishments.
- **Booking & Fulfillment Oversight:** View all farmer reservations, verify booking IDs, and track fulfillment status (`CONFIRMED`, `FULFILLED`, `CANCELLED`).
- **Farmer & Quota Governance:** Inspect registered farmer land declarations, seasonal quota utilization, and eligibility rules.
- **Audit Visibility:** Review call session progression and administrative stock adjustments.

---

## ElevenLabs Voice Integration (Live vs. Mock Mode)

Voice prompts are decoupled behind a dedicated speech synthesis service so the platform operates reliably both with live cloud TTS credentials and in offline or local evaluation environments:

| Mode | Trigger Condition | Behavior |
| :--- | :--- | :--- |
| **Live Mode** | Valid `ELEVENLABS_API_KEY` configured in `.env` | Sends dynamic IVR prompt text to the **ElevenLabs Text-to-Speech API** to synthesize natural spoken audio for the farmer call session. |
| **Mock / Fallback Mode** | `ELEVENLABS_API_KEY` omitted, empty, or mock flag enabled | Uses deterministic local/simulated audio responses alongside on-screen call transcripts so judges and developers can test the full booking flow without external API billing or network dependency. |

> **Telephony Note:** The repository is structured with a modular telephony adapter boundary supporting local web-telephone simulation out of the box and optional **Exotel** webhook integration for live PSTN voice call routing.

---

## System Architecture

<p align="center">
  <img src="assets/system-architecture.svg" alt="System Architecture Diagram" width="100%" />
</p>

### Architectural Layers
1. **Client & Telephony Layer:**
   - **Farmer Telephone Interface:** Interactive keypad and voice playback client simulating an IVR phone call.
   - **Exotel Telephony Adapter *(Optional / Planned PSTN Bridge)*:** Webhook handler designed to normalize inbound PSTN call and DTMF events into the same IVR state machine.
   - **Admin Frontend:** Operational web interface for dealers, inventory, and booking oversight.
2. **FastAPI Application & Domain Layer:**
   - **API Routers & Pydantic Schemas:** Strict request/response validation for IVR steps, OTP verification, and admin endpoints.
   - **IVR State Machine:** Manages multi-turn call state transitions, input retries, and prompt selection.
   - **Eligibility & Dealer Allocation Services:** Encapsulates agricultural quota rules and transactional inventory locking.
3. **External AI & Persistence Layer:**
   - **ElevenLabs TTS Provider:** Generates voice prompts in Live Mode with automatic fallback in Mock Mode.
   - **PostgreSQL & SQLAlchemy / Alembic:** Relational persistence for farmers, land declarations, dealers, inventory ledgers, bookings, and audit logs.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend Framework** | Python 3.11+, FastAPI, Uvicorn, Pydantic |
| **Database & ORM** | PostgreSQL, SQLAlchemy, Alembic (schema migrations) |
| **Frontend Interfaces** | HTML5, CSS3, Vanilla JavaScript (Telephone Keypad UI & Admin Portal) |
| **Product Voice AI** | ElevenLabs Text-to-Speech API (with local Mock Mode fallback) |
| **Telephony Integration** | Built-in Web Telephone Simulator; Exotel webhook adapter architecture |
| **Testing & Tooling** | Pytest, HTTPX / FastAPI TestClient, Git |

---

## Installation & Windows Setup

Follow these steps to run the project locally on **Windows (PowerShell or Command Prompt)**:

### 1. Prerequisites
- **Python 3.11+** installed and added to `PATH`
- **PostgreSQL 14+** running locally (or accessible via connection URI)
- **Git** for cloning the repository

### 2. Clone the Repository
```powershell
git clone https://github.com/gokulsanjayreddy/farmer-fertilizer-ai-voice-agent-.git
cd farmer-fertilizer-ai-voice-agent-
```

### 3. Create & Activate a Virtual Environment (Windows)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
*(If using Command Prompt `cmd.exe`, run `.\.venv\Scriptsctivate.bat` instead.)*

### 4. Install Dependencies
```powershell
pip install --upgrade pip
pip install -r requirements.txt
```

### 5. Configure Environment Variables
Copy the example environment file (or create `.env` in the project root) and update the values for your local PostgreSQL instance:

```powershell
copy .env.example .env
```

Example `.env` configuration:
```env
APP_ENV=development
DATABASE_URL=postgresql+psycopg2://postgres:your_password@localhost:5432/fertilizer_ivr
SECRET_KEY=change-this-to-a-secure-random-string

# ElevenLabs Configuration (leave blank to run in Mock/Fallback Mode)
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM

# Optional Exotel PSTN Webhook Credentials
EXOTEL_SID=
EXOTEL_TOKEN=
```

### 6. Start the Application Server
```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Once running, open your browser to:
- **Farmer Telephone Interface & Portal:** `http://127.0.0.1:8000`
- **Interactive OpenAPI / Swagger Docs:** `http://127.0.0.1:8000/docs`

---

## Database Setup & Migrations

### 1. Create the PostgreSQL Database
Using `psql` or pgAdmin, create the target database:
```sql
CREATE DATABASE fertilizer_ivr;
```

### 2. Apply Alembic Migrations
Run all pending schema migrations to create tables for farmers, land declarations, dealers, inventory, bookings, and call sessions:
```powershell
alembic upgrade head
```

### 3. Seed Initial Reference Data *(if seed script is included in repository)*
```powershell
python -m scripts.seed
```
*(Verify the exact script module path in your local `scripts/` or `app/` directory if seeding sample dealers and crop rules.)*

---

## Demo Accounts & Test Scenarios

> **Note:** Check the repository's `.env.example`, `scripts/`, or `docs/` files for any pre-configured local seed credentials. Do not use development OTP bypasses or default credentials in production.

### Recommended End-to-End Evaluation Scenarios
1. **Standard Eligible Booking (Happy Path):**
   - Start a call session on the telephone keypad UI using a registered farmer phone number.
   - Complete OTP verification, declare an active crop and land area (e.g., `2` acres), select **Urea**, and request a quantity within the calculated quota.
   - Confirm that a booking reference ID is generated and the assigned dealer's stock count decreases accordingly in the Admin Dashboard.
2. **Quota Over-Limit Validation:**
   - Attempt to book more fertilizer bags than permitted for the declared acreage.
   - Verify that the eligibility engine rejects the excess quantity and prompts the farmer to enter a valid amount within their entitlement.
3. **Dealer Stock Allocation & Admin Fulfillment:**
   - Log into the Admin Dashboard, locate the newly generated booking reference ID, inspect the locked dealer inventory, and mark the order as fulfilled.

---

## Running Tests

Execute the automated test suite using `pytest`:

```powershell
pytest -v
```

To run specific test modules (for example, eligibility rules or IVR flow tests):
```powershell
pytest tests/ -v
```

---

## AI Tools & Transparency Disclosure

In accordance with hackathon transparency standards, we distinguish between **AI models integrated into the running software product** and **AI developer tools used by the team during engineering**:

### 1. Product AI Integration (Runtime System)
- **ElevenLabs:** Integrated into the application backend to synthesize spoken voice prompts for the farmer telephone IVR experience (with an automatic mock/fallback mode for offline testing).

### 2. Development & Engineering Tools (Build-Time Assistance)
- **DeepSeek:** Used during development for code ideation, refactoring assistance, and debugging support.
- **Google Antigravity:** Used as an AI-assisted development environment for rapid prototyping and workspace iteration.
- **ChatGPT:** Used for architectural brainstorming, test case drafting, and documentation review.

---

## Project Documentation & Security Notes

### Implementation Status Summary
- **Implemented:** Telephone keypad & voice-guided booking workflow, OTP verification flow, crop/acreage eligibility rules, dealer assignment and inventory locking, admin operations portal, PostgreSQL/Alembic persistence, and ElevenLabs Live/Mock speech integration.
- **Optional / In Progress:** Live PSTN carrier routing via Exotel webhooks and public cloud hosting deployment (tracked under the Live Prototype placeholder above).

### Security & Operational Notes
- **Secrets Management:** Never commit `.env` files, `ELEVENLABS_API_KEY`, database passwords, or `SECRET_KEY` values to version control.
- **OTP & Authentication Hardening:** Development/demo OTP modes are intended strictly for local evaluation. Production deployments require SMS gateway integration, rate limiting, and short-lived hashed OTPs.
- **Transactional Integrity:** Fertilizer stock deductions and booking confirmations execute within database transactions to prevent race conditions and negative dealer inventory.

---

## Team ByteForce

Developed for **VYUH 11.0 — Hack for Good: Open Innovation Hackathon** (Domain: **Agriculture**).

| Team Member | Role & Focus | LinkedIn |
| :--- | :--- | :--- |
| **Akash Malothu** | Backend Architecture, IVR Workflow & Database Design | [linkedin.com/in/malothu-akash-85b29836b](https://www.linkedin.com/in/malothu-akash-85b29836b/) |
| **Gokul Sanjay** | Full-Stack Integration, AI Voice Pipeline & System Engineering | [linkedin.com/in/gokulsanjayreddychatrala](https://www.linkedin.com/in/gokulsanjayreddychatrala/) |
