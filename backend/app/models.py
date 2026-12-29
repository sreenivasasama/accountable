"""What the API accepts. Edits are merged with the stored record, then validated whole."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]


class Model(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


class Organization(Model):
    name: Required
    website: str = ""
    industry: str = ""
    notes: str = ""


class Contact(Model):
    name: Required
    organization_id: int
    status: Literal["lead", "qualified", "customer"] = "lead"
    email: str = ""
    phone: str = ""
    job_title: str = ""


class Deal(Model):
    name: Required
    organization_id: int
    contact_id: int
    stage: Stage = "new"
    value_cents: int = Field(ge=0, le=10**13)
    probability: int | None = Field(None, ge=0, le=100)
    close_date: date | None = None


class Move(Model):
    stage: Stage
    position: int = Field(ge=0)


class Activity(Model):
    type: Literal["note", "call", "email"]
    description: Required
    contact_id: int | None = None
    deal_id: int | None = None
    happened_at: datetime | None = None
    follow_up_date: date | None = None
    done: bool = False
