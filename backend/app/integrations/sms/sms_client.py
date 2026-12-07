import uuid
from dataclasses import dataclass
from typing import Optional

import httpx

from app.core.config import get_settings
from app.core.logging import logger


@dataclass
class SmsSendResult:
    success: bool
    mode: str
    provider_message_id: Optional[str] = None
    error: Optional[str] = None
    raw_payload: Optional[dict] = None


class SmsClient:
    """SMS delivery adapter supporting mock outbox and Exotel SMS API."""

    def send_sms(self, to_mobile: str, body: str) -> SmsSendResult:
        settings = get_settings()
        if settings.effective_sms_mode == "exotel":
            return self._send_exotel_sms(to_mobile=to_mobile, body=body)

        msg_id = f"MOCK-SMS-{uuid.uuid4().hex[:10].upper()}"
        logger.info("MOCK SMS -> %s | id=%s | %s", to_mobile, msg_id, body.replace("\n", " "))
        return SmsSendResult(
            success=True,
            mode="mock",
            provider_message_id=msg_id,
            raw_payload={"to": to_mobile, "body": body, "mock_id": msg_id},
        )

    def _send_exotel_sms(self, to_mobile: str, body: str) -> SmsSendResult:
        settings = get_settings()
        url = (
            f"https://{settings.EXOTEL_SUBDOMAIN}/v1/Accounts/"
            f"{settings.EXOTEL_ACCOUNT_SID}/Sms/send.json"
        )
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(
                    url,
                    auth=(settings.EXOTEL_API_KEY, settings.EXOTEL_API_TOKEN),
                    data={
                        "From": settings.EXOTEL_CALLER_ID,
                        "To": to_mobile,
                        "Body": body,
                    },
                )
            if resp.status_code >= 400:
                return SmsSendResult(
                    success=False,
                    mode="exotel",
                    error=f"Exotel SMS HTTP {resp.status_code}: {resp.text[:200]}",
                )
            data = resp.json()
            sid = data.get("SMSMessage", {}).get("Sid")
            return SmsSendResult(
                success=True,
                mode="exotel",
                provider_message_id=sid,
                raw_payload=data,
            )
        except Exception as exc:
            logger.exception("Exotel SMS delivery failed for %s", to_mobile)
            return SmsSendResult(success=False, mode="exotel", error=str(exc))
