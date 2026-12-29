from fastapi import APIRouter

from app.db import Conn
from app.services import dashboard as service

router = APIRouter()


@router.get("/dashboard")
def figures(conn: Conn):
    return service.figures(conn)
