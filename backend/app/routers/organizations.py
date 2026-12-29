from typing import Annotated

from fastapi import APIRouter, Body

from app.db import Conn
from app.models import Organization
from app.services import organizations as service

router = APIRouter(prefix="/organizations")


@router.get("")
def listing(conn: Conn):
    return service.listing(conn)


@router.post("", status_code=201)
def create(data: Organization, conn: Conn):
    return service.create(conn, data)


@router.get("/{id}")
def detail(id: int, conn: Conn):
    return service.detail(conn, id)


@router.patch("/{id}")
def edit(id: int, changes: Annotated[dict, Body()], conn: Conn):
    return service.edit(conn, id, changes)


@router.delete("/{id}", status_code=204)
def remove(id: int, conn: Conn):
    service.remove(conn, id)


@router.get("/{id}/delete-impact")
def delete_impact(id: int, conn: Conn):
    return service.delete_impact(conn, id)
