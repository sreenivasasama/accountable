"""The one place the backend reads the date and time.

ACCOUNTABLE_TODAY (YYYY-MM-DD) fixes the date for tests.
"""

import os
from datetime import UTC, date, datetime


def today() -> date:
    fixed = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(fixed) if fixed else date.today()


def now() -> datetime:
    """The current time as UTC without a time zone, which is how times are stored."""
    current = datetime.now().astimezone()
    current = current.replace(year=today().year, month=today().month, day=today().day)
    return to_utc(current)


def to_utc(value: datetime) -> datetime:
    return value.astimezone(UTC).replace(tzinfo=None)
