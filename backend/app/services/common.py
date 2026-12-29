from pydantic import BaseModel
from sqlalchemy import Connection, Table, select

from app.errors import AppError


def get_row(conn: Connection, table: Table, id: int, label: str) -> dict:
    row = conn.execute(select(table).where(table.c.id == id)).mappings().first()
    if row is None:
        raise AppError(404, f"That {label} no longer exists.")
    return dict(row)


def merged[T: BaseModel](model: type[T], current: dict, changes: dict) -> T:
    """Validate a partial edit as a whole record."""
    stored = {key: current[key] for key in model.model_fields if key in current}
    return model.model_validate({**stored, **changes})
