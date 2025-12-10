import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    # Fail fast with a clear message instead of passing None to create_engine
    raise RuntimeError(
        "DATABASE_URL environment variable is not set. Please set it in your .env or environment."
    )

# If using SQLite, include the check_same_thread arg to avoid common runtime errors when
# using SQLAlchemy with FastAPI/uvicorn (multiple threads).
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite:") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()