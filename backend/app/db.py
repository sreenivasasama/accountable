import os
from functools import cache
from pathlib import Path
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection, Engine, create_engine, inspect

from app.schema import metadata

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "accountable.db"


@cache
def engine_for(path: str) -> Engine:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    return create_engine(f"sqlite:///{path}")


def get_engine() -> Engine:
    return engine_for(os.environ.get("ACCOUNTABLE_DB") or str(DEFAULT_PATH))


def get_conn():
    """One transaction for each request."""
    with get_engine().begin() as conn:
        yield conn


def reset() -> None:
    """Replace everything with the sample data."""
    from app.seed import load_sample_data

    with get_engine().begin() as conn:
        metadata.drop_all(conn)
        metadata.create_all(conn)
        load_sample_data(conn)


def init() -> None:
    """Sample data is loaded only when the database is new."""
    if not inspect(get_engine()).has_table("organizations"):
        reset()


# "function" scope commits the transaction before the response is sent.
Conn = Annotated[Connection, Depends(get_conn, scope="function")]
