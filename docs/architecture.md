# System Architecture — AI-Powered Farmer Fertilizer Telephone Booking System

## Overview
A modular monolithic FastAPI + PostgreSQL + React/TypeScript application demonstrating end-to-end fertilizer booking over telephone (DTMF + voice prompts) with full local hackathon demo support and optional real Exotel + ElevenLabs adapters.

## Core Design Principles
1. **Single Authoritative Business Layer**: Both the browser Telephone Simulator (`/api/v1/demo/...`) and real Exotel telephony webhooks/WebSocket (`/api/v1/telephony/...`) invoke the exact same `CallOrchestratorService` and backend domain services.
2. **Backend-as-Source-of-Truth**: Voice/AI layers (ElevenLabs or Mock Voice) never compute fertilizer eligibility, never invent farmer/land/dealer/booking records, and never bypass OTP or the 15-day booking restriction.
3. **Mode-Driven Provider Adapters**:
   - `TELEPHONY_MODE`: `mock` (default) or `exotel`
   - `VOICE_MODE`: `mock` (default) or `elevenlabs`
   - `SMS_MODE`: `mock` (default, stores in `notification_outbox`) or `exotel`
   - `OTP_MODE`: `mock` (default, fixed `123456` only when `APP_ENV=development` and `OTP_MODE=mock`) or `live`
   - Missing external credentials automatically fall back to local mock adapters without blocking startup.
4. **Transactional Integrity**: PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) on farmer eligibility and dealer inventory guarantees concurrent bookings cannot oversell stock or exceed remaining eligibility.

## Architecture Diagram
```
[Farmer Phone / Browser Simulator]
        |                 |
  (Exotel Webhook/WS)   (Demo REST API)
        \                 /
         v               v
   [FastAPI API Routes (Thin)]
                 |
                 v
     [CallOrchestratorService]
   /      |       |       |      \
  v       v       v       v       v
Registry Auth   Crop   Eligib.  Dealer   Booking   Notification
Service  Svc    Svc    & 15d    Assign   Service     Service
  |       |       |     Svc       Svc       |           |
  +-------+-------+-------+--------+--------+-----------+
                          |
                          v
           [PostgreSQL 16+ (SQLAlchemy 2 + Alembic)]
```

## Exotel + ElevenLabs Integration Notes
- **Exotel Webhooks & Voicebot**: Supports standard Exotel HTTP callbacks (`CallSid`, `From`, `To`, `Digits`) and Exotel Voicebot bidirectional WebSocket (`connected`, `start`, `media`, `dtmf`, `stop` JSON frames with 16-bit mono PCM audio).
- **ElevenLabs**: Uses ElevenLabs Text-to-Speech API (`/v1/text-to-speech/{voice_id}`, `eleven_multilingual_v2`) for natural Telugu/Hindi/English prompts and provides the configuration/webhook contract for ElevenLabs Conversational AI Exotel WebSocket (`wss://api.in.residency.elevenlabs.io/v1/convai/conversation/exotel`) where the backend remains strictly authoritative.
