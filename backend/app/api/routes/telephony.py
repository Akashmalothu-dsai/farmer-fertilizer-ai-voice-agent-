import json
from typing import Any, Literal

from fastapi import APIRouter, Depends, Request, Response, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import SessionLocal, get_db
from app.integrations.elevenlabs.elevenlabs_client import ElevenLabsClient
from app.integrations.exotel.exotel_client import ExotelClient
from app.services.call_orchestrator_service import CallOrchestratorService

router = APIRouter(prefix="/telephony", tags=["Telephony (Exotel & ElevenLabs)"])
exotel_client = ExotelClient()
elevenlabs_client = ElevenLabsClient()
orchestrator = CallOrchestratorService()


async def _extract_payload(request: Request) -> dict[str, Any]:
    content_type = request.headers.get("content-type", "")
    if "application/json" in content_type:
        body = await request.body()
        return json.loads(body) if body else {}
    if "form" in content_type:
        form = await request.form()
        return dict(form)
    return dict(request.query_params)


def _format_telephony_response(
    request: Request, call_state: Any, return_exoml: bool
):
    if return_exoml:
        dtmf_url = str(request.url_for("exotel_dtmf"))
        if call_state.state in ("CALL_ENDED", "CALL_COMPLETED"):
            xml = exotel_client.build_hangup_exoml(call_state.prompt_text)
        else:
            digit_limits = {
                "OTP_VERIFICATION": 6,
                "MANUAL_MOBILE_INPUT": 10,
                "SELECT_FARMER_RECORD": 6,
                "QUANTITY_INPUT": 3,
            }
            num_digits = digit_limits.get(call_state.state, 1)
            xml = exotel_client.build_gather_exoml(
                prompt_text=call_state.prompt_text,
                action_url=dtmf_url,
                num_digits=num_digits,
            )
        return Response(content=xml, media_type="application/xml")
    return call_state


@router.post("/incoming")
async def exotel_incoming(request: Request, db: Session = Depends(get_db)):
    payload = await _extract_payload(request)
    event = exotel_client.parse_webhook(payload)
    state = orchestrator.start_call(
        db=db,
        caller_mobile=event.caller_mobile,
        channel="EXOTEL",
        call_sid=event.call_sid,
    )
    want_xml = "application/xml" in request.headers.get("accept", "")
    return _format_telephony_response(request, state, want_xml)


@router.post("/dtmf", name="exotel_dtmf")
async def exotel_dtmf(request: Request, db: Session = Depends(get_db)):
    payload = await _extract_payload(request)
    event = exotel_client.parse_webhook(payload)
    session = orchestrator.get_call_by_sid(db, event.call_sid)
    if not session:
        state = orchestrator.start_call(
            db=db,
            caller_mobile=event.caller_mobile,
            channel="EXOTEL",
            call_sid=event.call_sid,
        )
        session_id = state.id
    else:
        session_id = session.id

    if event.digits:
        state = orchestrator.handle_dtmf_input(db, session_id, event.digits)
    else:
        state = orchestrator.get_call_state(db, session_id)

    want_xml = "application/xml" in request.headers.get("accept", "")
    return _format_telephony_response(request, state, want_xml)


@router.post("/events")
async def exotel_events(request: Request, db: Session = Depends(get_db)):
    payload = await _extract_payload(request)
    event = exotel_client.parse_webhook(payload)
    session = orchestrator.get_call_by_sid(db, event.call_sid)
    if session and event.event_type in ("completed", "failed", "busy", "no-answer", "hangup"):
        return orchestrator.end_call(db, session.id)
    if not session:
        return orchestrator.start_call(
            db=db,
            caller_mobile=event.caller_mobile,
            channel="EXOTEL",
            call_sid=event.call_sid,
        )
    return orchestrator.get_call_state(db, session.id)


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    language: Literal["te", "en", "hi"] = "en"


class TTSResponse(BaseModel):
    voice_mode: str
    language: str
    audio_base64: str | None = None
    content_type: str = "audio/mpeg"


@router.post("/tts", response_model=TTSResponse)
def synthesize_prompt_tts(payload: TTSRequest):
    """Synthesize multilingual prompt audio via ElevenLabs (with mock fallback)."""
    result = elevenlabs_client.synthesize_speech(payload.text, language=payload.language)
    return TTSResponse(
        voice_mode=result.mode,
        language=result.language,
        audio_base64=result.audio_base64,
        content_type=result.content_type,
    )


@router.get("/elevenlabs-config")
def get_elevenlabs_config(request: Request):
    base_url = str(request.base_url).rstrip("/")
    settings = get_settings()
    return {
        "telephony_mode": settings.effective_telephony_mode,
        "voice_mode": settings.effective_voice_mode,
        "elevenlabs": elevenlabs_client.get_exotel_convai_config(base_url),
    }


@router.websocket("/ws/voicebot")
async def exotel_voicebot_ws(websocket: WebSocket):
    """Exotel Voicebot bidirectional WebSocket proof-of-concept.

    Accepts Exotel JSON stream frames (`connected`, `start`, `media`, `dtmf`, `stop`),
    forwards DTMF inputs to CallOrchestratorService, and replies with TTS/prompt frames.
    """
    await websocket.accept()
    call_session_id: int | None = None
    db = SessionLocal()
    try:
        while True:
            raw = await websocket.receive_text()
            frame = json.loads(raw)
            event = frame.get("event")

            if event == "start":
                start_meta = frame.get("start", {})
                call_sid = start_meta.get("call_sid") or frame.get("stream_sid")
                caller = start_meta.get("from")
                state = orchestrator.start_call(
                    db=db,
                    caller_mobile=caller,
                    channel="EXOTEL",
                    call_sid=call_sid,
                )
                call_session_id = state.id
                await websocket.send_json(
                    {
                        "event": "prompt",
                        "call_sid": state.call_sid,
                        "language": state.language,
                        "state": state.state,
                        "status": state.status,
                        "text": state.prompt_text,
                        "audio_base64": state.audio_base64,
                    }
                )
            elif event == "dtmf" and call_session_id is not None:
                digit = (frame.get("dtmf") or {}).get("digit") or frame.get("digit")
                if digit:
                    state = orchestrator.handle_dtmf_input(db, call_session_id, str(digit))
                    await websocket.send_json(
                        {
                            "event": "prompt",
                            "call_sid": state.call_sid,
                            "language": state.language,
                            "state": state.state,
                            "status": state.status,
                            "text": state.prompt_text,
                            "audio_base64": state.audio_base64,
                        }
                    )
                    if state.state in ("CALL_ENDED", "CALL_COMPLETED"):
                        break
            elif event == "stop":
                if call_session_id is not None:
                    orchestrator.end_call(db, call_session_id)
                break
    except WebSocketDisconnect:
        if call_session_id is not None:
            orchestrator.end_call(db, call_session_id)
    finally:
        db.close()
