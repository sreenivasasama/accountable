from typing import Annotated

from fastapi import APIRouter, Body

from app.db import Conn
from app.models import Activity
from app.services import activities as service

router = APIRouter(prefix="/activities")


@router.post("", status_code=201)
def create(data: Activity, conn: Conn):
    return service.create(conn, data)


@router.patch("/{id}")
def edit(id: int, changes: Annotated[dict, Body()], conn: Conn):
    return service.edit(conn, id, changes)


@router.delete("/{id}", status_code=204)
def remove(id: int, conn: Conn):
    service.remove(conn, id)
