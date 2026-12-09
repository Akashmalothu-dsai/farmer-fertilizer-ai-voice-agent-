from dataclasses import dataclass
from html import escape
from typing import Any, Optional
import uuid

import httpx

from app.core.config import get_settings
from app.core.logging import logger


@dataclass
class ExotelCallEvent:
    call_sid: str
    caller_mobile: Optional[str]
    called_number: Optional[str]
    digits: Optional[str]
    event_type: str
    raw_payload: dict[str, Any]


class ExotelClient:
    """Exotel telephony adapter for HTTP webhooks, ExoML responses, Connect API, and Voicebot WS."""

    def parse_webhook(self, payload: dict[str, Any]) -> ExotelCallEvent:
        call_sid = str(
            payload.get("CallSid")
            or payload.get("call_sid")
            or f"EXO-{uuid.uuid4().hex[:12].upper()}"
        )
        caller_mobile = payload.get("From") or payload.get("CallFrom") or payload.get("caller_mobile")
        called_number = payload.get("To") or payload.get("CallTo") or payload.get("called_number")
        digits = payload.get("digits") or payload.get("Digits")
        if digits is not None:
            digits = str(digits).strip('"').strip()
        event_type = str(
            payload.get("Status") or payload.get("EventType") or payload.get("event") or "incoming"
        ).lower()
        return ExotelCallEvent(
            call_sid=call_sid,
            caller_mobile=caller_mobile,
            called_number=called_number,
            digits=digits,
            event_type=event_type,
            raw_payload=payload,
        )

    def build_gather_exoml(
        self,
        prompt_text: str,
        action_url: str,
        num_digits: int = 1,
        finish_on_key: str = "#",
    ) -> str:
        safe_prompt = escape(prompt_text)
        safe_action = escape(action_url)
        return (
            '<?xml version="1.0" encoding="UTF-8"?>'
            "<Response>"
            f'<Gather action="{safe_action}" method="POST" numDigits="{num_digits}" finishOnKey="{escape(finish_on_key)}" timeout="10">'
            f"<Say>{safe_prompt}</Say>"
            "</Gather>"
            "</Response>"
        )

    def build_hangup_exoml(self, prompt_text: str) -> str:
        safe_prompt = escape(prompt_text)
        return (
            '<?xml version="1.0" encoding="UTF-8"?>'
            "<Response>"
            f"<Say>{safe_prompt}</Say>"
            "<Hangup/>"
            "</Response>"
        )

    def initiate_voicebot_call(self, to_mobile: str, stream_wss_url: str) -> dict[str, Any]:
        settings = get_settings()
        if settings.effective_telephony_mode != "exotel":
            return {
                "mode": "mock",
                "call_sid": f"MOCK-EXO-{uuid.uuid4().hex[:10].upper()}",
                "to": to_mobile,
                "stream_url": stream_wss_url,
                "status": "simulated",
            }
        url = (
            f"https://{settings.EXOTEL_SUBDOMAIN}/v1/Accounts/"
            f"{settings.EXOTEL_ACCOUNT_SID}/Calls/connect.json"
        )
        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    url,
                    auth=(settings.EXOTEL_API_KEY, settings.EXOTEL_API_TOKEN),
                    data={
                        "From": to_mobile,
                        "CallerId": settings.EXOTEL_CALLER_ID,
                        "StreamUrl": stream_wss_url,
                        "StreamType": "bidirectional",
                    },
                )
            return {
                "mode": "exotel",
                "status_code": resp.status_code,
                "response": resp.json() if resp.headers.get("content-type", "").startswith("application/json") else resp.text,
            }
        except Exception as exc:
            logger.exception("Exotel Connect call failed")
            return {"mode": "exotel", "error": str(exc)}
