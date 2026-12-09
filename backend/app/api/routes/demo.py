from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.bookings import CallSession
from app.schemas.telephony import (
    CallSessionStateResponse,
    DemoCallInputRequest,
    DemoCallStartRequest,
)
from app.services.call_orchestrator_service import CallOrchestratorService

router = APIRouter(prefix="/demo/calls", tags=["Demo Telephone Simulator"])
orchestrator = CallOrchestratorService()


@router.post("/start", response_model=CallSessionStateResponse)
def start_demo_call(
    payload: DemoCallStartRequest = DemoCallStartRequest(),
    db: Session = Depends(get_db),
):
    return orchestrator.start_call(
        db=db, caller_mobile=payload.caller_mobile, channel="SIMULATOR"
    )


@router.post("/{call_id}/input", response_model=CallSessionStateResponse)
def submit_demo_dtmf(
    call_id: int,
    payload: DemoCallInputRequest,
    db: Session = Depends(get_db),
):
    return orchestrator.handle_dtmf_input(
        db=db, call_id=call_id, raw_digits=payload.digits
    )


@router.get("/{call_id}", response_model=CallSessionStateResponse)
def get_demo_call(call_id: int, db: Session = Depends(get_db)):
    return orchestrator.get_call_state(db, call_id)


@router.post("/{call_id}/end", response_model=CallSessionStateResponse)
def end_demo_call(call_id: int, db: Session = Depends(get_db)):
    return orchestrator.end_call(db, call_id)


@router.get("", response_model=list[CallSessionStateResponse])
def list_recent_demo_calls(db: Session = Depends(get_db)):
    sessions = list(
        db.scalars(
            select(CallSession).order_by(CallSession.started_at.desc()).limit(30)
        )
    )
    return [orchestrator.get_call_state(db, s.id, synthesize_audio=False) for s in sessions]
