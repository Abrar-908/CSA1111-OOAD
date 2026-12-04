import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

logger = logging.getLogger(__name__)

# Fallback engine creator
database_url = settings.DATABASE_URL

# Normalize SQLite database path to absolute backend folder path so execution directory doesn't matter
BASE_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if database_url.startswith("sqlite:///./"):
    rel_path = database_url.replace("sqlite:///./", "")
    abs_db_path = os.path.join(BASE_BACKEND_DIR, rel_path).replace("\\", "/")
    database_url = f"sqlite:///{abs_db_path}"
elif database_url == "sqlite:///hospital.db":
    abs_db_path = os.path.join(BASE_BACKEND_DIR, "hospital.db").replace("\\", "/")
    database_url = f"sqlite:///{abs_db_path}"

# Provide SQLite thread support if SQLite is used
connect_args = {}
if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

try:
    engine = create_engine(
        database_url,
        connect_args=connect_args,
        echo=False,
        future=True
    )
except Exception as e:
    logger.warning(f"Failed to initialize database at {database_url}. Falling back to SQLite: {e}")
    database_url = "sqlite:///./hospital.db"
    engine = create_engine(database_url, connect_args={"check_same_thread": False}, future=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dependency for providing database sessions."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
