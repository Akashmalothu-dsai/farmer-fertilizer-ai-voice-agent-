import os
from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = ROOT_DIR / "backend"
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(ROOT_DIR))

os.environ["DATABASE_URL"] = (
    "postgresql+psycopg://postgres:postgres@localhost:5432/farmer_fertilizer_test"
)
os.environ["APP_ENV"] = "development"
os.environ["OTP_MODE"] = "mock"
os.environ["SMS_MODE"] = "mock"
os.environ["VOICE_MODE"] = "mock"
os.environ["TELEPHONY_MODE"] = "mock"

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.core.config import get_settings  # noqa: E402

get_settings.cache_clear()

import app.database.session as db_session_module  # noqa: E402
from app.database.base import Base  # noqa: E402

TEST_DB_URL = os.environ["DATABASE_URL"]
test_engine = create_engine(TEST_DB_URL, pool_pre_ping=True, future=True)
TestSessionLocal = sessionmaker(
    bind=test_engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)
db_session_module.engine = test_engine
db_session_module.SessionLocal = TestSessionLocal

from app.main import app  # noqa: E402
from scripts.seed_demo_data import seed_all  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def setup_test_schema():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(autouse=True)
def reset_and_seed_db():
    seed_all(reset=True)
    yield


@pytest.fixture()
def db():
    session = TestSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c
