
import os

from dotenv import load_dotenv

from sqlalchemy import create_engine

from sqlalchemy.orm import (
    sessionmaker,
    declarative_base
)


load_dotenv()


DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:

    raise RuntimeError(
        "DATABASE_URL is missing"
    )


# Configurable connection pool settings

POOL_SIZE = int(
    os.getenv("DB_POOL_SIZE", "5")
)

MAX_OVERFLOW = int(
    os.getenv("DB_MAX_OVERFLOW", "10")
)

POOL_TIMEOUT = int(
    os.getenv("DB_POOL_TIMEOUT", "30")
)

POOL_RECYCLE = int(
    os.getenv("DB_POOL_RECYCLE", "1800")
)


# PostgreSQL connection engine

engine = create_engine(

    DATABASE_URL,

    pool_size=POOL_SIZE,

    max_overflow=MAX_OVERFLOW,

    pool_timeout=POOL_TIMEOUT,

    pool_recycle=POOL_RECYCLE,

    pool_pre_ping=True,

    pool_use_lifo=True,

    echo=False

)


# Database session factory

SessionLocal = sessionmaker(

    autocommit=False,

    autoflush=False,

    bind=engine

)


Base = declarative_base()


def get_db():

    db = SessionLocal()

    try:

        yield db

    finally:

        db.close()


def get_pool_stats():

    pool = engine.pool

    return {

        "pool_size": pool.size(),

        "checked_in": pool.checkedin(),

        "checked_out": pool.checkedout(),

        "overflow": pool.overflow(),

        "max_overflow": MAX_OVERFLOW

    }
