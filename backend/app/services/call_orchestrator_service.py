from datetime import datetime, timezone
from typing import Any, Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppException, NotFoundError
from app.integrations.elevenlabs.elevenlabs_client import ElevenLabsClient
from app.models.bookings import CallSession
from app.models.fertilizer import FertilizerProduct
from app.models.registry import RegistryFarmer
from app.schemas.bookings import BookingCreateRequest, BookingValidateRequest
from app.schemas.telephony import CallSessionStateResponse
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.crop_declaration_service import CropDeclarationService
from app.services.eligibility_service import FertilizerEligibilityService
from app.services.registry_service import RegistryService
from app.services.restriction_service import BookingRestrictionService


class CallOrchestratorService:
    """Unified IVR & Voice Agent state machine used identically by Demo Simulator and Exotel."""

    LANGUAGE_MAP = {"1": "te", "2": "en", "3": "hi"}
    MAX_OTP_ATTEMPTS = 3
    FERTILIZER_LABELS = {
        "UREA": {"en": "Urea", "te": "యూరియా", "hi": "यूरिया"},
        "DAP": {"en": "DAP", "te": "డీఏపీ", "hi": "डी.ए.पी"},
        "MOP": {"en": "MOP Potash", "te": "ఎంఓపీ పొటాష్", "hi": "एम.ओ.पी पोटाश"},
    }

    def __init__(self) -> None:
        self.registry_service = RegistryService()
        self.auth_service = AuthService()
        self.crop_service = CropDeclarationService()
        self.eligibility_service = FertilizerEligibilityService()
        self.restriction_service = BookingRestrictionService()
        self.booking_service = BookingService()
        self.voice_client = ElevenLabsClient()

    def _localized_crop_name(self, crop: Any, language: str) -> str:
        if language == "te":
            return crop.name_te or crop.name_en
        if language == "hi":
            return crop.name_hi or crop.name_en
        return crop.name_en

    def _localized_fertilizer_name(self, product: FertilizerProduct, language: str) -> str:
        labels = self.FERTILIZER_LABELS.get((product.code or "").upper())
        if labels and language in labels:
            return labels[language]
        return product.name

    def _append_transcript(
        self,
        session: CallSession,
        speaker: str,
        text: str,
        digits: Optional[str] = None,
    ) -> None:
        transcript = list(session.transcript_json or [])
        transcript.append(
            {
                "speaker": speaker,
                "text": text,
                "digits": digits,
                "state": session.state,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        )
        session.transcript_json = transcript

    def _build_response(
        self,
        session: CallSession,
        prompt_text: str,
        dev_otp_hint: Optional[str] = None,
        synthesize_audio: bool = True,
    ) -> CallSessionStateResponse:
        if synthesize_audio:
            voice = self.voice_client.synthesize_speech(prompt_text, session.language)
            voice_mode = voice.mode
            audio_base64 = voice.audio_base64
        else:
            voice_mode = "mock"
            audio_base64 = None
        return CallSessionStateResponse(
            id=session.id,
            call_sid=session.call_sid,
            channel=session.channel,
            caller_mobile=session.caller_mobile,
            language=session.language,
            state=session.state,
            status=session.status,
            prompt_text=prompt_text,
            voice_mode=voice_mode,
            audio_base64=audio_base64,
            otp_verified=session.otp_verified,
            otp_attempts=session.otp_attempts,
            dev_otp_hint=dev_otp_hint or (session.context_json or {}).get("dev_otp_hint"),
            authenticated_farmer_id=session.authenticated_farmer_id,
            selected_land_id=session.selected_land_id,
            selected_crop_id=session.selected_crop_id,
            selected_fertilizer_id=session.selected_fertilizer_id,
            requested_quantity=session.requested_quantity,
            assigned_dealer_id=session.assigned_dealer_id,
            booking_id=session.booking_id,
            context_json=session.context_json or {},
            transcript_json=session.transcript_json or [],
            started_at=session.started_at,
            ended_at=session.ended_at,
        )

    def start_call(
        self,
        db: Session,
        caller_mobile: Optional[str],
        channel: str = "SIMULATOR",
        call_sid: Optional[str] = None,
    ) -> CallSessionStateResponse:
        sid = call_sid or f"{channel[:3]}-{uuid.uuid4().hex[:10].upper()}"
        existing = db.scalar(select(CallSession).where(CallSession.call_sid == sid))
        if existing:
            last_agent = next(
                (t["text"] for t in reversed(existing.transcript_json or []) if t["speaker"] == "AGENT"),
                self.voice_client.get_prompt("call_resumed", existing.language),
            )
            return self._build_response(existing, last_agent)

        session = CallSession(
            call_sid=sid,
            channel=channel,
            caller_mobile=caller_mobile,
            language="en",
            state="LANGUAGE_SELECTION",
            status="ACTIVE",
            context_json={},
            transcript_json=[],
        )
        prompt = self.voice_client.get_prompt("welcome_language", "en")
        self._append_transcript(session, "AGENT", prompt)
        db.add(session)
        db.commit()
        db.refresh(session)
        return self._build_response(session, prompt)

    def get_call_state(
        self, db: Session, call_id: int, synthesize_audio: bool = True
    ) -> CallSessionStateResponse:
        session = db.get(CallSession, call_id)
        if not session:
            raise NotFoundError("Call session not found", error_code="CALL_SESSION_NOT_FOUND")
        last_agent = next(
            (t["text"] for t in reversed(session.transcript_json or []) if t["speaker"] == "AGENT"),
            "",
        )
        return self._build_response(session, last_agent, synthesize_audio=synthesize_audio)

    def get_call_by_sid(self, db: Session, call_sid: str) -> Optional[CallSession]:
        return db.scalar(select(CallSession).where(CallSession.call_sid == call_sid))

    def end_call(self, db: Session, call_id: int) -> CallSessionStateResponse:
        session = db.get(CallSession, call_id)
        if not session:
            raise NotFoundError("Call session not found", error_code="CALL_SESSION_NOT_FOUND")
        if session.status == "ACTIVE":
            session.status = "COMPLETED" if session.booking_id else "FAILED"
            session.state = "CALL_ENDED"
            session.ended_at = datetime.now(timezone.utc)
            prompt = self.voice_client.get_prompt("call_ended", session.language)
            self._append_transcript(session, "AGENT", prompt)
            db.add(session)
            db.commit()
            db.refresh(session)
        return self.get_call_state(db, call_id)

    def handle_dtmf_input(
        self, db: Session, call_id: int, raw_digits: str
    ) -> CallSessionStateResponse:
        session = db.get(CallSession, call_id)
        if not session:
            raise NotFoundError("Call session not found", error_code="CALL_SESSION_NOT_FOUND")
        if session.status != "ACTIVE":
            return self.get_call_state(db, call_id)

        digits = raw_digits.strip().rstrip("#")
        self._append_transcript(session, "FARMER", f"Pressed {raw_digits}", digits=digits)

        state = session.state
        if state == "LANGUAGE_SELECTION":
            prompt = self._handle_language_selection(db, session, digits)
        elif state == "MANUAL_MOBILE_INPUT":
            session.caller_mobile = digits
            prompt = self._perform_mobile_lookup(db, session)
        elif state == "SELECT_FARMER_RECORD":
            prompt = self._perform_mobile_lookup(db, session, farmer_registration_id=digits)
        elif state == "OTP_VERIFICATION":
            prompt = self._handle_otp_verification(db, session, digits)
        elif state == "LAND_SELECTION":
            prompt = self._handle_land_selection(db, session, digits)
        elif state == "CROP_CONFIRM_OR_CORRECT":
            prompt = self._handle_crop_confirm_or_correct(db, session, digits)
        elif state in ("CROP_DECLARATION", "CROP_CORRECTION"):
            prompt = self._handle_crop_selection(
                db, session, digits, is_correction=(state == "CROP_CORRECTION")
            )
        elif state == "FERTILIZER_SELECTION":
            prompt = self._handle_fertilizer_selection(db, session, digits)
        elif state == "QUANTITY_INPUT":
            prompt = self._handle_quantity_input(db, session, digits)
        elif state == "BOOKING_CONFIRMATION":
            prompt = self._handle_booking_confirmation(db, session, digits)
        else:
            prompt = self.voice_client.get_prompt("call_already_ended", session.language)

        self._append_transcript(session, "AGENT", prompt)
        db.add(session)
        db.commit()
        db.refresh(session)
        return self._build_response(session, prompt)

    def _handle_language_selection(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        if digits not in self.LANGUAGE_MAP:
            return self.voice_client.get_prompt("welcome_language", "en")
        session.language = self.LANGUAGE_MAP[digits]
        return self._perform_mobile_lookup(db, session)

    def _perform_mobile_lookup(
        self,
        db: Session,
        session: CallSession,
        farmer_registration_id: Optional[str] = None,
    ) -> str:
        lookup = self.registry_service.lookup_mobile(
            db,
            session.caller_mobile,
            farmer_registration_id=farmer_registration_id,
        )
        if lookup.status == "MISSING_NUMBER":
            session.state = "MANUAL_MOBILE_INPUT"
            return self.voice_client.get_prompt("ask_mobile", session.language)

        if lookup.status == "FOUND_MULTIPLE":
            session.state = "SELECT_FARMER_RECORD"
            return self.voice_client.get_prompt("ask_reg_id", session.language)

        if lookup.status == "NOT_FOUND":
            session.state = "CALL_ENDED"
            session.status = "REJECTED"
            session.ended_at = datetime.now(timezone.utc)
            return self.voice_client.get_prompt("unregistered", session.language)

        if lookup.status == "INACTIVE":
            session.state = "CALL_ENDED"
            session.status = "REJECTED"
            session.ended_at = datetime.now(timezone.utc)
            return self.voice_client.get_prompt("inactive", session.language)

        farmer = db.get(RegistryFarmer, lookup.farmer.id)  # type: ignore[union-attr]
        ctx = dict(session.context_json or {})
        ctx["pending_farmer_id"] = farmer.id
        ctx["farmer_name"] = farmer.full_name
        ctx["farmer_registration_id"] = farmer.farmer_registration_id
        session.context_json = ctx

        otp_resp = self.auth_service.send_farmer_otp(db, farmer, call_session=session)
        ctx = dict(session.context_json or {})
        ctx["dev_otp_hint"] = otp_resp.dev_otp
        ctx["otp_attempts"] = session.otp_attempts
        ctx["otp_attempts_remaining"] = max(0, self.MAX_OTP_ATTEMPTS - session.otp_attempts)
        session.context_json = ctx
        session.state = "OTP_VERIFICATION"

        base_prompt = self.voice_client.get_prompt("ask_otp", session.language)
        if otp_resp.dev_otp:
            return self.voice_client.get_prompt(
                "ask_otp_dev_hint",
                session.language,
                base_prompt=base_prompt,
                otp=otp_resp.dev_otp,
            )
        return base_prompt

    def _handle_otp_verification(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        ctx = dict(session.context_json or {})
        pending_farmer_id = ctx.get("pending_farmer_id")
        if not pending_farmer_id:
            session.state = "CALL_ENDED"
            session.status = "FAILED"
            session.ended_at = datetime.now(timezone.utc)
            return self.voice_client.get_prompt("verification_missing", session.language)

        result = self.auth_service.verify_farmer_otp(
            db, farmer_id=pending_farmer_id, otp=digits, call_session_id=session.id
        )
        ctx = dict(session.context_json or {})
        remaining_attempts = max(0, self.MAX_OTP_ATTEMPTS - result.attempts_used)
        ctx["otp_attempts"] = result.attempts_used
        ctx["otp_attempts_remaining"] = remaining_attempts
        session.context_json = ctx

        if not result.verified:
            if result.attempts_used >= self.MAX_OTP_ATTEMPTS:
                session.state = "CALL_ENDED"
                session.status = "REJECTED"
                session.ended_at = datetime.now(timezone.utc)
                return self.voice_client.get_prompt("otp_locked", session.language)
            if remaining_attempts == 1:
                return self.voice_client.get_prompt("invalid_otp_remaining_one", session.language)
            return self.voice_client.get_prompt(
                "invalid_otp_remaining_many",
                session.language,
                remaining=remaining_attempts,
            )

        session.authenticated_farmer_id = pending_farmer_id
        session.otp_verified = True
        lands = self.registry_service.get_farmer_lands(db, pending_farmer_id)
        if not lands:
            session.state = "CALL_ENDED"
            session.status = "FAILED"
            session.ended_at = datetime.now(timezone.utc)
            return self.voice_client.get_prompt("no_lands", session.language)

        land_options = [
            {
                "option": idx + 1,
                "land_id": land.id,
                "survey_number": land.survey_number,
                "acreage": float(land.acreage),
                "village": land.village,
            }
            for idx, land in enumerate(lands)
        ]
        ctx["land_options"] = land_options
        session.context_json = ctx
        session.state = "LAND_SELECTION"

        options_text = " ".join(
            self.voice_client.get_prompt(
                "land_option",
                session.language,
                option=item["option"],
                survey_number=item["survey_number"],
                acreage=item["acreage"],
                village=item["village"],
            )
            for item in land_options
        )
        return self.voice_client.get_prompt(
            "land_selection_intro",
            session.language,
            farmer_name=ctx.get("farmer_name", ""),
            count=len(land_options),
            options_text=options_text,
        )

    def _handle_land_selection(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        ctx = dict(session.context_json or {})
        land_options: list[dict[str, Any]] = ctx.get("land_options", [])
        chosen = next((item for item in land_options if str(item["option"]) == digits), None)
        if not chosen:
            return self.voice_client.get_prompt("invalid_land", session.language)

        land = self.registry_service.get_land_parcel(
            db, chosen["land_id"], farmer_id=session.authenticated_farmer_id
        )
        session.selected_land_id = land.id
        ctx["selected_land"] = chosen
        season = self.crop_service.get_season(db)
        ctx["season_code"] = season.code
        ctx["season_id"] = season.id

        declaration = self.crop_service.get_declaration(
            db, session.authenticated_farmer_id, land.id, season.id  # type: ignore[arg-type]
        )
        if declaration:
            crop_name = self._localized_crop_name(declaration.crop, session.language)
            session.selected_crop_id = declaration.crop_id
            ctx["crop_name"] = crop_name
            ctx["crop_name_en"] = declaration.crop.name_en
            ctx["crop_declaration_id"] = declaration.id
            session.context_json = ctx
            session.state = "CROP_CONFIRM_OR_CORRECT"
            return self.voice_client.get_prompt(
                "crop_confirm", session.language, crop_name=crop_name
            )

        session.context_json = ctx
        session.state = "CROP_DECLARATION"
        return self._prompt_crop_menu(db, land.survey_number, session.language)

    def _prompt_crop_menu(
        self, db: Session, survey_number: str, language: str = "en"
    ) -> str:
        crops = self.crop_service.list_crops(db)
        menu = " ".join(
            self.voice_client.get_prompt(
                "crop_option",
                language,
                dtmf_option=c.dtmf_option,
                crop_name=self._localized_crop_name(c, language),
            )
            for c in crops
        )
        return self.voice_client.get_prompt(
            "ask_crop", language, survey_number=survey_number, menu=menu
        )

    def _handle_crop_confirm_or_correct(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        ctx = dict(session.context_json or {})
        if digits == "1":
            return self._transition_to_fertilizer_selection(db, session)
        if digits == "2":
            session.state = "CROP_CORRECTION"
            survey = ctx.get("selected_land", {}).get("survey_number", "")
            return self._prompt_crop_menu(db, survey, session.language)
        return self.voice_client.get_prompt("crop_confirm_invalid", session.language)

    def _handle_crop_selection(
        self,
        db: Session,
        session: CallSession,
        digits: str,
        is_correction: bool,
    ) -> str:
        try:
            option = int(digits)
        except ValueError:
            return self.voice_client.get_prompt("invalid_crop_digit", session.language)

        crop = self.crop_service.get_crop_by_dtmf(db, option)
        if not crop:
            return self.voice_client.get_prompt("invalid_crop_option", session.language)

        if is_correction:
            declaration = self.crop_service.correct_crop(
                db=db,
                farmer_id=session.authenticated_farmer_id,  # type: ignore[arg-type]
                land_parcel_id=session.selected_land_id,  # type: ignore[arg-type]
                crop_id=crop.id,
                call_session_id=session.id,
            )
        else:
            declaration = self.crop_service.declare_crop(
                db=db,
                farmer_id=session.authenticated_farmer_id,  # type: ignore[arg-type]
                land_parcel_id=session.selected_land_id,  # type: ignore[arg-type]
                crop_id=crop.id,
                call_session_id=session.id,
            )

        crop_name = self._localized_crop_name(crop, session.language)
        session.selected_crop_id = crop.id
        ctx = dict(session.context_json or {})
        ctx["crop_name"] = crop_name
        ctx["crop_name_en"] = crop.name_en
        ctx["crop_declaration_id"] = declaration.id
        session.context_json = ctx
        return self._transition_to_fertilizer_selection(db, session)

    def _transition_to_fertilizer_selection(
        self, db: Session, session: CallSession
    ) -> str:
        restriction = self.restriction_service.check_farmer_restriction(
            db, session.authenticated_farmer_id  # type: ignore[arg-type]
        )
        if restriction.restricted:
            session.state = "CALL_ENDED"
            session.status = "REJECTED"
            session.ended_at = datetime.now(timezone.utc)
            ctx = dict(session.context_json or {})
            ctx["restriction"] = {
                "active": True,
                "last_booking_date": restriction.last_qualifying_booking_date,
                "next_eligible_booking_date": restriction.next_eligible_booking_date,
            }
            session.context_json = ctx
            return self.voice_client.get_prompt(
                "booking_restricted",
                session.language,
                next_date=restriction.next_eligible_booking_date or "",
            )

        products = list(
            db.scalars(
                select(FertilizerProduct)
                .where(FertilizerProduct.is_active.is_(True))
                .order_by(FertilizerProduct.dtmf_option.asc())
            )
        )
        session.state = "FERTILIZER_SELECTION"
        menu = " ".join(
            self.voice_client.get_prompt(
                "fertilizer_option",
                session.language,
                dtmf_option=p.dtmf_option,
                fertilizer_name=self._localized_fertilizer_name(p, session.language),
            )
            for p in products
        )
        return self.voice_client.get_prompt(
            "ask_fertilizer",
            session.language,
            crop_name=(session.context_json or {}).get("crop_name", ""),
            menu=menu,
        )

    def _handle_fertilizer_selection(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        try:
            option = int(digits)
        except ValueError:
            return self.voice_client.get_prompt("invalid_fertilizer_digit", session.language)

        product = db.scalar(
            select(FertilizerProduct).where(
                FertilizerProduct.dtmf_option == option,
                FertilizerProduct.is_active.is_(True),
            )
        )
        if not product:
            return self.voice_client.get_prompt("invalid_fertilizer_option", session.language)

        try:
            calc = self.eligibility_service.calculate(
                db=db,
                farmer_id=session.authenticated_farmer_id,  # type: ignore[arg-type]
                land_parcel_id=session.selected_land_id,  # type: ignore[arg-type]
                fertilizer_id=product.id,
                crop_id=session.selected_crop_id,
                persist=True,
            )
        except AppException as exc:
            if exc.error_code == "ELIGIBILITY_POLICY_MISSING":
                return self.voice_client.get_prompt("eligibility_unavailable", session.language)
            return self.voice_client.get_prompt(
                "eligibility_error_fallback",
                session.language,
                error_message=exc.message,
            )

        fert_name = self._localized_fertilizer_name(product, session.language)
        session.selected_fertilizer_id = product.id
        session.eligibility_calculation_id = calc.id
        ctx = dict(session.context_json or {})
        ctx["fertilizer_name"] = fert_name
        ctx["fertilizer_name_en"] = product.name
        ctx["eligibility"] = {
            "eligible_bags": calc.eligible_bags,
            "confirmed_booked_bags": calc.confirmed_booked_bags,
            "remaining_bags": calc.remaining_bags,
            "policy_version": calc.policy_version,
        }
        session.context_json = ctx

        if calc.remaining_bags <= 0:
            return self.voice_client.get_prompt(
                "no_remaining_eligibility",
                session.language,
                fertilizer_name=fert_name,
                eligible_bags=calc.eligible_bags,
                confirmed_booked_bags=calc.confirmed_booked_bags,
            )

        session.state = "QUANTITY_INPUT"
        return self.voice_client.get_prompt(
            "ask_quantity",
            session.language,
            fertilizer_name=fert_name,
            eligible_bags=calc.eligible_bags,
            confirmed_booked_bags=calc.confirmed_booked_bags,
            remaining_bags=calc.remaining_bags,
        )

    def _handle_quantity_input(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        try:
            qty = int(digits)
        except ValueError:
            return self.voice_client.get_prompt("invalid_quantity", session.language)

        if qty <= 0:
            return self.voice_client.get_prompt("quantity_must_be_positive", session.language)

        validation = self.booking_service.validate_booking(
            db,
            BookingValidateRequest(
                farmer_id=session.authenticated_farmer_id,  # type: ignore[arg-type]
                land_parcel_id=session.selected_land_id,  # type: ignore[arg-type]
                fertilizer_id=session.selected_fertilizer_id,  # type: ignore[arg-type]
                quantity_bags=qty,
            ),
        )
        if not validation.valid:
            if validation.restriction_active:
                session.state = "CALL_ENDED"
                session.status = "REJECTED"
                session.ended_at = datetime.now(timezone.utc)
                return self.voice_client.get_prompt(
                    "booking_restricted",
                    session.language,
                    next_date=validation.next_eligible_booking_date or "",
                )
            if qty > validation.remaining_bags:
                return self.voice_client.get_prompt(
                    "exceeds_eligibility",
                    session.language,
                    requested=qty,
                    remaining=validation.remaining_bags,
                )
            if validation.assigned_dealer_id is None:
                return self.voice_client.get_prompt("no_suitable_dealer", session.language)
            return self.voice_client.get_prompt("booking_validation_failed", session.language)

        session.requested_quantity = qty
        session.assigned_dealer_id = validation.assigned_dealer_id
        session.eligibility_calculation_id = validation.eligibility_calculation_id
        ctx = dict(session.context_json or {})
        ctx["assigned_dealer_name"] = validation.assigned_dealer_name
        ctx["assigned_dealer_distance_km"] = validation.assigned_dealer_distance_km
        session.context_json = ctx
        session.state = "BOOKING_CONFIRMATION"

        confirm_prompt = self.voice_client.get_prompt("book_confirm_prompt", session.language)
        return self.voice_client.get_prompt(
            "booking_summary",
            session.language,
            quantity=qty,
            fertilizer_name=ctx.get("fertilizer_name", ""),
            survey_number=ctx.get("selected_land", {}).get("survey_number", ""),
            crop_name=ctx.get("crop_name", ""),
            dealer_name=validation.assigned_dealer_name or "",
            distance_km=validation.assigned_dealer_distance_km or 0,
            confirm_prompt=confirm_prompt,
        )

    def _handle_booking_confirmation(
        self, db: Session, session: CallSession, digits: str
    ) -> str:
        if digits == "2":
            session.state = "CALL_ENDED"
            session.status = "COMPLETED"
            session.ended_at = datetime.now(timezone.utc)
            return self.voice_client.get_prompt("booking_cancelled", session.language)

        if digits != "1":
            return self.voice_client.get_prompt("book_confirm_prompt", session.language)

        saved_transcript = list(session.transcript_json or [])
        try:
            booking = self.booking_service.create_booking(
                db,
                BookingCreateRequest(
                    farmer_id=session.authenticated_farmer_id,  # type: ignore[arg-type]
                    land_parcel_id=session.selected_land_id,  # type: ignore[arg-type]
                    fertilizer_id=session.selected_fertilizer_id,  # type: ignore[arg-type]
                    quantity_bags=session.requested_quantity,  # type: ignore[arg-type]
                    idempotency_key=f"call-{session.call_sid}-confirm",
                    call_session_id=session.id,
                    confirmed=True,
                ),
            )
        except AppException as exc:
            session.transcript_json = saved_transcript
            session.state = "CALL_ENDED"
            session.status = "FAILED"
            session.ended_at = datetime.now(timezone.utc)
            if exc.error_code == "BOOKING_RESTRICTED_15_DAYS":
                next_date = (exc.details or {}).get("next_eligible_booking_date", "")
                return self.voice_client.get_prompt(
                    "booking_restricted", session.language, next_date=next_date
                )
            if exc.error_code == "EXCEEDS_ELIGIBILITY":
                remaining = (exc.details or {}).get("remaining_bags", 0)
                return self.voice_client.get_prompt(
                    "exceeds_eligibility",
                    session.language,
                    requested=session.requested_quantity or 0,
                    remaining=remaining,
                )
            if exc.error_code in ("NO_SUITABLE_DEALER", "INSUFFICIENT_DEALER_STOCK"):
                return self.voice_client.get_prompt("no_suitable_dealer", session.language)
            return self.voice_client.get_prompt(
                "booking_failed", session.language, error_message=exc.message
            )

        session.booking_id = booking.id
        session.assigned_dealer_id = booking.dealer_id
        session.state = "CALL_COMPLETED"
        session.status = "COMPLETED"
        session.ended_at = datetime.now(timezone.utc)

        ctx = dict(session.context_json or {})
        ctx["booking_reference"] = booking.booking_reference
        ctx["assigned_dealer_name"] = booking.dealer.shop_name
        ctx["booked_quantity"] = booking.quantity_bags
        session.context_json = ctx

        return self.voice_client.get_prompt(
            "booking_final",
            session.language,
            booking_ref=booking.booking_reference,
            dealer_name=booking.dealer.shop_name,
            quantity=booking.quantity_bags,
        )
